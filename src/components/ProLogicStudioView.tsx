import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  Barcode,
  Bell,
  Calculator,
  Calendar,
  CheckCircle2,
  Crown,
  Download,
  Droplets,
  Dumbbell,
  EyeOff,
  Flame,
  History,
  Layers,
  Lock,
  Moon,
  Printer,
  RotateCcw,
  Ruler,
  Scale,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Timer,
  TrendingUp,
  Users,
  Utensils,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppearanceMode, DailyLog, Dialect, NavTab, UserProfile } from '../types/zindoofit';
import { KURDISH_FOODS } from '../data/kurdishFoods';
import { APP_MEDIA } from '../assets/media';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface ProLogicStudioViewProps {
  profile: UserProfile | null;
  todayLog: DailyLog;
  isVipEffective: boolean;
  appearance: AppearanceMode;
  onToggleAppearance: (mode: AppearanceMode) => void;
  scaleFreeMode: boolean;
  onToggleScaleFree: () => void;
  dialect: Dialect;
  onChangeDialect: (d: Dialect) => void;
  onUpdateLog: (patch: Partial<DailyLog>) => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
  onPrintReport?: () => void;
}

type StudioCat = 'all' | 'keto' | 'gym' | 'progress' | 'ux';
type TierFilter = 'all' | 'free' | 'vip_pro';

interface SetRecord {
  id: string;
  exercise: string;
  weightKg: number;
  reps: number;
  timeKu: string;
}

const BARCODE_DB = [
  { code: '8690101', nameKu: 'پەنیری کوردی سپی بێ کارب', cal: 280, protein: 19, fat: 22, netCarbs: 1, keto: true },
  { code: '8690202', nameKu: 'ڕۆنی زەیتوونی ساردکراوی هەورامان', cal: 120, protein: 0, fat: 14, netCarbs: 0, keto: true },
  { code: '8690303', nameKu: 'شۆکۆلاتەی تاڵ ٨٥٪ بێ شەکر', cal: 170, protein: 3, fat: 14, netCarbs: 4, keto: true },
  { code: '8690404', nameKu: 'شەربەتی گازی ئاسایی (قەدەغە لە کیتۆ)', cal: 140, protein: 0, fat: 0, netCarbs: 36, keto: false },
  { code: '8690505', nameKu: 'ئاردی بادەمی خاو', cal: 165, protein: 6, fat: 14, netCarbs: 2, keto: true },
];

const EXERCISE_ALTERNATIVES = [
  { main: 'باربێل بێنچ پرێس', primary: 'سنگی ناوەڕاست', secondary: 'شان و سێسەری قۆڵ', swap: 'دەمبڵ پرێس یان پوش-ئەپی قورس (ئەگەر شان ئازاری هەبێت)' },
  { main: 'باربێل سکوات', primary: 'ڕانی پێشەوە و سمت', secondary: 'ماسولکەی ناوەڕاستی سک', swap: 'لێگ پرێس یان گۆبلێت سکوات (پاراستنی پشتی خوارەوە)' },
  { main: 'لات پولداون', primary: 'پشتی فراوان (Lats)', secondary: 'بایسێپس', swap: 'دەمبڵ ڕۆو یان کەیبڵ سیتد ڕۆو' },
];

