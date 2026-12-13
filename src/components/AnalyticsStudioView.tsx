import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  BarChart3,
  Flame,
  Printer,
  ShieldCheck,
  TrendingDown,
  Utensils,
} from 'lucide-react';
import { DailyLog, MealEntry, NavTab, UserProfile } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface AnalyticsStudioViewProps {
  profile: UserProfile | null;
  todayLog: DailyLog;
  recentLogs: DailyLog[];
  loggedMealsToday: MealEntry[];
  onNavigateTab: (tab: NavTab) => void;
  onOpenPrintReport: () => void;
}

type MetricSeriesKey = 'weight' | 'ketones' | 'water' | 'calories';

export const AnalyticsStudioView: React.FC<AnalyticsStudioViewProps> = ({
  profile,
  todayLog,
  recentLogs,
  loggedMealsToday,
  onNavigateTab,
  onOpenPrintReport,
}) => {
  const { tr } = useTr();
  const [seriesKey, setSeriesKey] = useState<MetricSeriesKey>('weight');

  const calGoal = profile?.dailyCalorieGoal || 1950;
  const carbLimit = profile?.dailyNetCarbLimit || 25;
  const waterGoal = profile?.dailyWaterGoalMl || 2800;

  const calPct = Math.min(100, Math.round(((todayLog.calories || 0) / calGoal) * 100));
  const carbPct = Math.min(100, Math.round(((todayLog.netCarbs || 0) / carbLimit) * 100));
  const proteinPct = Math.min(100, Math.round(((todayLog.protein || 0) / 135) * 100));
  const fatPct = Math.min(100, Math.round(((todayLog.fat || 0) / 130) * 100));
  const waterPct = Math.min(100, Math.round(((todayLog.waterMl || 0) / waterGoal) * 100));

  const hasAnyTodayLog =
    (todayLog.calories || 0) > 0 ||
    (todayLog.waterMl || 0) > 0 ||
    (todayLog.ketonesMmol || 0) > 0 ||
    loggedMealsToday.length > 0;

  const ketoScore = useMemo(() => {
    if (!hasAnyTodayLog) return 0;
    const carbScore = (todayLog.netCarbs || 0) <= carbLimit ? 40 : 15;
    const waterScore = Math.min(30, Math.round((waterPct / 100) * 30));
    const ketoneScore = (todayLog.ketonesMmol || 0) >= 0.8 ? 30 : 0;
    return Math.min(100, carbScore + waterScore + ketoneScore);
  }, [hasAnyTodayLog, todayLog.netCarbs, todayLog.ketonesMmol, carbLimit, waterPct]);

  // Strictly build chronological real data points from Firestore recentLogs (zero fabricated defaults)
  const orderedLogs = useMemo(() => {
    const map = new Map<string, DailyLog>();
    for (const item of recentLogs) {
      map.set(item.dateKey, item);
    }
    if (hasAnyTodayLog || (todayLog.weightKg || 0) > 0) {
      map.set(todayLog.dateKey, todayLog);
    }
    return Array.from(map.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey)).slice(-7);
  }, [recentLogs, todayLog, hasAnyTodayLog]);

  const seriesData: Record<
    MetricSeriesKey,
    { labelKu: string; unitKu: string; color: string; entries: Array<{ label: string; val: number }> }
  > = useMemo(() => {
    const extract = (fn: (d: DailyLog) => number) =>
      orderedLogs
        .map((d) => ({ label: d.dateKey.slice(5), val: fn(d) }))
        .filter((pt) => pt.val > 0);

    return {
      weight: {
        labelKu: tr('کێشی تۆمارکراوی ڕۆژانە', 'کێشێ تۆمارکری یێ ڕۆژانە'),
        unitKu: tr('کیلۆ', 'کیلۆ'),
        color: '#A3E635',
        entries: extract((d) => d.weightKg || 0),
      },
      ketones: {
        labelKu: tr('ئاستی کیتۆسیس (کیتۆن)', 'ئاستێ کیتۆسیسێ (کیتۆن)'),
        unitKu: 'mmol/L',
        color: '#FBBF24',
        entries: extract((d) => d.ketonesMmol || 0),
      },
      water: {
        labelKu: tr('خواردنەوەی ئاوی تۆمارکراو', 'ڤەخوارنا ئاڤا تۆمارکری'),
        unitKu: tr('مل', 'مل'),
        color: '#22D3EE',
        entries: extract((d) => d.waterMl || 0),
      },
      calories: {
        labelKu: tr('کالۆری تۆمارکراو', 'کالۆرییا تۆمارکری'),
        unitKu: tr('کالۆری', 'کالۆری'),
        color: '#FB7185',
        entries: extract((d) => d.calories || 0),
      },
    };
  }, [orderedLogs, tr]);

  const activeSeries = seriesData[seriesKey];
  const entries = activeSeries.entries;
  const minVal = entries.length > 0 ? Math.min(...entries.map((e) => e.val)) : 0;
  const maxVal = entries.length > 0 ? Math.max(...entries.map((e) => e.val)) : 1;
  const range = Math.max(0.1, maxVal - minVal);
  const coords = entries.map((e, i) => {
    const x = entries.length === 1 ? 182 : 25 + (i * 315) / Math.max(1, entries.length - 1);
    const y = entries.length === 1 ? 56 : 92 - ((e.val - minVal) / range) * 66;
    return { x, y, val: e.val, label: e.label };
  });
  const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} 106 L ${coords[0].x} 106 Z`
      : '';

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="luxury-card royal-shimmer rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <KurdFitLogoBadge size="sm" />
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
              <BarChart3 className="w-4 h-4" aria-hidden="true" />
              {tr('سەنتەری شیکاری و ڕاپۆرتی شاهانەی پێشکەوتن', 'سەنتەرێ شیکاری و ڕاپۆرتا شاهانە یا پێشکەفتنێ')}
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold luxury-gradient-text">
            {tr('شیکاریی ماکرۆ، کیتۆسیس و گۆڕانکاریی ڕاستەقینە', 'شیکارییا ماکرۆ، کیتۆسیس و گوهۆڕینا ڕاستەقینە')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            {tr(
              'بینینی داتا ڕاستەقینەکانی تۆمارکراوت بە بازنەی ڕەنگاوڕەنگ و چاپکردنی ڕاپۆڕتی فەرمیی کوردفیت.',
              'دیتنا داتایێن خۆ یێن ڕاستەقینە ب خەلقێن ڕەنگاورەنگ و چاپکرنا ڕاپۆرتا فەرمی یا کوردفیت.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPrintReport}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold text-xs hover:brightness-105 flex items-center gap-2 no-print shadow-lg"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          {tr('پێشبینین و چاپکردنی ڕاپۆڕتی پێشکەوتن', 'پێشدیتن و چاپکرنا ڕاپۆرتا پێشکەفتنێ')}
        </button>
      </div>

      {/* 4 Animated Radial Rings */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: tr('کالۆری', 'کالۆری'), pct: calPct, val: `${todayLog.calories || 0} / ${calGoal}`, color: '#A3E635' },
          { title: tr('پڕۆتین', 'پڕۆتین'), pct: proteinPct, val: `${todayLog.protein || 0} / ١٣٥${tr('گ')}`, color: '#22D3EE' },
          { title: tr('چەوری پاک', 'چەوریێ پاقژ'), pct: fatPct, val: `${todayLog.fat || 0} / ١٣٠${tr('گ')}`, color: '#FBBF24' },
          { title: tr('کاربی سافی', 'کاربێ سافی'), pct: carbPct, val: `${todayLog.netCarbs || 0} / ${carbLimit}${tr('گ')}`, color: '#FB923C' },
        ].map((ring) => {
          const radius = 36;
          const circ = 2 * Math.PI * radius;
          const dashOffset = circ - (ring.pct / 100) * circ;
          return (
            <motion.div
              key={ring.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="luxury-card rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-xs text-slate-400 font-semibold">{ring.title}</div>
                <div className="text-lg font-extrabold font-mono-num text-white">{ring.val}</div>
                <div className="text-xs font-mono-num font-bold" style={{ color: ring.color }}>
                  {ring.pct}٪ {tr('تەواوکراو', 'تەمامبوویی')}
                </div>
              </div>

              <svg viewBox="0 0 90 90" className="w-20 h-20 shrink-0 -rotate-90">
                <circle cx="45" cy="45" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                <circle
                  cx="45"
                  cy="45"
                  r={radius}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-700"
                />
              </svg>
            </motion.div>
          );
        })}
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Multi-Metric Trend Graph */}
        <section className="lg:col-span-7 luxury-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-lime-400" aria-hidden="true" />
                {activeSeries.labelKu}
              </h3>
              <p className="text-xs text-slate-400">
                {tr('گۆڕانکاریی ٧ ڕۆژی ڕابردوو تا ئەمڕۆ', 'گوهۆڕینا ٧ ڕۆژێن بووری هەتا ئەڤرۆ')}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  { id: 'weight', label: tr('کێش', 'کێش') },
                  { id: 'ketones', label: tr('کیتۆن', 'کیتۆن') },
                  { id: 'water', label: tr('ئاو', 'ئاڤ') },
                  { id: 'calories', label: tr('کالۆری', 'کالۆری') },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSeriesKey(item.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold border transition-colors ${
                    seriesKey === item.id
                      ? 'bg-lime-400 text-slate-950 border-lime-300'
                      : 'bg-slate-950 text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4">
            {coords.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-center text-xs text-slate-400 px-4">
                {tr(
                  'هێشتا هیچ داتایەکی ڕاستەقینە بۆ ئەم پێوەرە تۆمار نەکراوە. هەرکاتێک ئاو، ژەم، کێش یان کیتۆن تۆمار بکەیت، هێڵکاریی پێشکەوتن لێرە دەردەکەوێت.',
                  'هێشتا چ داتایەکا ڕاستەقینە بۆ ڤی پیڤەری نەهاتییە تۆمارکرن. هەردەما ئاڤ، دان، کێش یان کیتۆنێ تۆمار بکەی، هێلکارییا پێشکەفتنێ ل ڤێرە دێ دیار بیت.'
                )}
              </div>
            ) : (
              <>
                <svg viewBox="0 0 365 118" className="w-full h-40 overflow-visible">
                  <defs>
                    <linearGradient id="analyticsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={activeSeries.color} stopOpacity="0.35" />
                      <stop offset="100%" stopColor={activeSeries.color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {areaPath && <path d={areaPath} fill="url(#analyticsAreaGrad)" />}
                  {coords.length > 1 && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke={activeSeries.color}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {coords.map((pt, idx) => (
                    <g key={idx}>
                      <circle cx={pt.x} cy={pt.y} r="4.8" fill="#070A0F" stroke={activeSeries.color} strokeWidth="2.5" />
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        fill="#CBD5E1"
                        fontSize="8.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.val}
                      </text>
                    </g>
                  ))}
                </svg>
                <div className="flex justify-between text-[10px] text-slate-400 px-2 pt-1 font-mono-num">
                  {coords.map((c, idx) => (
                    <span key={idx} className={idx === coords.length - 1 ? 'text-lime-300 font-bold' : ''}>
                      {c.label}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Keto Compliance Score + Logged Meals Today */}
        <section className="lg:col-span-5 luxury-card rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" aria-hidden="true" />
                {tr('هەڵسەنگاندنی کیتۆ و ژەمەکان', 'هەڵسەنگاندنا کیتۆ و دانان')}
              </h3>
              <span className="font-mono-num text-xl font-extrabold text-lime-400">{ketoScore}٪</span>
            </div>

            <div className="rounded-2xl bg-slate-950/85 border border-lime-400/25 p-4 flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-lime-400 shrink-0" aria-hidden="true" />
              <div className="text-xs text-slate-200 leading-relaxed">
                {ketoScore >= 85
                  ? tr('نمرەی کیتۆسیست شاهانەیە! جەستەت بە تەواوی لەسەر چەوری سووتاندنە.', 'نمرەیا کیتۆسیسا تە شاهانەیە! لەشێ تە ب تەمامی ل سەر سووتنا چەورێ یە.')
                  : tr('ئەمڕۆ ئاو و پڕۆتینی پاک زیاتر بخۆ تا نمرەی کیتۆت بگاتە ٩٠٪+.', 'ئەڤرۆ ئاڤ و پڕۆتینێ پاقژ پتر بخۆ دا نمرەیا کیتۆیا تە بگەهیتە ٩٠٪+.')}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                  {tr('ژەمە تۆمارکراوەکانی ئەمڕۆ', 'دانێن تۆمارکری یێن ئەڤرۆ')} ({loggedMealsToday.length})
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('foods')}
                  className="text-lime-300 hover:text-lime-200 font-bold"
                >
                  {tr('+ زیادکردنی ژەم', '+ زێدەکرنا دانی')}
                </button>
              </div>

              {loggedMealsToday.length === 0 ? (
                <div className="rounded-xl bg-slate-950/75 border border-white/10 p-4 text-xs text-slate-400 text-center">
                  {tr('هێشتا هیچ ژەمێک بۆ ئەمڕۆ تۆمار نەکراوە. بڕۆ بەشی خواردنە کوردییەکان بۆ تۆمارکردن!', 'هێشتا چ دان بۆ ئەڤرۆ نەهاتینە تۆمارکرن. هەرە پشکا خوارنێن کوردی بۆ تۆمارکرنێ!')}
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {loggedMealsToday.map((m, idx) => (
                    <div
                      key={m.id || idx}
                      className="rounded-xl bg-slate-950/80 border border-white/10 px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-white truncate max-w-[170px]">{tr(m.nameKu)}</span>
                      <span className="font-mono-num text-slate-300">
                        {m.calories} {tr('کال', 'کال')} · {m.netCarbs}{tr('گ کارب', 'گ کارب')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigateTab('planner')}
              className="py-2.5 px-3 rounded-xl bg-slate-900 border border-white/15 text-white font-bold hover:border-lime-400/50 flex items-center justify-center gap-1.5"
            >
              <Activity className="w-4 h-4 text-lime-400" aria-hidden="true" />
              {tr('پلاندانەری ڕۆژانە', 'پلاندانەرا ڕۆژانە')}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('vip')}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold hover:brightness-105 flex items-center justify-center gap-1.5"
            >
              <Flame className="w-4 h-4" aria-hidden="true" />
              {tr('ستۆدیۆی VIP', 'ستۆدیۆیا VIP')}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
