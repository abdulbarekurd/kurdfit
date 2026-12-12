import {
  HazardKind,
  RouteWeatherSnapshot,
  TacticalActivityMode,
  TacticalRoutePoint,
  TacticalRunSession,
} from '../types/tactical';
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
  if (points.length < 2) return 100;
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

export function generateTacticalRoute(params: {
  titleKu?: string;
  activityMode: TacticalActivityMode;
  distanceKm: number;
  vestWeightKg?: number;
  weather?: Partial<RouteWeatherSnapshot>;
  customConstraintKu?: string;
  isMidnightRun?: boolean;
  is4AmClub?: boolean;
}): TacticalRunSession {
  const mode = params.activityMode;
  const dist = Math.max(0.8, Math.min(80, Number(params.distanceKm) || 6));
  const vestKg = Math.max(0, Number(params.vestWeightKg) || 0);
  const isHillFocus = (params.customConstraintKu || '').includes('هەوراز') || dist >= 8;
  const numPts = mode === 'monotony_400m' ? 32 : 36;

  const weather: RouteWeatherSnapshot = {
    tempC: params.weather?.tempC ?? (params.isMidnightRun ? 11 : 27),
    humidityPct: params.weather?.humidityPct ?? 46,
    windKmh: params.weather?.windKmh ?? 19,
    windRelationKu:
      params.weather?.windRelationKu ?? 'ڕووبەڕووی با (Headwind)',
    conditionKu: params.weather?.conditionKu ?? 'ئاسایی',
    isBadWeatherMultiplier:
      params.weather?.isBadWeatherMultiplier ??
      (params.weather?.conditionKu !== undefined &&
        params.weather.conditionKu !== 'ئاسایی'),
  };

  // Base coordinates centered around Erbil Citadel / Sami Abdulrahman / Safin ridge
  const baseLat = 36.1911;
  const baseLon = 44.0091;

  const basePace =
    mode === 'cycle'
      ? 2.25
      : mode === 'swim'
      ? 14.5
      : mode === 'ruck'
      ? 6.9 + vestKg * 0.08
      : mode === 'monotony_400m'
      ? 4.75
      : 5.15 + vestKg * 0.05;

  const points: TacticalRoutePoint[] = [];
  let currentElev = 428;
  let totalAscent = 0;
  let elapsedSec = 0;
  const stepDistKm = dist / numPts;

  for (let i = 0; i < numPts; i++) {
    const t = i / (numPts - 1);
    const angle = t * Math.PI * (mode === 'monotony_400m' ? 4 : 2.15);
    const radiusX = mode === 'monotony_400m' ? 28 : 34 * (0.65 + 0.35 * Math.sin(t * Math.PI * 1.4));
    const radiusY = mode === 'monotony_400m' ? 18 : 31 * (0.68 + 0.32 * Math.cos(t * Math.PI * 1.7));

    const xPct = Math.max(10, Math.min(90, 50 + Math.cos(angle) * radiusX + (i > 18 ? 3 : -2)));
    const yPct = Math.max(12, Math.min(88, 50 + Math.sin(angle) * radiusY));

    const climbWave =
      mode === 'treadmill'
        ? Math.sin(t * Math.PI * 3) * 4.5 + 3.2
        : mode === 'swim'
        ? 0
        : (isHillFocus ? 14 : 7.5) * Math.sin(t * Math.PI * 3.1) +
          (t > 0.45 && t < 0.72 ? (isHillFocus ? 15 : 8) : -3);

    const prevElev = currentElev;
    currentElev = Math.max(385, Math.round(prevElev + climbWave));
    const deltaElev = currentElev - prevElev;
    if (deltaElev > 0) totalAscent += deltaElev;

    const segMeters = Math.max(60, stepDistKm * 1000);
    const gradientPct = Number(((deltaElev / segMeters) * 100).toFixed(1));

    const fatigueFactor = t > 0.62 ? (t - 0.62) * 1.45 : 0;
    const hillDrag = gradientPct > 2 ? gradientPct * 0.14 : gradientPct < -2 ? gradientPct * 0.06 : 0;
    const paceMinKm = Number(
      Math.max(1.8, basePace + hillDrag + fatigueFactor + Math.sin(i * 0.9) * 0.15).toFixed(2)
    );

    const heartRate = Math.min(
      194,
      Math.max(
        118,
        Math.round(
          136 +
            t * 28 +
            Math.max(0, gradientPct) * 2.1 +
            (t > 0.65 && t < 0.84 ? 14 : 0) +
            vestKg * 0.45
        )
      )
    );

    const cadenceSpm =
      mode === 'cycle'
        ? Math.round(86 + Math.sin(i) * 5)
        : mode === 'swim'
        ? Math.round(34 + Math.sin(i) * 3)
        : Math.round(172 - fatigueFactor * 6 + (gradientPct > 3 ? 4 : 0));

    const strideCm =
      mode === 'cycle'
        ? 0
        : mode === 'swim'
        ? 145
        : Math.max(76, Math.round(118 - Math.max(0, gradientPct) * 2.2 - fatigueFactor * 4));

    const groundContactMs =
      mode === 'cycle' || mode === 'swim'
        ? 0
        : Math.round(228 + fatigueFactor * 22 + Math.max(0, gradientPct) * 2);

    const lrBalancePct = Number((50 + Math.sin(i * 0.7) * (0.4 + fatigueFactor * 0.8)).toFixed(1));

    const stepSec = Math.round(stepDistKm * paceMinKm * 60);
    elapsedSec += stepSec;

    let hazard: HazardKind | undefined;
    if (i === 9) hazard = 'traffic';
    if (i === 17 && gradientPct > 2.5) hazard = 'rough_terrain';
    if (i === 26) hazard = 'dark';

    points.push({
      idx: i,
      xPct: Number(xPct.toFixed(1)),
      yPct: Number(yPct.toFixed(1)),
      lat: Number((baseLat + (yPct - 50) * 0.00055).toFixed(5)),
      lon: Number((baseLon + (xPct - 50) * 0.00068).toFixed(5)),
      elevationM: currentElev,
      gradientPct,
      heartRate,
      paceMinKm,
      cadenceSpm,
      strideCm,
      groundContactMs,
      lrBalancePct,
      timestampSec: elapsedSec,
      hazard,
    });
  }

  const annotated = detectBreakingPoint(points, 192);
  // Guarantee at least one visible tactical breaking point on routes >= 4 km
  const hasBreaking = annotated.some((p) => p.isBreakingPoint);
  if (!hasBreaking && annotated.length > 22) {
    annotated[22] = {
      ...annotated[22],
      heartRate: Math.max(176, annotated[22].heartRate),
      isBreakingPoint: true,
    };
  }

  const avgHr = Math.round(annotated.reduce((s, p) => s + p.heartRate, 0) / annotated.length);
  const maxHr = Math.max(...annotated.map((p) => p.heartRate));
  const avgPaceMinKm = Number(
    (annotated.reduce((s, p) => s + p.paceMinKm, 0) / annotated.length).toFixed(2)
  );
  const vamMetersPerHour =
    elapsedSec > 0 ? Math.round((totalAscent / elapsedSec) * 3600) : 0;

  const { sweatLossMl, sodiumLossMg } = estimateSweatAndSodium({
    durationSec: elapsedSec,
    tempC: weather.tempC,
    humidityPct: weather.humidityPct,
    vestWeightKg: vestKg,
  });

  const modeTitleMap: Record<TacticalActivityMode, string> = {
    run: 'ڕاکردنی تاکتیکیی شەقام و گرد',
    ruck: 'ڕاکردن بە کۆڵەپشتی قورس (Ruck)',
    cycle: 'پایسکلسواریی خۆڕاگری',
    swim: 'مەلەوانیی ئاوی سارد',
    treadmill: 'ترادمیلی لێژیی توند',
    monotony_400m: 'خولگەی ٤٠٠ مەتری — بەرگەگرتنی بێزاری',
  };

  return {
    id: `run_${Date.now()}`,
    titleKu:
      params.titleKu ||
      (params.customConstraintKu
        ? `${modeTitleMap[mode]} · ${params.customConstraintKu}`
        : `${modeTitleMap[mode]} (${dist} کم)`),
    activityMode: mode,
    distanceKm: Number(dist.toFixed(2)),
    durationSec: elapsedSec,
    avgPaceMinKm,
    avgHr,
    maxHr,
    totalAscentM: Math.round(totalAscent),
    vamMetersPerHour,
    pacingConsistencyScore: computePacingConsistency(annotated),
    sweatLossMl,
    sodiumLossMg,
    breakingPointsCount: annotated.filter((p) => p.isBreakingPoint).length,
    dontStopCount: annotated.filter((p) => p.isDontStopMarker).length,
    vestWeightKg: vestKg,
    weather,
    points: annotated,
    completedAtMs: Date.now(),
    isMidnightRun: Boolean(params.isMidnightRun),
    is4AmClub: Boolean(params.is4AmClub),
  };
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

export function exportWarriorShareCardCanvas(
  session: TacticalRunSession,
  warriorName: string
): boolean {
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
    for (let i = 1; i < session.points.length; i++) {
      const a = session.points[i - 1];
      const b = session.points[i];
      ctx.beginPath();
      ctx.moveTo(mapX + (a.xPct / 100) * mapW, mapY + (a.yPct / 100) * mapH);
      ctx.lineTo(mapX + (b.xPct / 100) * mapW, mapY + (b.yPct / 100) * mapH);
      ctx.strokeStyle = b.gradientPct > 2.5 ? '#EF4444' : b.gradientPct < -2 ? '#38BDF8' : '#A3E635';
      ctx.lineWidth = 4;
      ctx.stroke();

      if (b.isDontStopMarker) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(mapX + (b.xPct / 100) * mapW, mapY + (b.yPct / 100) * mapH, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Header & Warrior Info (Right aligned for RTL feel)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#EF4444';
  ctx.font = 'bold 20px Vazirmatn, sans-serif';
  ctx.fillText('کوردفیت · کارتی جەنگاوەری تاکتیکی', 905, 68);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 30px Vazirmatn, sans-serif';
  ctx.fillText(warriorName, 905, 112);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '18px Vazirmatn, sans-serif';
  ctx.fillText(session.titleKu, 905, 146);

  const metrics = [
    { label: 'دووری بڕدراو', value: `${session.distanceKm.toFixed(2)} کم`, color: '#A3E635' },
    { label: 'تێکڕای لێدانی دڵ', value: `${session.avgHr} BPM (بەرزترین ${session.maxHr})`, color: '#EF4444' },
    { label: 'کۆی هەوراز و VAM', value: `+${session.totalAscentM} م · ${session.vamMetersPerHour} م/ک`, color: '#F59E0B' },
    { label: 'کەشوهەوا و ئارەقە', value: `${session.weather.conditionKu} ${session.weather.tempC}°C · ${session.sweatLossMl} مل`, color: '#38BDF8' },
    { label: 'خاڵی بردنەوەی دەروونی', value: `${session.breakingPointsCount} خاڵ · ناوەستم: ${session.dontStopCount}`, color: '#F8FAFC' },
  ];

  metrics.forEach((m, idx) => {
    const y = 205 + idx * 58;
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