export const ProLogicStudioView: React.FC<ProLogicStudioViewProps> = ({
  profile,
  todayLog,
  isVipEffective,
  appearance,
  onToggleAppearance,
  scaleFreeMode,
  onToggleScaleFree,
  dialect,
  onChangeDialect,
  onUpdateLog,
  onNavigateTab,
  onPrintReport,
}) => {
  const { tr } = useTr();
  const uid = profile?.uid || todayLog.userId || 'user';
  const [catFilter, setCatFilter] = useState<StudioCat>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [unitMetric, setUnitMetric] = useState<'metric' | 'imperial'>('metric');
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);

  // 1. Net Carb Calculator
  const [totalCarbs, setTotalCarbs] = useState<number>(18);
  const [fiberGrams, setFiberGrams] = useState<number>(7);
  const [sugarAlcohol, setSugarAlcohol] = useState<number>(5);
  const netCarbsCalc = Math.max(0, totalCarbs - fiberGrams - sugarAlcohol);

  // 2. Barcode DB
  const [barcodeInput, setBarcodeInput] = useState<string>('8690101');
  const matchedBarcode = useMemo(
    () => BARCODE_DB.find((b) => b.code === barcodeInput.trim()),
    [barcodeInput]
  );

  // 3. Fasting Schedule
  const [fastPlan, setFastPlan] = useState<'16:8' | '18:6' | '20:4'>('16:8');

  // 4. Water & Electrolytes
  const userWeight = profile?.weightKg || 78;
  const elecSodium = Math.round(userWeight * 55);
  const elecPotassium = Math.round(userWeight * 42);
  const elecMagnesium = 400;

  // 5. Ketone & Glucose Timeline (VIP PRO) — purely user-logged
  const [ketoneLogs, setKetoneLogs] = useState<Array<{ method: string; ketone: number; glucose: number; date: string }>>(() => {
    try {
      const raw = localStorage.getItem(`zindoofit_ketones_${uid}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [newKetMethod, setNewKetMethod] = useState<'خوێن' | 'میز' | 'هەناسە'>('خوێن');
  const [newKetVal, setNewKetVal] = useState<number>(todayLog.ketonesMmol || 0);
  const [newGlucVal, setNewGlucVal] = useState<number>(todayLog.glucoseMgDl || 0);

  // 7 & 8. Quick Food Filter & 2-3 Food Comparison
  const [maxCarbFilter, setMaxCarbFilter] = useState<number>(8);
  const [minProtFilter, setMinProtFilter] = useState<number>(10);
  const [compareIds, setCompareIds] = useState<string[]>(
    KURDISH_FOODS.slice(0, 3).map((f) => f.id)
  );
  const filteredFoods = useMemo(
    () =>
      KURDISH_FOODS.filter((f) => f.netCarbs <= maxCarbFilter && f.protein >= minProtFilter).slice(0, 6),
    [maxCarbFilter, minProtFilter]
  );
  const comparedFoods = useMemo(
    () => KURDISH_FOODS.filter((f) => compareIds.includes(f.id)).slice(0, 3),
    [compareIds]
  );

  // 9 & 27. Set Logger with Previous Record & Undo History — purely user-logged
  const [setHistory, setSetHistory] = useState<SetRecord[]>(() => {
    try {
      const raw = localStorage.getItem(`zindoofit_sets_${uid}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [undoStack, setUndoStack] = useState<SetRecord[][]>([]);
  const [logEx, setLogEx] = useState<string>('باربێل بێنچ پرێس');
  const [logKg, setLogKg] = useState<number>(60);
  const [logReps, setLogReps] = useState<number>(8);

  useEffect(() => {
    try {
      localStorage.setItem(`zindoofit_ketones_${uid}`, JSON.stringify(ketoneLogs));
    } catch {
      // ignore storage errors
    }
  }, [ketoneLogs, uid]);

  useEffect(() => {
    try {
      localStorage.setItem(`zindoofit_sets_${uid}`, JSON.stringify(setHistory));
    } catch {
      // ignore storage errors
    }
  }, [setHistory, uid]);

  // 10. 1RM Epley & Brzycki
  const [rmWeight, setRmWeight] = useState<number>(80);
  const [rmReps, setRmReps] = useState<number>(6);
  const epley1RM = Math.round(rmWeight * (1 + rmReps / 30));
  const brzycki1RM = rmReps < 37 ? Math.round(rmWeight * (36 / (37 - rmReps))) : epley1RM;

  // 11 & 14. Rest & Warmup Timers
  const [restType, setRestType] = useState<'compound' | 'isolation'>('compound');
  const [restLeft, setRestLeft] = useState<number>(120);
  const [restOn, setRestOn] = useState<boolean>(false);
  const [warmupLeft, setWarmupLeft] = useState<number>(180);
  const [warmupOn, setWarmupOn] = useState<boolean>(false);

  // 12 & 13. Muscle & Swap selector
  const [selectedExIdx, setSelectedExIdx] = useState<number>(0);

  // 15 & 16. Deload Split & Session Volume (VIP PRO)
  const [splitType, setSplitType] = useState<'PPL' | 'Upper/Lower'>('PPL');
  const [deloadWeek, setDeloadWeek] = useState<boolean>(false);
  const totalVolume = useMemo(
    () => setHistory.reduce((acc, s) => acc + s.weightKg * s.reps, 0),
    [setHistory]
  );

  // 17 & 20. Body Measurements + US Navy Body Fat %
  const [neckCm, setNeckCm] = useState<number>(39);
  const [waistCm, setWaistCm] = useState<number>(84);
  const [chestCm, setChestCm] = useState<number>(104);
  const [armCm, setArmCm] = useState<number>(38);
  const [thighCm, setThighCm] = useState<number>(58);
  const heightCm = profile?.heightCm || 175;
  const navyBodyFat = useMemo(() => {
    const diff = Math.max(10, waistCm - neckCm);
    const pct = 495 / (1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(heightCm)) - 450;
    return Math.max(5, Math.min(55, Number(pct.toFixed(1))));
  }, [waistCm, neckCm, heightCm]);

  // 18. Split-View Before/After Slider (VIP PRO)
  const [splitPos, setSplitPos] = useState<number>(50);

  // 22. Streak Shield (VIP PRO)
  const [shieldCount, setShieldCount] = useState<number>(2);

  // 26. Local Reminders
  const [remindWater, setRemindWater] = useState<boolean>(true);
  const [remindGym, setRemindGym] = useState<boolean>(true);

  // 28. Barbell Plate Calculator
  const [targetBarKg, setTargetBarKg] = useState<number>(100);
  const platesPerSide = useMemo(() => {
    let rem = Math.max(0, (targetBarKg - 20) / 2);
    const avail = [25, 20, 15, 10, 5, 2.5, 1.25];
    const res: number[] = [];
    for (const p of avail) {
      while (rem >= p - 0.001) {
        res.push(p);
        rem -= p;
      }
    }
    return res;
  }, [targetBarKg]);

  // 29. Family Multi-Profile (VIP PRO)
  const [familyProfiles, setFamilyProfiles] = useState<string[]>([
    profile?.displayName || 'سەرەکی (تۆ)',
  ]);
  const [newFamName, setNewFamName] = useState<string>('');

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  useEffect(() => {
    if (!restOn) return;
    const t = window.setInterval(() => {
      setRestLeft((v) => {
        if (v <= 1) {
          setRestOn(false);
          if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(250);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [restOn]);

  useEffect(() => {
    if (!warmupOn) return;
    const t = window.setInterval(() => {
      setWarmupLeft((v) => (v <= 1 ? 0 : v - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [warmupOn]);

  const handleAddSet = () => {
    setUndoStack((prev) => [...prev, setHistory]);
    setSetHistory((prev) => [
      {
        id: `set_${Date.now()}`,
        exercise: logEx,
        weightKg: logKg,
        reps: logReps,
        timeKu: 'ئێستا',
      },
      ...prev,
    ]);
    if (!isOnline) setOfflineQueueCount((c) => c + 1);
  };

  const handleUndoSet = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setSetHistory(last);
    setUndoStack((prev) => prev.slice(0, -1));
  };

  const handleExportCsv = () => {
    const rows = [
      ['جۆر', 'وردەکاری', 'بڕ/کێش', 'کات/تێبینی'],
      ['کالۆری ئەمڕۆ', String(todayLog.calories || 0), 'کالۆری', todayLog.dateKey],
      ['کاربی سافی', String(todayLog.netCarbs || 0), 'گرام', todayLog.dateKey],
      ['ئاو', String(todayLog.waterMl || 0), 'مل', todayLog.dateKey],
      ['کیتۆن', String(todayLog.ketonesMmol || 0), 'mmol/L', todayLog.dateKey],
      ...setHistory.map((s) => ['ڕاهێنان', s.exercise, `${s.weightKg}kg x ${s.reps}`, s.timeKu]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KurdFit_${todayLog.dateKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const displayWeight = (kg: number) =>
    unitMetric === 'metric' ? `${kg} ${tr('کگم', 'کگم')}` : `${(kg * 2.20462).toFixed(1)} ${tr('پاوەند', 'پاوەند')}`;
  const displayLen = (cm: number) =>
    unitMetric === 'metric' ? `${cm} ${tr('سم', 'سم')}` : `${(cm / 2.54).toFixed(1)} ${tr('ئینج', 'ئینج')}`;
  const displayVol = (ml: number) =>
    unitMetric === 'metric' ? `${ml} ${tr('مل', 'مل')}` : `${(ml * 0.033814).toFixed(1)} ${tr('ئۆنس', 'ئۆنس')}`;

  const showBlock = (cat: StudioCat, tier: 'free' | 'vip_pro') => {
    const catOk = catFilter === 'all' || catFilter === cat;
    const tierOk = tierFilter === 'all' || tierFilter === tier;
    return catOk && tierOk;
  };

  const VipProOverlay = ({ title }: { title: string }) => (
    <div className="rounded-2xl bg-slate-950/90 border border-amber-400/40 p-5 text-center space-y-3">
      <Lock className="w-7 h-7 text-amber-400 mx-auto" aria-hidden="true" />
      <div className="text-sm font-extrabold text-amber-300">{tr('تایبەتمەندیی VIP پڕۆ:', 'تایبەتمەندییا VIP پڕۆ:')} {tr(title)}</div>
      <p className="text-xs text-slate-300">
        {tr(
          'ئەم ئامرازە تایبەتە بە بەشداربووانی VIP پڕۆ (دەتوانیت لە بەشی VIP بە ٧ ڕۆژی خۆڕایی بیکەیتەوە).',
          'ئەڤ ئامرازە تایبەتە ب بەشداربوویێن VIP پڕۆ (دشێی د پشکا VIP دا ب ٧ ڕۆژێن بێ بەرامبەر ڤەبکەی).'
        )}
      </p>
      <button
        type="button"
        onClick={() => onNavigateTab('vip')}
        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold text-xs hover:brightness-105"
      >
        {tr('کردنەوە لە بەشی VIP پڕۆ', 'ڤەکرن د پشکا VIP پڕۆ دا')}
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="luxury-card royal-shimmer rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <KurdFitLogoBadge size="sm" />
            <div className="flex items-center gap-2 text-xs font-bold text-lime-400">
              <Layers className="w-4 h-4" aria-hidden="true" />
              {tr('سەنتەری ٣٠ ئامرازی پڕۆ و بێبەرامبەر (بەبێ پێویستی بە AI)', 'سەنتەرێ ٣٠ ئامرازێن پڕۆ و بێ بەرامبەر (بێ پێدڤییا AI)')}
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold luxury-gradient-text">
            {tr('ئامرازە وردەکانی کیتۆ، جیم، پێوانە و ئۆفلاین', 'ئامرازێن هویر یێن کیتۆ، جیم، پیڤان و ئۆفلاین')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            {tr(
              '١٨ ئامرازی بنەڕەتی بە تەواوی بەبێ بەرامبەرن، و ١٢ ئامرازی پێشکەوتووی شیکاری و مێژوویی تایبەتن بە VIP پڕۆ.',
              '١٨ ئامرازێن بنەڕەتی ب تەمامی بێ بەرامبەرن، و ١٢ ئامرازێن پێشکەفتی یێن شیکاری و دیرۆکی تایبەتن ب VIP پڕۆ.'
            )}
          </p>
        </div>

        {/* Tier & Category Filter */}
        <div className="flex flex-wrap gap-2 text-xs">
          {(
            [
              { id: 'all', label: tr('هەموو (٣٠)', 'هەمی (٣٠)') },
              { id: 'free', label: tr('بەبێ بەرامبەر (١٨)', 'بێ بەرامبەر (١٨)') },
              { id: 'vip_pro', label: 'VIP پڕۆ (١٢)' },
            ] as const
          ).map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTierFilter(tf.id)}
              className={`px-3 py-2 rounded-xl font-bold border transition-colors ${
                tierFilter === tf.id
                  ? 'bg-lime-400 text-slate-950 border-lime-300'
                  : 'bg-slate-950 text-slate-300 border-white/10'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'all', label: tr('هەموو بەشەکان', 'هەمی پشک') },
          { id: 'keto', label: tr('١. کیتۆ و خۆراک (٨)', '١. کیتۆ و خوارن (٨)') },
          { id: 'gym', label: tr('٢. جیم و ڕاهێنان (٨)', '٢. جیم و ڕاهێنان (٨)') },
          { id: 'progress', label: tr('٣. پێشکەوتن و داتا (٦)', '٣. پێشکەفتن و داتا (٦)') },
          { id: 'ux', label: tr('٤. ئۆفلاین و هەژمار (٨)', '٤. ئۆفلاین و هەژمار (٨)') },
        ].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCatFilter(c.id as StudioCat)}
            className={`px-3.5 py-2 rounded-xl font-bold border transition-colors ${
              catFilter === c.id
                ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* SECTION 1: KETO & NUTRITION LOGIC */}
      <div className="grid lg:grid-cols-2 gap-6">
        {showBlock('keto', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-lime-400" aria-hidden="true" />
                {tr('ژمێرەری وردی نێت-کارب (Net Carb)', 'هەژمارکەرا هویر یا کاربێ سافی (Net Carb)')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">{tr('کۆی کارب', 'کۆما کاربێ')}</span>
                <input type="number" value={totalCarbs} onChange={(e) => setTotalCarbs(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">{tr('ڕیشاڵ (Fiber)', 'ڕیشاڵ (Fiber)')}</span>
                <input type="number" value={fiberGrams} onChange={(e) => setFiberGrams(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">{tr('ئەلکوحولی شەکر', 'ئەلکوحولێ شەکری')}</span>
                <input type="number" value={sugarAlcohol} onChange={(e) => setSugarAlcohol(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              </label>
            </div>
            <div className="rounded-xl bg-slate-950/85 border border-lime-400/35 p-3 flex items-center justify-between text-xs">
              <span className="text-slate-300">{tr('کاربۆهیدراتی پوخت (Net Carbs) + کۆی ئەمڕۆ:', 'کاربۆهیدراتێ سافی + کۆما ئەڤرۆ:')}</span>
              <span className="font-mono-num font-extrabold text-lime-400 text-sm">
                {netCarbsCalc}{tr('گ')} ({tr('ئەمڕۆ:', 'ئەڤرۆ:')} {todayLog.netCarbs || 0}{tr('گ')})
              </span>
            </div>
          </div>
        )}

        {showBlock('keto', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Barcode className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                {tr('تۆمار و سکانکردنی بارکۆد بە داتابەیس (بێ AI)', 'تۆمار و سکانکرنا بارکۆدی ب داتابەیسێ (بێ AI)')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="flex gap-2 text-xs">
              <input
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder={tr('کۆدی بارکۆد (نموونە: 8690101 تا 8690505)', 'کۆدێ بارکۆدی (نموونە: 8690101 هەتا 8690505)')}
                className="flex-1 rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
              />
              <button
                type="button"
                onClick={() => {
                  const currentIdx = BARCODE_DB.findIndex((b) => b.code === barcodeInput.trim());
                  const nextIdx = (currentIdx + 1) % BARCODE_DB.length;
                  setBarcodeInput(BARCODE_DB[nextIdx].code);
                }}
                className="px-3 py-2 rounded-xl bg-cyan-400 text-slate-950 font-bold"
              >
                {tr('نموونەی تر', 'نموونەیێ دی')}
              </button>
            </div>
            {matchedBarcode ? (
              <div className={`rounded-xl p-3 border text-xs ${matchedBarcode.keto ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-rose-500/10 border-rose-400/40'}`}>
                <div className="font-bold text-white">{tr(matchedBarcode.nameKu)}</div>
                <div className="font-mono-num text-slate-300 mt-1">
                  {matchedBarcode.cal} {tr('کال', 'کال')} · {tr('پڕۆتین', 'پڕۆتین')} {matchedBarcode.protein}{tr('گ')} · {tr('چەوری', 'چەوری')} {matchedBarcode.fat}{tr('گ')} · {tr('نێت-کارب', 'کاربێ سافی')} {matchedBarcode.netCarbs}{tr('گ')}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400">{tr('کۆدەکانی نموونە تاقیبکەرەوە:', 'کۆدێن نموونە تاقی بکە:')} 8690101, 8690202, 8690303, 8690404, 8690505</div>
            )}
          </div>
        )}

        {showBlock('keto', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Timer className="w-5 h-5 text-amber-300" aria-hidden="true" />
                {tr('خشتەی ڕۆژوو (16:8 · 18:6 · 20:4) و ئەلیکترۆلایت', 'خشتەیێ ڕۆژیێ (16:8 · 18:6 · 20:4) و ئێلیکترۆلایت')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['16:8', '18:6', '20:4'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFastPlan(p)}
                  className={`py-2 rounded-xl font-mono-num font-bold border ${
                    fastPlan === p ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-950 text-slate-300 border-white/10'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
              <div className="rounded-xl bg-slate-950/85 p-2.5 border border-cyan-400/25">
                <div className="text-[10px] text-slate-400">{tr('ئاو', 'ئاڤ')} ({displayVol(todayLog.waterMl || 0)})</div>
                <button type="button" onClick={() => onUpdateLog({ waterMl: (todayLog.waterMl || 0) + 250 })} className="text-cyan-300 font-bold mt-1">
                  {tr('+٢٥٠ مل', '+٢٥٠ مل')}
                </button>
              </div>
              <div className="rounded-xl bg-slate-950/85 p-2.5 border border-lime-400/25">
                <div className="text-[10px] text-slate-400">{tr('سۆدیۆم', 'سۆدیۆم')}</div>
                <div className="text-lime-300 font-bold mt-1">{elecSodium} {tr('مگ', 'مگ')}</div>
              </div>
              <div className="rounded-xl bg-slate-950/85 p-2.5 border border-amber-400/25">
                <div className="text-[10px] text-slate-400">{tr('پۆتاسیۆم / مەگ', 'پۆتاسیۆم / مەگ')}</div>
                <div className="text-amber-300 font-bold mt-1">{elecPotassium}/{elecMagnesium}</div>
              </div>
            </div>
          </div>
        )}

        {showBlock('keto', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Utensils className="w-5 h-5 text-emerald-300" aria-hidden="true" />
                {tr('فلتەری خێرا و بەراوردی ٢-٣ خۆراک لە تەنیشت یەک', 'فلتەرێ بلەز و هەڤبەرکرنا ٢-٣ خوارنان ل تەنشت ئێک')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">{tr('زۆرترین نێت-کارب', 'زۆرترین کاربێ سافی')} ({maxCarbFilter}{tr('گ')})</span>
                <input type="range" min={0} max={30} value={maxCarbFilter} onChange={(e) => setMaxCarbFilter(Number(e.target.value))} className="w-full accent-lime-400" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">{tr('کەمترین پڕۆتین', 'کێمترین پڕۆتین')} ({minProtFilter}{tr('گ')})</span>
                <input type="range" min={0} max={40} value={minProtFilter} onChange={(e) => setMinProtFilter(Number(e.target.value))} className="w-full accent-cyan-400" />
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredFoods.map((f) => {
                const picked = compareIds.includes(f.id);
                const fname = dialect === 'badini' && f.nameBadini ? f.nameBadini : tr(f.nameKu);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      setCompareIds((prev) =>
                        prev.includes(f.id)
                          ? prev.filter((id) => id !== f.id)
                          : [...prev.slice(-2), f.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                      picked ? 'bg-lime-400 text-slate-950 font-bold border-lime-300' : 'bg-slate-950 text-slate-300 border-white/10'
                    }`}
                  >
                    {fname}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {comparedFoods.map((cf) => (
                <div key={cf.id} className="rounded-xl bg-slate-950/90 border border-white/10 p-2.5 space-y-1">
                  <div className="font-bold text-white truncate">{dialect === 'badini' && cf.nameBadini ? cf.nameBadini : tr(cf.nameKu)}</div>
                  <div className="font-mono-num text-lime-300">{cf.calories} {tr('کالۆری', 'کالۆری')}</div>
                  <div className="font-mono-num text-orange-300">{tr('کارب:', 'کارب:')} {cf.netCarbs}{tr('گ')}</div>
                  <div className="font-mono-num text-cyan-300">{tr('پڕۆتین:', 'پڕۆتین:')} {cf.protein}{tr('گ')}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIP PRO: Ketone Timeline & Categorized Shopping List */}
        {showBlock('keto', 'vip_pro') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4 border-amber-400/35">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-amber-400" aria-hidden="true" />
                {tr('تۆماری مێژوویی کیتۆن و شەکری خوێن (خوێن/میز/هەناسە)', 'تۆمارا دیرۆکی یا کیتۆن و شەکرێ خوینێ (خوین/میز/هەناسە)')}
              </h3>
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" aria-hidden="true" /> VIP پڕۆ
              </span>
            </div>
            {!isVipEffective ? (
              <VipProOverlay title="تۆماری مێژوویی کیتۆن و شەکری خوێن" />
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <select value={newKetMethod} onChange={(e) => setNewKetMethod(e.target.value as typeof newKetMethod)} className="rounded-xl bg-slate-950 border border-white/15 p-2 text-white">
                    <option value="خوێن">{tr('خوێن', 'خوین')}</option>
                    <option value="میز">{tr('میز', 'میز')}</option>
                    <option value="هەناسە">{tr('هەناسە', 'هەناسە')}</option>
                  </select>
                  <input type="number" step="0.1" value={newKetVal} onChange={(e) => setNewKetVal(Number(e.target.value) || 0)} placeholder={tr('کیتۆن', 'کیتۆن')} className="rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
                  <input type="number" value={newGlucVal} onChange={(e) => setNewGlucVal(Number(e.target.value) || 0)} placeholder={tr('شەکر', 'شەکر')} className="rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setKetoneLogs((p) => [...p, { method: newKetMethod, ketone: newKetVal, glucose: newGlucVal, date: 'ئێستا' }]);
                    onUpdateLog({ ketonesMmol: newKetVal, glucoseMgDl: Math.round(newGlucVal) });
                  }}
                  className="w-full py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  {tr('تۆمارکردن لە هێڵی کاتدا', 'تۆمارکرن د هێلا دەمی دا')}
                </button>
                <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs">
                  {ketoneLogs.length === 0 ? (
                    <div className="rounded-xl bg-slate-950/70 px-3 py-2 text-slate-400 text-center border border-white/10">
                      {tr('هێشتا هیچ پشکنینێکی کیتۆن و شەکر تۆمار نەکراوە.', 'هێشتا چ پشکنینێن کیتۆن و شەکری نەهاتینە تۆمارکرن.')}
                    </div>
                  ) : (
                    ketoneLogs.map((kl, idx) => (
                      <div key={idx} className="rounded-xl bg-slate-950/85 px-3 py-2 flex justify-between border border-white/10">
                        <span className="text-slate-300">{tr(kl.date)} ({tr(kl.method)})</span>
                        <span className="font-mono-num text-amber-300 font-bold">{kl.ketone} mmol · {kl.glucose} mg/dL</span>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {showBlock('keto', 'vip_pro') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4 border-amber-400/35">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-400" aria-hidden="true" />
                {tr('لیستی کڕینی مارکێتی پۆلێنکراو بەپێی پلان', 'لیستا کڕینا مارکێتێ یا پۆلێنکری ل دویڤ پلانی')}
              </h3>
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" aria-hidden="true" /> VIP پڕۆ
              </span>
            </div>
            {!isVipEffective ? (
              <VipProOverlay title="لیستی کڕینی مارکێتی پۆلێنکراو" />
            ) : (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {[
                  { cat: tr('گۆشت و ماسی', 'گۆشت و ماسی'), items: tr('قیمەی بەرخ، سنگی مریشک، ماسی سالمۆن', 'قیمەیا بەرخی، سینگێ مریشکێ، ماسییا سالمۆن') },
                  { cat: tr('سەوزە', 'سەوزە'), items: tr('سپێناخ، برۆکلی، کاهوو، ئاڤۆکادۆ', 'سپێناخ، برۆکلی، خاس، ئاڤۆکادۆ') },
                  { cat: tr('لبنیات و هێلکە', 'شیرەمەنی و هێک'), items: tr('٢٤ هێلکە، پەنیری کوردی، ماستی کوردی', '٢٤ هێک، پەنیرێ کوردی، ماستێ کوردی') },
                  { cat: tr('چەورییە پاکەکان', 'چەورییێن پاقژ'), items: tr('ڕۆنی زەیتوون، کەرەی سروشتی، بادەم', 'زەیتا زەیتوونێ، نیڤشکێ سروشتی، بادەم') },
                ].map((grp) => (
                  <div key={grp.cat} className="rounded-xl bg-slate-950/85 border border-white/10 p-3 space-y-1">
                    <div className="font-bold text-lime-300">{grp.cat}</div>
                    <div className="text-[11px] text-slate-300">{grp.items}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 2: GYM & TRAINING SYSTEM */}
      <div className="grid lg:grid-cols-2 gap-6">
        {showBlock('gym', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-lime-400" aria-hidden="true" />
                {tr('تۆمارکردنی سێت و کێش + گەڕانەوە (Undo)', 'تۆمارکرنا سێت و کێشی + ڤەگەڕیان (Undo)')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <input type="text" value={logEx} onChange={(e) => setLogEx(e.target.value)} className="rounded-xl bg-slate-950 border border-white/15 p-2 text-white" />
              <input type="number" value={logKg} onChange={(e) => setLogKg(Number(e.target.value) || 0)} className="rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              <input type="number" value={logReps} onChange={(e) => setLogReps(Number(e.target.value) || 0)} className="rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleAddSet} className="flex-1 py-2 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs">
                {tr('تۆمارکردنی سێت', 'تۆمارکرنا سێتێ')}
              </button>
              <button type="button" onClick={handleUndoSet} disabled={undoStack.length === 0} className="px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-amber-300 font-bold text-xs flex items-center gap-1 disabled:opacity-40">
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> {tr('گەڕانەوە (Undo)', 'ڤەگەڕیان (Undo)')}
              </button>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs">
              {setHistory.length === 0 ? (
                <div className="rounded-xl bg-slate-950/70 px-3 py-2 text-slate-400 text-center border border-white/10">
                  {tr('هێشتا هیچ سێتێکی ڕاهێنان تۆمار نەکراوە.', 'هێشتا چ سێتێن ڕاهێنانێ نەهاتینە تۆمارکرن.')}
                </div>
              ) : (
                setHistory.map((s) => (
                  <div key={s.id} className="rounded-xl bg-slate-950/85 px-3 py-2 flex justify-between border border-white/10">
                    <span className="font-bold text-white">{tr(s.exercise)}</span>
                    <span className="font-mono-num text-cyan-300">
                      {displayWeight(s.weightKg)} × {s.reps} ({tr(s.timeKu)})
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {showBlock('gym', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-400" aria-hidden="true" />
                {tr('ژمێرەری 1RM (Epley و Brzycki) + دابەشکردنی باربێڵ', 'هەژمارکەرا 1RM (Epley و Brzycki) + پارڤەکرنا باربێلێ')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">{tr('کێش (کگم)', 'کێش (کگم)')}</span>
                <input type="number" value={rmWeight} onChange={(e) => setRmWeight(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">{tr('دووبارەبوونەوە', 'دوبارەبوون')}</span>
                <input type="number" value={rmReps} onChange={(e) => setRmReps(Number(e.target.value) || 1)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono-num text-xs text-center">
              <div className="rounded-xl bg-slate-950 p-2.5 border border-lime-400/30">
                <div className="text-[10px] text-slate-400">Epley 1RM</div>
                <div className="font-extrabold text-lime-400">{displayWeight(epley1RM)}</div>
              </div>
              <div className="rounded-xl bg-slate-950 p-2.5 border border-cyan-400/30">
                <div className="text-[10px] text-slate-400">Brzycki 1RM</div>
                <div className="font-extrabold text-cyan-300">{displayWeight(brzycki1RM)}</div>
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/90 border border-white/10 p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-bold">{tr('پلێتەکان بۆ هەر لایەکی باربێڵی ٢٠ کگم:', 'پلێت بۆ هەر لایەکێ باربێلێ ٢٠ کگم:')}</span>
                <input type="number" value={targetBarKg} onChange={(e) => setTargetBarKg(Number(e.target.value) || 20)} className="w-20 rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-white font-mono-num text-center" />
              </div>
              <div className="text-amber-300 font-mono-num">
                {platesPerSide.length > 0 ? platesPerSide.map((p) => `${p}kg`).join(' + ') : tr('تەنها شیشی ٢٠ کگم', 'بتنێ شیشێ ٢٠ کگم')}
              </div>
            </div>
          </div>
        )}

        {showBlock('gym', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Timer className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                {tr('تایمەری پشوو (سەرەکی/لاوەکی) + گەرمکردنەوە', 'تایمەرا بێهنڤەدانێ (سەرەکی/لاوەکی) + گەرمکرن')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-3 space-y-2">
                <div className="flex gap-1">
                  <button type="button" onClick={() => { setRestType('compound'); setRestLeft(120); setRestOn(false); }} className={`flex-1 py-1 rounded-lg font-bold ${restType === 'compound' ? 'bg-lime-400 text-slate-950' : 'bg-slate-900 text-slate-300'}`}>{tr('قورس (١٢٠چ)', 'گران (١٢٠چ)')}</button>
                  <button type="button" onClick={() => { setRestType('isolation'); setRestLeft(60); setRestOn(false); }} className={`flex-1 py-1 rounded-lg font-bold ${restType === 'isolation' ? 'bg-cyan-400 text-slate-950' : 'bg-slate-900 text-slate-300'}`}>{tr('لاوەکی (٦٠چ)', 'لاوەکی (٦٠چ)')}</button>
                </div>
                <div className="text-2xl font-extrabold font-mono-num text-center text-white">{restLeft}{tr('چ', 'چ')}</div>
                <button type="button" onClick={() => setRestOn((v) => !v)} className="w-full py-1.5 rounded-lg bg-lime-400 text-slate-950 font-bold">
                  {restOn ? tr('وەستاندن', 'ڕاگرتن') : tr('دەستپێکردن', 'دەستپێکرن')}
                </button>
              </div>
              <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-3 space-y-2">
                <div className="font-bold text-amber-300 text-center">{tr('گەرمکردنەوە و کشان', 'گەرمکرن و کێشان')}</div>
                <div className="text-2xl font-extrabold font-mono-num text-center text-amber-200">{warmupLeft}{tr('چ', 'چ')}</div>
                <button type="button" onClick={() => setWarmupOn((v) => !v)} className="w-full py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold">
                  {warmupOn ? tr('وەستاندن', 'ڕاگرتن') : tr('دەستپێکردنی ٣ خولەک', 'دەستپێکرنا ٣ خولەکان')}
                </button>
              </div>
            </div>
          </div>
        )}

        {showBlock('gym', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-fuchsia-300" aria-hidden="true" />
                {tr('نەخشەی ماسولکە و جێگرەوەی ئامێری جیم', 'نەخشەیێ ماسولکەی و جێگرەوێ ئامیرێ جیمێ')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {EXERCISE_ALTERNATIVES.map((ex, i) => (
                <button
                  key={ex.main}
                  type="button"
                  onClick={() => setSelectedExIdx(i)}
                  className={`px-3 py-1.5 rounded-xl font-bold border ${
                    selectedExIdx === i ? 'bg-fuchsia-400 text-slate-950 border-fuchsia-300' : 'bg-slate-950 text-slate-300 border-white/10'
                  }`}
                >
                  {tr(ex.main)}
                </button>
              ))}
            </div>
            <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-3.5 text-xs space-y-1.5">
              <div><span className="text-lime-300 font-bold">{tr('ماسولکەی سەرەکی:', 'ماسولکەیا سەرەکی:')} </span>{tr(EXERCISE_ALTERNATIVES[selectedExIdx].primary)}</div>
              <div><span className="text-cyan-300 font-bold">{tr('ماسولکەی یاریدەدەر:', 'ماسولکەیا هاریکار:')} </span>{tr(EXERCISE_ALTERNATIVES[selectedExIdx].secondary)}</div>
              <div><span className="text-amber-300 font-bold">{tr('جێگرەوە (ئەگەر ئامێر نەبوو یان ئازار هەبوو):', 'جێگرەو (ئەگەر ئامیر نەبوو یان ئێشان هەبوو):')} </span>{tr(EXERCISE_ALTERNATIVES[selectedExIdx].swap)}</div>
            </div>
          </div>
        )}

        {/* VIP PRO: Deload & Split Cycles + Session Total Volume */}
        {showBlock('gym', 'vip_pro') && (
          <div className="lg:col-span-2 luxury-card rounded-3xl p-6 space-y-4 border-amber-400/35">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-400" aria-hidden="true" />
                {tr('سووڕی ڕاهێنان (Deload & Split Cycles) + کۆی کێشی هەڵگیراو (Total Volume)', 'گەڕا ڕاهێنانێ (Deload & Split Cycles) + کۆما کێشێ هەلگرتی (Total Volume)')}
              </h3>
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" aria-hidden="true" /> VIP پڕۆ
              </span>
            </div>
            {!isVipEffective ? (
              <VipProOverlay title="بەڕێوەبردنی سووڕی ڕاهێنان و Total Volume" />
            ) : (
              <div className="grid sm:grid-cols-3 gap-3 text-xs items-center">
                <div className="flex gap-2">
                  {(['PPL', 'Upper/Lower'] as const).map((sp) => (
                    <button key={sp} type="button" onClick={() => setSplitType(sp)} className={`flex-1 py-2 rounded-xl font-bold border ${splitType === sp ? 'bg-amber-400 text-slate-950' : 'bg-slate-950 text-slate-300 border-white/10'}`}>
                      {sp}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setDeloadWeek((v) => !v)} className={`py-2 px-3 rounded-xl font-bold border ${deloadWeek ? 'bg-cyan-400 text-slate-950' : 'bg-slate-950 text-slate-200 border-white/15'}`}>
                  {deloadWeek ? tr('هەفتەی سووککردنەوە (Deload -35%) چالاکە', 'حەفتیا سڤککرنێ (Deload -35%) چالاکە') : tr('چالاککردنی هەفتەی Deload', 'چالاککرنا حەفتیا Deload')}
                </button>
                <div className="rounded-xl bg-slate-950 border border-lime-400/35 p-2.5 text-center font-mono-num">
                  {tr('کۆی قورسایی سێشن:', 'کۆما گرانییا سێشنێ:')} <span className="font-extrabold text-lime-400">{displayVolNumber(totalVolume, unitMetric, tr)}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 3: PROGRESS & DATA TRACKING */}
      <div className="grid lg:grid-cols-2 gap-6">
        {showBlock('progress', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Ruler className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                {tr('ڕێژەی چەوری بە پێوانە (بێ AI) + دۆخی بێ تەرازوو', 'ڕێژەیا چەوری ب پیڤانێ (بێ AI) + شێوازێ بێ تەرازوو')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">{tr('دەوری مل', 'دۆرا ستۆی')} ({displayLen(neckCm)})</span>
                <input type="number" value={neckCm} onChange={(e) => setNeckCm(Number(e.target.value) || 30)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">{tr('دەوری کەمەر', 'دۆرا ناڤتەنگێ')} ({displayLen(waistCm)})</span>
                <input type="number" value={waistCm} onChange={(e) => setWaistCm(Number(e.target.value) || 60)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/90 border border-white/10 p-3 text-xs">
              <div>
                {tr('خەمڵاندنی چەوریی جەستە:', 'تەخمینا چەوریا لەشی:')} <span className="font-mono-num font-extrabold text-lime-400">{navyBodyFat}٪</span>
              </div>
              <button
                type="button"
                onClick={onToggleScaleFree}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 ${
                  scaleFreeMode ? 'bg-fuchsia-400 text-slate-950' : 'bg-slate-900 text-slate-300 border border-white/10'
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                {scaleFreeMode ? tr('دۆخی بێ تەرازوو چالاکە', 'شێوازێ بێ تەرازوو چالاکە') : tr('شاردنەوەی تەرازوو', 'ڤەشارتنا تەرازووی')}
              </button>
            </div>
          </div>
        )}

        {/* VIP PRO: Body Measurements Trend, Streak Shield, CSV/PDF Export, Split-View Slider */}
        {showBlock('progress', 'vip_pro') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4 border-amber-400/35">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-400" aria-hidden="true" />
                {tr('پێوانەکان، قەڵغانی زنجیرە و هەناردەکردنی CSV / PDF', 'پیڤان، قەلغانێ زنجیرێ و هنارتنا CSV / PDF')}
              </h3>
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" aria-hidden="true" /> VIP پڕۆ
              </span>
            </div>
            {!isVipEffective ? (
              <VipProOverlay title="پێوانە گرافیکییەکان، Streak Shield و PDF/CSV" />
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-slate-400">{tr('سنگ', 'سینگ')}</span>
                    <input type="number" value={chestCm} onChange={(e) => setChestCm(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">{tr('قۆڵ', 'مل و باسک')}</span>
                    <input type="number" value={armCm} onChange={(e) => setArmCm(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">{tr('ڕان', 'ڕان')}</span>
                    <input type="number" value={thighCm} onChange={(e) => setThighCm(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-950 border border-white/15 p-2 text-white font-mono-num" />
                  </label>
                </div>

                {/* Split-View Before/After Interactive Comparison */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>{tr('پێش (١٥٠ کگم)', 'بەری (١٥٠ کگم)')}</span>
                    <span>{tr('هێڵی دابەشکردنی پێش و پاش', 'هێلا پارڤەکرنا بەری و پاشی')}</span>
                    <span>{tr('دوای (٦٠ کگم)', 'پشتی (٦٠ کگم)')}</span>
                  </div>
                  <div className="relative h-40 rounded-2xl overflow-hidden border border-white/15 bg-[#070B13]">
                    <img src={APP_MEDIA.userPandaAfter} alt={tr('دوای ڕاهێنان', 'پشتی ڕاهێنانێ')} className="absolute inset-0 w-full h-full object-contain" />
                    <div className="absolute inset-0 overflow-hidden" style={{ width: `${splitPos}%` }}>
                      <img src={APP_MEDIA.userPandaBefore} alt={tr('پێش ڕاهێنان', 'بەری ڕاهێنانێ')} className="w-full h-full object-contain bg-[#0B0F17]" />
                    </div>
                  </div>
                  <input type="range" min={10} max={90} value={splitPos} onChange={(e) => setSplitPos(Number(e.target.value))} className="w-full accent-amber-400" />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setShieldCount((s) => Math.max(0, s - 1))} className="flex-1 py-2 px-3 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 font-bold flex items-center justify-center gap-1.5">
                    <Shield className="w-4 h-4" aria-hidden="true" /> {tr('قەڵغانی زنجیرە', 'قەلغانێ زنجیرێ')} ({shieldCount} {tr('ماوە', 'مایە')})
                  </button>
                  <button type="button" onClick={handleExportCsv} className="py-2 px-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold flex items-center gap-1.5">
                    <Download className="w-4 h-4" aria-hidden="true" /> CSV
                  </button>
                  <button type="button" onClick={() => (onPrintReport ? onPrintReport() : window.print())} className="py-2 px-3 rounded-xl bg-cyan-400 text-slate-950 font-extrabold flex items-center gap-1.5">
                    <Printer className="w-4 h-4" aria-hidden="true" /> {tr('چاپکردنی ڕاپۆڕت (PDF)', 'چاپکرنا ڕاپۆرتێ (PDF)')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 4: UX, OFFLINE & ACCOUNT */}
      <div className="grid lg:grid-cols-2 gap-6">
        {showBlock('ux', 'free') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-lime-400" aria-hidden="true" />
                {tr('دۆخی ڕووناک/تاریک، یەکەکان و ئاگادارکردنەوەی ناوخۆیی', 'شێوازێ ڕۆهن/تاری، یەکە و ئاگەهدارکرنا ناڤخۆیی')}
              </h3>
              <span className="text-[11px] font-bold text-emerald-300">{tr('بەبێ بەرامبەر', 'بێ بەرامبەر')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onToggleAppearance(appearance === 'dark' ? 'light' : 'dark')}
                className="py-2.5 px-3 rounded-xl bg-slate-950 border border-white/15 font-bold text-white flex items-center justify-center gap-2"
              >
                {appearance === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-cyan-400" />}
                {appearance === 'dark' ? tr('گۆڕین بۆ دۆخی ڕووناک', 'گوهۆڕین بۆ شێوازێ ڕۆهن') : tr('گۆڕین بۆ دۆخی تاریک', 'گوهۆڕین بۆ شێوازێ تاری')}
              </button>
              <button
                type="button"
                onClick={() => setUnitMetric((u) => (u === 'metric' ? 'imperial' : 'metric'))}
                className="py-2.5 px-3 rounded-xl bg-slate-950 border border-white/15 font-bold text-cyan-300 flex items-center justify-center gap-2"
              >
                <Scale className="w-4 h-4" aria-hidden="true" />
                {unitMetric === 'metric' ? tr('کگم / سم / مل', 'کگم / سم / مل') : tr('پاوەند / ئینج / ئۆنس', 'پاوەند / ئینج / ئۆنس')}
              </button>
            </div>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => setRemindWater((v) => !v)} className={`flex-1 py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 ${remindWater ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200' : 'bg-slate-950 border-white/10 text-slate-400'}`}>
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" /> {tr('بیروهێنەرەوەی ئاو', 'بیرئینانەڤا ئاڤێ')}
              </button>
              <button type="button" onClick={() => setRemindGym((v) => !v)} className={`flex-1 py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 ${remindGym ? 'bg-lime-400/20 border-lime-400 text-lime-200' : 'bg-slate-950 border-white/10 text-slate-400'}`}>
                <Bell className="w-3.5 h-3.5" aria-hidden="true" /> {tr('بیروهێنەرەوەی جیم', 'بیرئینانەڤا جیمێ')}
              </button>
            </div>
          </div>
        )}

        {showBlock('ux', 'vip_pro') && (
          <div className="luxury-card rounded-3xl p-6 space-y-4 border-amber-400/35">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" aria-hidden="true" />
                {tr('ئۆفلاین و هاوکاتکردن + پلانی خێزانی + کۆنترۆڵی هەژمار', 'ئۆفلاین و هەڤدەمی + پلانێ خێزانی + کۆنترۆڵا هەژمارێ')}
              </h3>
              <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" aria-hidden="true" /> VIP پڕۆ
              </span>
            </div>
            {!isVipEffective ? (
              <VipProOverlay title="ئۆفلاین، پلانی خێزانی و کۆنترۆڵی هەژمار" />
            ) : (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-slate-950/85 border border-white/10 p-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 font-bold text-white">
                    {isOnline ? <Wifi className="w-4 h-4 text-lime-400" /> : <WifiOff className="w-4 h-4 text-orange-400" />}
                    {isOnline
                      ? tr('پەیوەستیت بە هەورەوە (ئۆفلاین پاشەکەوت دەبێت)', 'پەیوەندیدار ب عەوری ڤە (ئۆفلاین د هێتە هەلگرتن)')
                      : `${tr('دۆخی ئۆفلاین', 'شێوازێ ئۆفلاین')} (${offlineQueueCount} ${tr('چاوەڕێی Sync', 'ل هێڤیا Sync')})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeDialect(dialect === 'sorani' ? 'badini' : 'sorani')}
                    className="text-cyan-300 font-bold"
                  >
                    {dialect === 'sorani' ? 'سۆرانی' : 'بادینی'}
                  </button>
                </div>

                <div className="flex gap-2">
                  <input type="text" value={newFamName} onChange={(e) => setNewFamName(e.target.value)} placeholder={tr('ناوی ئەندامی خێزان...', 'ناڤێ ئەندامێ خێزانێ...')} className="flex-1 rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFamName.trim()) return;
                      setFamilyProfiles((p) => [...p, newFamName.trim()]);
                      setNewFamName('');
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold"
                  >
                    {tr('زیادکردن', 'زێدەکرن')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {familyProfiles.map((fp) => (
                    <span key={fp} className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-slate-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-lime-400" aria-hidden="true" /> {tr(fp)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Summary Note */}
      <div className="luxury-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-200">
          <History className="w-4 h-4 text-cyan-300" aria-hidden="true" />
          <span>{tr('هەموو ١٨ ئامرازە سەرەکییەکە بێبەرامبەرن و ١٢ ئامرازە پێشکەوتووەکەی VIP پڕۆ لە بەشی VIP دەکرێنەوە.', 'هەمی ١٨ ئامرازێن سەرەکی بێ بەرامبەرن و ١٢ ئامرازێن پێشکەفتی یێن VIP پڕۆ د پشکا VIP دا د هێنە ڤەکرن.')}</span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('vip')}
          className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold flex items-center gap-1"
        >
          <Award className="w-3.5 h-3.5" aria-hidden="true" />
          {tr('ستۆدیۆی VIP', 'ستۆدیۆیا VIP')}
        </button>
      </div>
    </div>
  );
};

function displayVolNumber(kg: number, mode: 'metric' | 'imperial', tr: (s: string, b?: string) => string): string {
  return mode === 'metric' ? `${kg} ${tr('کگم', 'کگم')}` : `${Math.round(kg * 2.20462)} ${tr('پاوەند', 'پاوەند')}`;
}
