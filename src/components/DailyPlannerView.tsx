import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  Moon,
  Save,
  Sparkles,
  Target,
} from 'lucide-react';
import { DailyLog, UserProfile } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface DailyPlannerViewProps {
  profile: UserProfile | null;
  todayLog: DailyLog;
  onUpdateLog: (patch: Partial<DailyLog>) => Promise<void>;
  onSaveProfilePatch: (patch: Partial<UserProfile>) => Promise<void>;
}

interface PlanBlock {
  id: string;
  timeKu: string;
  titleKu: string;
  detailKu: string;
  xp: number;
}

const DEFAULT_BLOCKS: PlanBlock[] = [
  { id: 'morning_water', timeKu: '٠٧:٠٠ بەیانی', titleKu: 'ئاو + خوێی سروشتی + لیمۆ', detailKu: '٥٠٠ مل ئاو بۆ چالاککردنی زیندەچالاکی و ڕێگری لە کیتۆ فلو', xp: 15 },
  { id: 'morning_walk', timeKu: '٠٨:٣٠ بەیانی', titleKu: '٢٠ خولەک پیادەڕەوی یان هاتوچۆ', detailKu: 'سووتاندنی چەوری لە کاتی ڕۆژووی بەیانیاندا', xp: 20 },
  { id: 'meal_1', timeKu: '١٢:٠٠ نیوەڕۆ', titleKu: 'ژەمی یەکەمی کیتۆ (پڕ چەوری و پڕۆتین)', detailKu: '٣ هێلکە + پەنیر + ئاڤۆکادۆ + سەوزەی گەڵادار', xp: 25 },
  { id: 'pre_workout', timeKu: '٠٤:٣٠ ئێوارە', titleKu: 'قاوەی بێ شەکر + ئاو', detailKu: 'ئامادەکردنی وزە پێش یاریی ئاسن', xp: 10 },
  { id: 'gym_session', timeKu: '٠٥:١٥ ئێوارە', titleKu: 'ڕاهێنانی جیم (٤٥ - ٦٠ خولەک)', detailKu: 'بەرزکردنەوەی قورسایی + ١٥ خولەک کاردیۆ', xp: 35 },
  { id: 'meal_2', timeKu: '٠٧:٤٥ ئێوارە', titleKu: 'ژەمی ئێوارە (گۆشت یان ماسی + سەوزە)', detailKu: 'پاراستنی کاربی سافی لە خوار ٢٥ گرام', xp: 25 },
  { id: 'night_recovery', timeKu: '١٠:٣٠ شەو', titleKu: 'مەگنیسیۆم + داخستنی شاشە و خەو', detailKu: '٧.٥ بۆ ٨ کاتژمێر خەوی قووڵ بۆ دروستبوونی ماسولکە', xp: 20 },
];

