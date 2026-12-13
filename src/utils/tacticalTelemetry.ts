import {
  TacticalActivityMode,
  TacticalRoutePoint,
  TacticalRunSession,
} from '../types/tactical';
import { APP_MEDIA } from '../assets/media';
import { MILITARY_RANKS_KU } from '../data/tactical107Features';

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getRankForScore(score: number) {
  let current = MILITARY_RANKS_KU[0];
  let next: (typeof MILITARY_RANKS_KU)[number] | null = MILITARY_RANKS_KU[1] || null;
  for (let i = 0; i < MILITARY_RANKS_KU.length; i++) {
    if (score >= MILITARY_RANKS_KU[i].minScore) {
      current = MILITARY_RANKS_KU[i];
      next = MILITARY_RANKS_KU[i + 1] || null;
    }
  }
  const progressPct = next
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(((score - current.minScore) / Math.max(1, next.minScore - current.minScore)) * 100)
        )
      )
    : 100;
  return { current, next, progressPct };
}

export function estimateSweatAndSodium(params: {
  durationSec: number;
  tempC: number;
  humidityPct: number;
  vestWeightKg: number;
}): { sweatLossMl: number; sodiumLossMg: number } {
  const hours = Math.max(0.1, params.durationSec / 3600);
  const heatFactor = Math.max(0.75, 1 + (params.tempC - 18) * 0.032 + (params.humidityPct - 45) * 0.004);
  const loadFactor = 1 + params.vestWeightKg * 0.018;
  const sweatLossMl = Math.round(780 * hours * heatFactor * loadFactor);
  const sodiumLossMg = Math.round((sweatLossMl / 1000) * 920);
  return { sweatLossMl, sodiumLossMg };
}

export function detectBreakingPoint(
  points: TacticalRoutePoint[],
  maxExpectedHr = 192
): TacticalRoutePoint[] {
  if (points.length < 6) return points;
  const baselinePace =
    points.slice(0, 4).reduce((s, p) => s + p.paceMinKm, 0) / Math.min(4, points.length);
  return points.map((p, idx) => {
    if (idx < 5) return p;
    const hrRatio = p.heartRate / Math.max(150, maxExpectedHr);
    const paceSlowRatio = (p.paceMinKm - baselinePace) / Math.max(2.5, baselinePace);
    const isBreaking = hrRatio >= 0.88 && paceSlowRatio >= 0.16;
    return isBreaking ? { ...p, isBreakingPoint: true } : p;
  });
}

