import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { TacticalActivityMode, TacticalRunSession } from '../types/tactical';
import { APP_MEDIA } from '../assets/media';
import { computeElevationLossM, formatDurationKu } from './tacticalTelemetry';

function loadLogoImage(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = APP_MEDIA.kurdfitLogo;
  });
}

const ACTIVITY_LABEL_KU: Record<TacticalActivityMode, string> = {
  run: 'ڕاکردن (GPS)',
  ruck: 'ڕاکردن بە کۆڵەپشت (Ruck)',
  cycle: 'پایسکلسواری',
  swim: 'مەلەوانی',
  treadmill: 'ترادمیل',
  monotony_400m: 'خولگەی ٤٠٠ مەتر',
};

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawRouteTrajectoryBox(
  ctx: CanvasRenderingContext2D,
  session: TacticalRunSession,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  ctx.save();
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 18);
  ctx.fillStyle = '#070B12';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle tactical grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let gx = boxX + 40; gx < boxX + boxW; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, boxY + 40);
    ctx.lineTo(gx, boxY + boxH - 16);
    ctx.stroke();
  }
  for (let gy = boxY + 48; gy < boxY + boxH; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(boxX + 16, gy);
    ctx.lineTo(boxX + boxW - 16, gy);
    ctx.stroke();
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 20px Vazirmatn, sans-serif';
  ctx.fillText('نەخشە و ڕێڕەوی جوڵەی GPS', boxX + boxW - 22, boxY + 34);

  const pts = session.points;
  const padX = 46;
  const padTop = 62;
  const padBottom = 38;
  const drawW = boxW - padX * 2;
  const drawH = boxH - padTop - padBottom;

  if (pts.length < 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px Vazirmatn, sans-serif';
    ctx.fillText(
      pts.length === 1
        ? 'یەک خاڵی GPS تۆمار کراوە — جوڵەی زیاتر پێویستە بۆ کێشانی هێڵی ڕێڕەو.'
        : 'هێشتا هیچ جوڵەیەکی ڕاستەقینەی GPS تۆمار نەکراوە.',
      boxX + boxW / 2,
      boxY + boxH / 2 + 6
    );
    ctx.restore();
    return;
  }

  const lats = pts.map((p) => p.lat);
  const lons = pts.map((p) => p.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const latSpan = Math.max(0.00025, maxLat - minLat);
  const lonSpan = Math.max(0.00025, maxLon - minLon);

  const toCanvasPoint = (lat: number, lon: number) => ({
    x: boxX + padX + ((lon - minLon) / lonSpan) * drawW,
    y: boxY + padTop + (1 - (lat - minLat) / latSpan) * drawH,
  });

  // Draw segments colored by elevation gradient
  for (let i = 1; i < pts.length; i++) {
    const a = toCanvasPoint(pts[i - 1].lat, pts[i - 1].lon);
    const b = toCanvasPoint(pts[i].lat, pts[i].lon);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle =
      pts[i].gradientPct >= 2.2
        ? '#EF4444'
        : pts[i].gradientPct <= -1.8
        ? '#38BDF8'
        : '#A3E635';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Start & end markers + special events
  const startPt = toCanvasPoint(pts[0].lat, pts[0].lon);
  ctx.fillStyle = '#A3E635';
  ctx.beginPath();
  ctx.arc(startPt.x, startPt.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  const endPt = toCanvasPoint(pts[pts.length - 1].lat, pts[pts.length - 1].lon);
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(endPt.x, endPt.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  pts.forEach((p) => {
    const c = toCanvasPoint(p.lat, p.lon);
    if (p.isBreakingPoint) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
    if (p.isDontStopMarker) {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  // Mini Legend
  ctx.textAlign = 'left';
  ctx.font = '600 14px Vazirmatn, sans-serif';
  ctx.fillStyle = '#A3E635';
  ctx.fillText('● دەستپێک / ئاسایی', boxX + 20, boxY + boxH - 14);
  ctx.fillStyle = '#EF4444';
  ctx.fillText('● هەوراز / ناوەستم', boxX + 180, boxY + boxH - 14);
  ctx.fillStyle = '#F59E0B';
  ctx.fillText('◆ خاڵی شکاندن', boxX + 340, boxY + boxH - 14);

  ctx.restore();
}

function drawElevationProfileBox(
  ctx: CanvasRenderingContext2D,
  session: TacticalRunSession,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  ctx.save();
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 18);
  ctx.fillStyle = '#070B12';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 20px Vazirmatn, sans-serif';
  ctx.fillText('پرۆفایلی بەرزی و لێژی ڕێگا (مەتر)', boxX + boxW - 22, boxY + 34);

  const pts = session.points;
  const padX = 42;
  const padTop = 62;
  const padBottom = 38;
  const drawW = boxW - padX * 2;
  const drawH = boxH - padTop - padBottom;

  if (pts.length < 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px Vazirmatn, sans-serif';
    ctx.fillText(
      'گرافیکی بەرزی دوای تۆمارکردنی ٢ خاڵی GPS دەردەکەوێت.',
      boxX + boxW / 2,
      boxY + boxH / 2 + 6
    );
    ctx.restore();
    return;
  }

  const elevs = pts.map((p) => p.elevationM);
  const minE = Math.min(...elevs);
  const maxE = Math.max(...elevs);
  const spanE = Math.max(8, maxE - minE);

  const coords = pts.map((p, idx) => ({
    x: boxX + padX + (idx / (pts.length - 1)) * drawW,
    y: boxY + padTop + (1 - (p.elevationM - minE) / spanE) * drawH,
    pt: p,
  }));

  // Area fill
  ctx.beginPath();
  ctx.moveTo(coords[0].x, boxY + padTop + drawH);
  coords.forEach((c) => ctx.lineTo(c.x, c.y));
  ctx.lineTo(coords[coords.length - 1].x, boxY + padTop + drawH);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, boxY + padTop, 0, boxY + padTop + drawH);
  grad.addColorStop(0, 'rgba(163, 230, 53, 0.25)');
  grad.addColorStop(1, 'rgba(163, 230, 53, 0.02)');
  ctx.fillStyle = grad;
  ctx.fill();

  for (let i = 1; i < coords.length; i++) {
    ctx.beginPath();
    ctx.moveTo(coords[i - 1].x, coords[i - 1].y);
    ctx.lineTo(coords[i].x, coords[i].y);
    ctx.strokeStyle =
      coords[i].pt.gradientPct >= 2.2
        ? '#EF4444'
        : coords[i].pt.gradientPct <= -1.8
        ? '#38BDF8'
        : '#A3E635';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 14px monospace';
  ctx.fillText(`Min: ${minE}m   Max: ${maxE}m`, boxX + 22, boxY + boxH - 14);
  ctx.restore();
}

export async function downloadRunPdfReport(
  session: TacticalRunSession,
  warriorName: string
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with system fallback font
    }
  }

  // A4 portrait at ~150 DPI for crisp RTL Kurdish shaping
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('canvas_unavailable');
  }

  // Background
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, width, height);

  // Subtle top accent bar
  const topGrad = ctx.createLinearGradient(0, 0, width, 0);
  topGrad.addColorStop(0, '#EF4444');
  topGrad.addColorStop(0.5, '#A3E635');
  topGrad.addColorStop(1, '#38BDF8');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, 12);

  const endMs = session.completedAtMs || Date.now();
  const startMs =
    session.startedAtMs || Math.max(0, endMs - Math.max(0, session.durationSec) * 1000);
  const dateObj = new Date(endMs);
  const dateKey = dateObj.toISOString().slice(0, 10);
  const startTimeStr = new Date(startMs).toLocaleTimeString('ckb-IQ', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTimeStr = dateObj.toLocaleTimeString('ckb-IQ', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateDisplayStr = dateObj.toLocaleDateString('ckb-IQ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const elevationLossM =
    typeof session.elevationLossM === 'number'
      ? session.elevationLossM
      : computeElevationLossM(session.points);

  // Preload KurdFit Brand Logo
  const logoImg = await loadLogoImage();

  // Header Card
  ctx.save();
  roundRectPath(ctx, 48, 44, width - 96, 186, 22);
  ctx.fillStyle = '#0B1018';
  ctx.fill();
  ctx.strokeStyle = 'rgba(163, 230, 53, 0.38)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (logoImg) {
    ctx.save();
    roundRectPath(ctx, width - 148, 74, 80, 80, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();
    ctx.drawImage(logoImg, width - 142, 80, 68, 68);
    ctx.restore();
  }

  const headerTextRightX = logoImg ? width - 166 : width - 78;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#A3E635';
  ctx.font = '800 30px Vazirmatn, sans-serif';
  ctx.fillText('کوردفیت — ڕاپۆڕتی فەرمیی ڕاکردن و GPS', headerTextRightX, 98);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 22px Vazirmatn, sans-serif';
  ctx.fillText(session.titleKu, headerTextRightX, 138);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 17px Vazirmatn, sans-serif';
  ctx.fillText(
    `جەنگاوەر: ${warriorName}  ·  چالاکی: ${ACTIVITY_LABEL_KU[session.activityMode] || 'ڕاکردن'}  ·  شوێنی ڕاکردن: ${session.locationNameKu || 'دیارینەکراو'}`,
    headerTextRightX,
    176
  );

  // Date & Start/End box on left of header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 18px Vazirmatn, sans-serif';
  ctx.fillText(`ڕێکەوت: ${dateDisplayStr}`, 78, 98);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 18px Vazirmatn, sans-serif';
  ctx.fillText(`دەستپێک: ${startTimeStr}   |   کۆتایی: ${endTimeStr}`, 78, 138);
  ctx.fillStyle = session.points.length > 1 ? '#A3E635' : '#F59E0B';
  ctx.font = '700 16px Vazirmatn, sans-serif';
  ctx.fillText(
    session.isGpsLive
      ? `پشتڕاستکراوە بە GPS (${session.points.length} خاڵ)`
      : `خاڵە تۆمارکراوەکان: ${session.points.length}`,
    78,
    178
  );
  ctx.restore();

  // Telemetry Cards Grid (3 rows x 3 cols)
  const metrics: Array<{ label: string; value: string; sub: string; accent: string }> = [
    {
      label: 'دووریی ڕاستەقینەی GPS',
      value: `${session.distanceKm.toFixed(2)} کم`,
      sub: session.vestWeightKg > 0 ? `کێشی کۆڵەپشت: ${session.vestWeightKg} کگم` : 'ڕاکردنی ئازاد',
      accent: '#A3E635',
    },
    {
      label: 'ماوەی ڕاکردن',
      value: formatDurationKu(session.durationSec),
      sub: `${startTimeStr} هەتا ${endTimeStr}`,
      accent: '#F8FAFC',
    },
    {
      label: 'تێکڕای خێرایی (Pace)',
      value:
        session.avgPaceMinKm > 0
          ? `${session.avgPaceMinKm.toFixed(2)} خو/کم`
          : '—',
      sub: `جێگیریی ڕیتم: ${session.pacingConsistencyScore}/١٠٠`,
      accent: '#38BDF8',
    },
    {
      label: 'بەرزی (سەرکەوتن / دابەزین)',
      value: `+${session.totalAscentM} م / -${elevationLossM} م`,
      sub: `خێرایی ستوونی VAM: ${session.vamMetersPerHour} م/ک`,
      accent: '#F59E0B',
    },
    {
      label: 'لێدانی دڵ و هەوڵ',
      value:
        session.avgHr === 0 && session.maxHr === 0
          ? 'نەپێوراوە'
          : `${session.avgHr} / ${session.maxHr} BPM`,
      sub:
        session.avgHr === 0 && session.maxHr === 0
          ? 'بێ سێنسەری دڵ'
          : `تێکڕا / بەرزترین ئاست`,
      accent: '#EF4444',
    },
    {
      label: 'خاڵە دەروونییەکان',
      value: `${session.breakingPointsCount} شکاندن · ${session.dontStopCount} ناوەستم`,
      sub: 'نیشانە تۆمارکراوەکانی سەر نەخشە',
      accent: '#FB7185',
    },
    {
      label: 'کەشوهەوا و با',
      value: `${session.weather.conditionKu} · ${session.weather.tempC}°C`,
      sub: `خێرایی با: ${session.weather.windKmh} کم/ک`,
      accent: '#38BDF8',
    },
    {
      label: 'لەدەستدانی شلە و خوێ',
      value: `${session.sweatLossMl} مل ئارەقە`,
      sub: `سۆدیۆم: ${session.sodiumLossMg} ملگم Na`,
      accent: '#2DD4BF',
    },
    {
      label: 'دۆخی ئامادەباشی',
      value: session.weather.isBadWeatherMultiplier ? '٢x کەشوهەوای سەخت' : 'ستانداردی تاکتیکی',
      sub: session.is4AmClub ? 'یانەی ٤ی بەیانی' : session.isMidnightRun ? 'ڕاکردنی نیوەشەو' : 'مەشقی فەرمی',
      accent: '#C084FC',
    },
  ];

  const cardGap = 20;
  const cols = 3;
  const cardW = (width - 96 - cardGap * (cols - 1)) / cols;
  const cardH = 148;
  const gridStartY = 250;

  metrics.forEach((m, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    // Right-to-left column ordering
    const rtlCol = cols - 1 - col;
    const cx = 48 + rtlCol * (cardW + cardGap);
    const cy = gridStartY + row * (cardH + cardGap);

    ctx.save();
    roundRectPath(ctx, cx, cy, cardW, cardH, 16);
    ctx.fillStyle = '#0B1018';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 17px Vazirmatn, sans-serif';
    ctx.fillText(m.label, cx + cardW - 22, cy + 40);

    ctx.fillStyle = m.accent;
    ctx.font = '800 28px Vazirmatn, sans-serif';
    ctx.fillText(m.value, cx + cardW - 22, cy + 88);

    ctx.fillStyle = '#64748B';
    ctx.font = '500 15px Vazirmatn, sans-serif';
    ctx.fillText(m.sub, cx + cardW - 22, cy + 122);
    ctx.restore();
  });

  // Visual Map Trajectory Snapshot & Elevation Profile Graph
  const mapBoxY = gridStartY + 3 * (cardH + cardGap) + 12;
  drawRouteTrajectoryBox(ctx, session, 48, mapBoxY, width - 96, 470);

  const elevBoxY = mapBoxY + 492;
  drawElevationProfileBox(ctx, session, 48, elevBoxY, width - 96, 360);

  // Footer
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px Vazirmatn, sans-serif';
  ctx.fillText(
    'کوردفیت — ڕاپۆڕتی خۆکاری تۆماری ڕاستەقینەی GPS (بەبێ داتای دەستکرد)',
    width - 48,
    height - 36
  );
  ctx.textAlign = 'left';
  ctx.font = '600 15px monospace';
  ctx.fillText(`KurdFit-Report-${dateKey}.pdf`, 48, height - 36);
  ctx.restore();

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');

  const filename = `KurdFit-Report-${dateKey}.pdf`;
  pdf.save(filename);
  return filename;
}

export async function downloadHtmlSheetAsPdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font wait issues
    }
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 6;
  const printableWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * printableWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = margin;

  pdf.addImage(imgData, 'PNG', margin, position, printableWidth, imgHeight, undefined, 'FAST');
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 4) {
    position = heightLeft - imgHeight + margin;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', margin, position, printableWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight - margin * 2;
  }

  pdf.save(filename);
}