export const DailyPlannerView: React.FC<DailyPlannerViewProps> = ({
  profile,
  todayLog,
  onUpdateLog,
  onSaveProfilePatch,
}) => {
  const { tr } = useTr();
  const [weightKg, setWeightKg] = useState<number>(profile?.weightKg || 78);
  const [targetWeightKg, setTargetWeightKg] = useState<number>(profile?.targetWeightKg || 70);
  const [heightCm, setHeightCm] = useState<number>(profile?.heightCm || 175);
  const [age, setAge] = useState<number>(profile?.age || 26);
  const [gender, setGender] = useState<'male' | 'female'>(profile?.gender || 'male');
  const [activityLevel, setActivityLevel] = useState<string>(profile?.activityLevel || 'moderate');
  const [goal, setGoal] = useState<'keto_cut' | 'muscle_gain' | 'maintain' | 'fasting'>(
    profile?.goal || 'keto_cut'
  );
  const [savingGoal, setSavingGoal] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [logWeight, setLogWeight] = useState<number>(todayLog.weightKg || profile?.weightKg || 0);
  const [sleepHours, setSleepHours] = useState<number>(todayLog.sleepHours || 0);
  const [moodScore, setMoodScore] = useState<number>(todayLog.moodScore || 0);
  const [ketonesMmol, setKetonesMmol] = useState<number>(todayLog.ketonesMmol || 0);
  const [notes, setNotes] = useState<string>(todayLog.notes || '');
  const [savingJournal, setSavingJournal] = useState(false);

  const storageKey = `zindoofit_plan_${todayLog.dateKey}`;
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(checkedIds));
    } catch {
      // ignore storage errors
    }
  }, [checkedIds, storageKey]);

  const calibration = useMemo(() => {
    const safeWeight = Math.min(400, Math.max(25, Number(weightKg) || 75));
    const safeHeight = Math.min(260, Math.max(100, Number(heightCm) || 175));
    const safeAge = Math.min(120, Math.max(12, Math.round(Number(age) || 26)));

    const bmr =
      gender === 'male'
        ? 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge + 5
        : 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge - 161;

    const factorMap: Record<string, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      intense: 1.725,
    };
    const tdee = bmr * (factorMap[activityLevel] || 1.55);

    let targetCalories = tdee;
    let carbLimit = 25;
    if (goal === 'keto_cut') {
      targetCalories = tdee - 450;
      carbLimit = 22;
    } else if (goal === 'fasting') {
      targetCalories = tdee - 500;
      carbLimit = 20;
    } else if (goal === 'muscle_gain') {
      targetCalories = tdee + 280;
      carbLimit = 45;
    }

    const dailyCalorieGoal = Math.min(8000, Math.max(1100, Math.round(targetCalories)));
    const dailyWaterGoalMl = Math.min(10000, Math.max(1800, Math.round(safeWeight * 36)));
    const proteinGrams = Math.round(safeWeight * (goal === 'muscle_gain' ? 2.1 : 1.7));
    const fatGrams = Math.max(
      40,
      Math.round((dailyCalorieGoal - proteinGrams * 4 - carbLimit * 4) / 9)
    );

    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      dailyCalorieGoal,
      carbLimit,
      dailyWaterGoalMl,
      proteinGrams,
      fatGrams,
    };
  }, [weightKg, heightCm, age, gender, activityLevel, goal]);

  const completionPct = Math.round((checkedIds.length / DEFAULT_BLOCKS.length) * 100);

  const toggleBlock = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveCalibration = async () => {
    setSavingGoal(true);
    setSavedNotice(null);
    try {
      await onSaveProfilePatch({
        weightKg: Number(weightKg) || 75,
        targetWeightKg: Number(targetWeightKg) || 70,
        heightCm: Number(heightCm) || 175,
        age: Math.min(120, Math.max(10, Math.round(Number(age) || 26))),
        gender,
        activityLevel,
        goal,
        dailyCalorieGoal: calibration.dailyCalorieGoal,
        dailyNetCarbLimit: calibration.carbLimit,
        dailyWaterGoalMl: calibration.dailyWaterGoalMl,
      });
      setSavedNotice(
        tr(
          'ئامانج و ماکرۆ نوێیەکانت بە سەرکەوتوویی پاشەکەوت کران!',
          'ئارمانج و ماکرۆیێن تە یێن نوو ب سەرکەفتی هاتنە هەلگرتن!'
        )
      );
    } finally {
      setSavingGoal(false);
    }
  };

  const handleSaveJournal = async () => {
    setSavingJournal(true);
    try {
      await onUpdateLog({
        weightKg: Math.min(400, Math.max(0, Number(logWeight) || 0)),
        sleepHours: Math.min(24, Math.max(0, Number(sleepHours) || 0)),
        moodScore: Math.min(10, Math.max(0, Math.round(Number(moodScore) || 0))),
        ketonesMmol: Math.min(15, Math.max(0, Number(ketonesMmol) || 0)),
        notes: notes.slice(0, 500),
      });
      setSavedNotice(
        tr(
          'دۆخی جەستە و تێبینیی ئەمڕۆت تۆمارکرا!',
          'ڕەوشا لەشێ تە و تێبینیا ئەڤرۆ هاتنە تۆمارکرن!'
        )
      );
    } finally {
      setSavingJournal(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="luxury-card royal-shimmer rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <KurdFitLogoBadge size="sm" />
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <CalendarClock className="w-4 h-4" aria-hidden="true" />
              {tr('ستۆدیۆی پلاندانەری ڕۆژانە و پێوانەی جەستە', 'ستۆدیۆیا پلاندانانا ڕۆژانە و پیڤانا لەشی')}
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold luxury-gradient-text">
            {tr('خشتەی ڕۆژانەت دابڕێژە و ئامانجەکان ڕێک بخە', 'خشتەیێ ڕۆژانە یێ خۆ دارێژە و ئارمانجان ڕێک بێخە')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            {tr(
              'کێش و باڵا و ئامانجت بنووسە بۆ ئەوەی پێویستیی کالۆری و ماکرۆت ڕاستەوخۆ بۆ هەژمار بکرێت و خشتەی ئەمڕۆت پڕ بکەیتەوە.',
              'کێش و درێژاهی و ئارمانجا خۆ بنڤیسە دا پێدڤییا کالۆری و ماکرۆیێن تە ڕاستەوخۆ بهێنە هەژمارتن و خشتەیێ ئەڤرۆ تژی بکەی.'
            )}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-950/85 border border-lime-400/35 px-5 py-3 text-center">
          <div className="text-[11px] text-slate-400">{tr('ڕێژەی جێبەجێکردنی ئەمڕۆ', 'ڕێژەیا بجهئینانا ئەڤرۆ')}</div>
          <div className="text-2xl font-extrabold font-mono-num text-lime-400">{completionPct}٪</div>
        </div>
      </div>

      {savedNotice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-xs sm:text-sm text-emerald-200 font-bold flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Body & Macro Calibration */}
        <section className="lg:col-span-6 luxury-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-lime-400" aria-hidden="true" />
              {tr('ڕێکخستنی کێش و حیسابکەری BMR / کیتۆ', 'ڕێکخستنا کێشی و هەژمارکەرا BMR / کیتۆ')}
            </h3>
            <span className="text-xs font-mono-num text-cyan-300">BMR: {calibration.bmr}</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold">{tr('کێشی ئێستا (کیلۆ)', 'کێشێ نها (کیلۆ)')}</span>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-white font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold">{tr('کێشی ئامانج (کیلۆ)', 'کێشێ ئارمانج (کیلۆ)')}</span>
              <input
                type="number"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-white font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold">{tr('باڵا (سم)', 'درێژاهی (سم)')}</span>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-white font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold">{tr('تەمەن (ساڵ)', 'ژیی (ساڵ)')}</span>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-white font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold">{tr('ڕەگەز', 'ڕەگەز')}</span>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-white"
              >
                <option value="male">{tr('پیاو', 'زەلام')}</option>
                <option value="female">{tr('ئافرەت', 'ئافرەت')}</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold">{tr('ئاستی جووڵە', 'ئاستێ لڤینێ')}</span>
              <select
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-white"
              >
                <option value="sedentary">{tr('کەم جووڵە (ئۆفیس)', 'لڤینا کێم (ئۆفیس)')}</option>
                <option value="light">{tr('سووک (١-٢ ڕۆژ جیم)', 'سڤک (١-٢ ڕۆژ جیم)')}</option>
                <option value="moderate">{tr('مامناوەند (٣-٥ ڕۆژ جیم)', 'ناڤنجی (٣-٥ ڕۆژ جیم)')}</option>
                <option value="intense">{tr('بەهێز (٦-٧ ڕۆژ جیم)', 'بهێز (٦-٧ ڕۆژ جیم)')}</option>
              </select>
            </label>
          </div>

          <div className="space-y-1.5 text-xs">
            <span className="text-slate-300 font-semibold">{tr('ئامانجی سەرەکی:', 'ئارمانجا سەرەکی:')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'keto_cut', label: tr('سووتاندن و کیتۆ', 'سووتن و کیتۆ') },
                { id: 'fasting', label: tr('ڕۆژوو و کیتۆ', 'ڕۆژوو و کیتۆ') },
                { id: 'muscle_gain', label: tr('زیادکردنی ماسولکە', 'زێدەکرنا ماسولکان') },
                { id: 'maintain', label: tr('پاراستنی کێش', 'پاراستنا کێشی') },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoal(g.id as typeof goal)}
                  className={`py-2 px-2 rounded-xl font-bold border transition-colors ${
                    goal === g.id
                      ? 'bg-lime-400 text-slate-950 border-lime-300'
                      : 'bg-slate-950 text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Calculated Daily Targets Preview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num text-center">
            <div className="rounded-xl bg-slate-950/90 border border-lime-400/30 p-3">
              <div className="text-[10px] text-slate-400">{tr('کالۆری ڕۆژانە', 'کالۆریا ڕۆژانە')}</div>
              <div className="text-base font-extrabold text-lime-400">{calibration.dailyCalorieGoal}</div>
            </div>
            <div className="rounded-xl bg-slate-950/90 border border-cyan-400/30 p-3">
              <div className="text-[10px] text-slate-400">{tr('پڕۆتین', 'پڕۆتین')}</div>
              <div className="text-base font-extrabold text-cyan-300">{calibration.proteinGrams}{tr('گ')}</div>
            </div>
            <div className="rounded-xl bg-slate-950/90 border border-amber-400/30 p-3">
              <div className="text-[10px] text-slate-400">{tr('چەوری', 'چەوری')}</div>
              <div className="text-base font-extrabold text-amber-300">{calibration.fatGrams}{tr('گ')}</div>
            </div>
            <div className="rounded-xl bg-slate-950/90 border border-orange-400/30 p-3">
              <div className="text-[10px] text-slate-400">{tr('سنووری کارب', 'سنوورێ کاربێ')}</div>
              <div className="text-base font-extrabold text-orange-300">{calibration.carbLimit}{tr('گ')}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveCalibration}
            disabled={savingGoal}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-lime-400 to-cyan-300 text-slate-950 font-extrabold text-sm hover:brightness-105 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {savingGoal
              ? tr('خەریکی پاشەکەوتکردنە...', 'د هێتە هەلگرتن...')
              : tr('پاشەکەوتکردن لە پڕۆفایل و نوێکردنەوەی ئامانجەکان', 'هەلگرتن د پڕۆفایلیدا و نووکرنا ئارمانجان')}
          </button>
        </section>

        {/* Right: Hour-by-Hour Interactive Checklist & Daily Journal */}
        <section className="lg:col-span-6 space-y-6">
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-400" aria-hidden="true" />
                {tr('خشتەی جێبەجێکردنی ئەمڕۆ', 'خشتەیێ بجهئینانا ئەڤرۆ')}
              </h3>
              <span className="text-xs font-mono-num text-lime-300">
                {checkedIds.length} / {DEFAULT_BLOCKS.length} {tr('تەواوکراو', 'تەمامبوویی')}
              </span>
            </div>

            <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-lime-400 via-cyan-400 to-amber-300 transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>

            <div className="space-y-2.5">
              {DEFAULT_BLOCKS.map((block) => {
                const done = checkedIds.includes(block.id);
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => toggleBlock(block.id)}
                    className={`w-full text-right rounded-2xl p-3.5 border transition-all flex items-start justify-between gap-3 ${
                      done
                        ? 'bg-emerald-500/15 border-lime-400/50'
                        : 'bg-slate-950/80 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono-num font-bold text-amber-300">{tr(block.timeKu)}</span>
                          <span className={`font-bold ${done ? 'line-through text-slate-300' : 'text-white'}`}>
                            {tr(block.titleKu)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{tr(block.detailKu)}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-num font-bold text-cyan-300 shrink-0">
                      +{block.xp} XP
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bio-Metrics & Daily Recovery Check-In */}
          <div className="luxury-card rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Moon className="w-5 h-5 text-cyan-300" aria-hidden="true" />
              {tr('تۆمارکردنی دۆخی جەستە و خەو و کیتۆنی ئەمڕۆ', 'تۆمارکرنا ڕەوشا لەشی و خەو و کیتۆنا ئەڤرۆ')}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-300">{tr('کێشی ئەمڕۆ', 'کێشێ ئەڤرۆ')}</span>
                <input
                  type="number"
                  step="0.1"
                  value={logWeight}
                  onChange={(e) => setLogWeight(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">{tr('خەو (کاتژمێر)', 'خەو (دەمژمێر)')}</span>
                <input
                  type="number"
                  step="0.5"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">{tr('مەزاج (١ - ١٠)', 'کەیف و مەزاج (١ - ١٠)')}</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={moodScore}
                  onChange={(e) => setMoodScore(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">{tr('کیتۆن (mmol)', 'کیتۆن (mmol)')}</span>
                <input
                  type="number"
                  step="0.1"
                  value={ketonesMmol}
                  onChange={(e) => setKetonesMmol(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white font-mono-num"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-300">{tr('تێبینیی ئەمڕۆت (ڕاهێنان یان هەستت)', 'تێبینیا ئەڤرۆ (ڕاهێنان یان هەستێ تە)')}</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={tr(
                  'بۆ نموونە: ئەمڕۆ وزەم زۆر بەرز بوو لە کاتی سکواتدا...',
                  'بۆ نموونە: ئەڤرۆ وزا من گەلەک بلند بوو د دەمێ سکواتێ دا...'
                )}
                className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white text-xs"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveJournal}
                disabled={savingJournal}
                className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-400 text-slate-950 font-extrabold text-xs hover:bg-cyan-300 transition-colors flex items-center justify-center gap-2"
              >
                <Activity className="w-4 h-4" aria-hidden="true" />
                {savingJournal ? tr('تۆماردەکرێت...', 'د هێتە تۆمارکرن...') : tr('تۆمارکردنی دۆخی ئەمڕۆ', 'تۆمارکرنا ڕەوشا ئەڤرۆ')}
              </button>
              <button
                type="button"
                onClick={() => onUpdateLog({ waterMl: (todayLog.waterMl || 0) + 500 })}
                className="py-2.5 px-4 rounded-xl bg-slate-900 border border-cyan-400/40 text-cyan-200 font-bold text-xs hover:bg-slate-800 flex items-center gap-1.5"
              >
                <Droplets className="w-4 h-4" aria-hidden="true" />
                {tr('+٥٠٠ مل ئاو', '+٥٠٠ مل ئاڤ')}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