export function computePacingConsistency(points: TacticalRoutePoint[]): number {
  if (points.length < 2) return 0;
  const avg = points.reduce((s, p) => s + p.paceMinKm, 0) / points.length;
  const variance =
    points.reduce((s, p) => s + Math.pow(p.paceMinKm - avg, 2), 0) / points.length;
  const stdDev = Math.sqrt(variance);
  return Math.max(42, Math.min(99, Math.round(100 - stdDev * 28)));
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface GpsSampleEvaluation {
  accepted: boolean;
  reason:
    | 'initial_lock'
    | 'moving'
    | 'weak_signal'
    | 'stationary_jitter'
    | 'stationary_speed'
    | 'gps_jump';
  deltaMeters: number;
  speedMps: number;
}

/**
 * Strict Stationary Guard & GPS Drift Filter:
 * Rejects noisy fixes (accuracy > 35m), micro-jitter below accuracy margin,
 * sub-walking stationary speeds, and impossible GPS teleport spikes.
 */
export function evaluateGpsSample(params: {
  lat: number;
  lon: number;
  accuracyM: number;
  reportedSpeedMps?: number | null;
  timestampMs: number;
  prevLat: number | null;
  prevLon: number | null;
  prevTimestampMs: number | null;
  activityMode: TacticalActivityMode;
}): GpsSampleEvaluation {
  const accuracy = Number.isFinite(params.accuracyM) ? Math.max(1, params.accuracyM) : 999;

  if (accuracy > 35) {
    return { accepted: false, reason: 'weak_signal', deltaMeters: 0, speedMps: 0 };
  }

  if (params.prevLat === null || params.prevLon === null || params.prevTimestampMs === null) {
    return { accepted: true, reason: 'initial_lock', deltaMeters: 0, speedMps: 0 };
  }

  const deltaMeters = haversineDistanceMeters(
    params.prevLat,
    params.prevLon,
    params.lat,
    params.lon
  );
  const dtSec = Math.max(0.5, (params.timestampMs - params.prevTimestampMs) / 1000);
  const impliedSpeedMps = deltaMeters / dtSec;
  const speedMps =
    typeof params.reportedSpeedMps === 'number' &&
    Number.isFinite(params.reportedSpeedMps) &&
    params.reportedSpeedMps >= 0
      ? params.reportedSpeedMps
      : impliedSpeedMps;

  // Reject impossible teleport spikes (higher cap for cycling vs foot activities)
  const maxRealisticMps = params.activityMode === 'cycle' ? 25 : 13;
  if (impliedSpeedMps > maxRealisticMps && deltaMeters > 35) {
    return { accepted: false, reason: 'gps_jump', deltaMeters, speedMps: impliedSpeedMps };
  }

  // Must exceed both minimum displacement (4.5m) and scaled GPS accuracy jitter margin
  const minDisplacementM = Math.max(4.5, Math.min(18, accuracy * 0.65));
  if (deltaMeters < minDisplacementM) {
    return { accepted: false, reason: 'stationary_jitter', deltaMeters, speedMps };
  }

  // Stationary guard: ignore very slow GPS creep when device speed reports standing still
  if (
    typeof params.reportedSpeedMps === 'number' &&
    Number.isFinite(params.reportedSpeedMps) &&
    params.reportedSpeedMps < 0.35 &&
    deltaMeters < 12
  ) {
    return { accepted: false, reason: 'stationary_speed', deltaMeters, speedMps };
  }

  if (impliedSpeedMps < 0.35 && deltaMeters < 12) {
    return { accepted: false, reason: 'stationary_speed', deltaMeters, speedMps: impliedSpeedMps };
  }

  return {
    accepted: true,
    reason: 'moving',
    deltaMeters,
    speedMps: Math.max(0.45, speedMps),
  };
}

export function computeElevationLossM(points: TacticalRoutePoint[]): number {
  if (points.length < 2) return 0;
  let loss = 0;
  for (let i = 1; i < points.length; i++) {
    const diff = points[i].elevationM - points[i - 1].elevationM;
    if (diff < 0) loss += Math.abs(diff);
  }
  return Math.round(loss);
}

export function generateGpxXml(session: TacticalRunSession): string {
  const startMs = session.completedAtMs - session.durationSec * 1000;
  const trkpts = session.points
    .map((pt) => {
      const iso = new Date(startMs + pt.timestampSec * 1000).toISOString();
      return `      <trkpt lat="${pt.lat}" lon="${pt.lon}">
        <ele>${pt.elevationM}</ele>
        <time>${iso}</time>
        <extensions>
          <gpxtpx:TrackPointExtension>
            <gpxtpx:hr>${pt.heartRate}</gpxtpx:hr>
            <gpxtpx:cad>${Math.round(pt.cadenceSpm / 2)}</gpxtpx:cad>
          </gpxtpx:TrackPointExtension>
        </extensions>
      </trkpt>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="KurdFit Tactical Studio" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">
  <metadata>
    <name>${session.titleKu}</name>
    <time>${new Date(session.completedAtMs).toISOString()}</time>
  </metadata>
  <trk>
    <name>${session.titleKu}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}

export function exportFitSummaryBlob(session: TacticalRunSession): Blob {
  const payload = {
    format: 'KURDFIT_FIT_TELEMETRY_V1',
    exportedAtIso: new Date().toISOString(),
    session: {
      id: session.id,
      titleKu: session.titleKu,
      sport: session.activityMode,
      totalDistanceMeters: Math.round(session.distanceKm * 1000),
      totalTimerTimeSec: session.durationSec,
      avgHeartRateBpm: session.avgHr,
      maxHeartRateBpm: session.maxHr,
      totalAscentMeters: session.totalAscentM,
      vamMetersPerHour: session.vamMetersPerHour,
      pacingConsistencyScore: session.pacingConsistencyScore,
      sweatLossMl: session.sweatLossMl,
      sodiumLossMg: session.sodiumLossMg,
      breakingPoints: session.breakingPointsCount,
      dontStopMarkers: session.dontStopCount,
      vestWeightKg: session.vestWeightKg,
    },
    records: session.points,
  };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/octet-stream' });
}

export function downloadTextFile(filename: string, content: string | Blob, mime = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportWarriorShareCardCanvas(
  session: TacticalRunSession,
  warriorName: string
): Promise<boolean> {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Dark Tactical Canvas Background
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = 'rgba(239,68,68,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Crisp White Contrast Badge with KurdFit Logo at top-left
  try {
    const logoImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = APP_MEDIA.kurdfitLogo;
    });
    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(54, 30, 74, 74, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.clip();
      ctx.drawImage(logoImg, 60, 36, 62, 62);
      ctx.restore();
    }
  } catch {
    // ignore logo load error
  }

  // Draw miniature tactical route on left side
  const mapX = 54;
  const mapY = 120;
  const mapW = 390;
  const mapH = 340;
  ctx.fillStyle = '#0B1018';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.strokeRect(mapX, mapY, mapW, mapH);

  if (session.points.length > 1) {
    const lats = session.points.map((p) => p.lat);
    const lons = session.points.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const latSpan = Math.max(0.0002, maxLat - minLat);
    const lonSpan = Math.max(0.0002, maxLon - minLon);
    const pad = 22;
    const toXY = (pt: TacticalRoutePoint) => ({
      x: mapX + pad + ((pt.lon - minLon) / lonSpan) * (mapW - pad * 2),
      y: mapY + pad + (1 - (pt.lat - minLat) / latSpan) * (mapH - pad * 2),
    });

    for (let i = 1; i < session.points.length; i++) {
      const a = toXY(session.points[i - 1]);
      const b = toXY(session.points[i]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle =
        session.points[i].gradientPct > 2.5
          ? '#EF4444'
          : session.points[i].gradientPct < -2
          ? '#38BDF8'
          : '#A3E635';
      ctx.lineWidth = 4;
      ctx.stroke();

      if (session.points[i].isDontStopMarker) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748B';
    ctx.font = '15px Vazirmatn, sans-serif';
    ctx.fillText('هیچ جوڵەیەکی GPS تۆمار نەکراوە', mapX + mapW / 2, mapY + mapH / 2);
  }

  // Header & Warrior Info (Right aligned for RTL feel)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#EF4444';
  ctx.font = 'bold 20px Vazirmatn, sans-serif';
  ctx.fillText('کوردفیت · کارتی جەنگاوەری تاکتیکی', 905, 62);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 28px Vazirmatn, sans-serif';
  ctx.fillText(warriorName, 905, 102);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '16px Vazirmatn, sans-serif';
  const locText = session.locationNameKu ? ` · شوێن: ${session.locationNameKu}` : '';
  ctx.fillText(`${session.titleKu}${locText}`, 905, 134);

  const hrValue =
    session.avgHr === 0 && session.maxHr === 0
      ? 'نەپێوراوە (بێ سێنسەر)'
      : `${session.avgHr} BPM (بەرزترین ${session.maxHr})`;

  const metrics = [
    { label: 'دووری بڕدراو', value: `${session.distanceKm.toFixed(2)} کم`, color: '#A3E635' },
    { label: 'تێکڕای لێدانی دڵ', value: hrValue, color: '#EF4444' },
    { label: 'کۆی هەوراز و VAM', value: `+${session.totalAscentM} م · ${session.vamMetersPerHour} م/ک`, color: '#F59E0B' },
    { label: 'کەشوهەوا و ئارەقە', value: `${session.weather.conditionKu} ${session.weather.tempC}°C · ${session.sweatLossMl} مل`, color: '#38BDF8' },
    { label: 'خاڵی بردنەوەی دەروونی', value: `${session.breakingPointsCount} خاڵ · ناوەستم: ${session.dontStopCount}`, color: '#F8FAFC' },
  ];

  metrics.forEach((m, idx) => {
    const y = 195 + idx * 60;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '15px Vazirmatn, sans-serif';
    ctx.fillText(m.label, 905, y);

    ctx.fillStyle = m.color;
    ctx.font = 'bold 22px Vazirmatn, sans-serif';
    ctx.fillText(m.value, 905, y + 26);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '14px monospace';
  ctx.fillText(`KURDFIT // ${new Date(session.completedAtMs).toISOString().slice(0, 10)}`, 54, 502);

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `kurdfit-warrior-card-${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

export type TacticalCueKind =
  | 'shallow_squat'
  | 'countdown_beep'
  | 'countdown_launch'
  | 'dont_stop'
  | 'tabata_work'
  | 'tabata_rest';

export function playTacticalCue(kind: TacticalCueKind): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (freq: number, start: number, dur: number, type: OscillatorType = 'sawtooth', gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    };

    if (kind === 'shallow_squat') {
      tone(220, now, 0.14, 'square', 0.1);
      tone(165, now + 0.15, 0.22, 'square', 0.1);
    } else if (kind === 'countdown_beep') {
      tone(520, now, 0.12, 'triangle', 0.09);
    } else if (kind === 'countdown_launch') {
      tone(740, now, 0.14, 'sawtooth', 0.11);
      tone(980, now + 0.15, 0.28, 'sawtooth', 0.12);
    } else if (kind === 'dont_stop') {
      tone(310, now, 0.1, 'sawtooth', 0.1);
      tone(460, now + 0.1, 0.1, 'sawtooth', 0.1);
      tone(620, now + 0.2, 0.25, 'sawtooth', 0.11);
    } else if (kind === 'tabata_work') {
      tone(660, now, 0.22, 'triangle', 0.1);
    } else if (kind === 'tabata_rest') {
      tone(330, now, 0.25, 'sine', 0.09);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Web Audio blocked or unavailable
  }
}

export function formatDurationKu(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
