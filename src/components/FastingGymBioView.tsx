import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Droplets,
  Dumbbell,
  FileText,
  Flame,
  HeartPulse,
  Moon,
  Timer,
} from 'lucide-react';
import { DailyLog, Dialect, UserProfile } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { AnimatedImage } from './AnimatedImage';
import { APP_MEDIA } from '../assets/media';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface FastingGymBioViewProps {
  dialect: Dialect;
  profile: UserProfile | null;
  todayLog: DailyLog;
  onUpdateLog: (patch: Partial<DailyLog>) => Promise<void>;
  onPrintReport?: () => void;
}

const MUSCLE_CATALOG = [
  { id: 'chest', label: 'سنگ', keywords: ['سنگ', 'bench', 'chest', 'شناو', 'pushup', 'fly'] },
  { id: 'back', label: 'پشت', keywords: ['پشت', 'back', 'row', 'pullup', 'pulldown', 'deadlift'] },
  { id: 'legs', label: 'قاچ و سمت', keywords: ['قاچ', 'سمت', 'ڕان', 'squat', 'leg', 'سكوات', 'lunge'] },
  { id: 'shoulders', label: 'شان', keywords: ['شان', 'shoulder', 'press', 'lateral'] },
  { id: 'arms', label: 'باسک و سێسەر', keywords: ['باسک', 'سێسەر', 'قۆڵ', 'curl', 'tricep', 'bicep'] },
  { id: 'core', label: 'ورگ و ناوەڕاست', keywords: ['ورگ', 'سک', 'ناوەڕاست', 'plank', 'crunch', 'abs'] },
];

export const FastingGymBioView: React.FC<FastingGymBioViewProps> = ({
  profile,
  todayLog,
  onUpdateLog,
  onPrintReport,
}) => {
  const { tr } = useTr();
  // Smart Fasting Timer (starts at 0 until user starts/logs fasting)
  const [fastingGoalHours, setFastingGoalHours] = useState(16);
  const [fastingActive, setFastingActive] = useState(false);
  const [elapsedMinutes, setElapsedMinutes] = useState(Math.round((todayLog.fastingHours || 0) * 60));

  useEffect(() => {
    if (!fastingActive) return;
    const id = window.setInterval(() => {
      setElapsedMinutes((m) => m + 1);
    }, 60000);
    return () => window.clearInterval(id);
  }, [fastingActive]);

  const elapsedHours = elapsedMinutes / 60;
  const fastingProgress = Math.min(1, elapsedHours / fastingGoalHours);
  const fastingStage =
    elapsedHours < 4
      ? tr('قۆناغی هەرسکردن', 'قۆناغا هەرسکرنێ')
      : elapsedHours < 12
      ? tr('دابەزینی شەکری خوێن و ئینسۆلین', 'داکەتنا شەکرێ خوینێ و ئینسۆلینێ')
      : elapsedHours < 16
      ? tr('سووتاندنی چەوری و دەستپێکی کیتۆسز', 'سووتنا چەوری و دەستپێکا کیتۆسیسێ')
      : tr('ئۆتۆفاجی و نوێبوونەوەی خانەکان', 'ئۆتۆفاجی و نووبوونا خانەیان');

  // GKI Calculator (only uses real logged numbers or 0)
  const [glucose, setGlucose] = useState(todayLog.glucoseMgDl || 0);
  const [ketones, setKetones] = useState(todayLog.ketonesMmol || 0);
  const gki = useMemo(() => {
    if (!ketones || ketones <= 0 || !glucose) return 0;
    return Number((glucose / 18 / ketones).toFixed(2));
  }, [glucose, ketones]);

  // 1RM Calculator
  const [liftWeight, setLiftWeight] = useState(80);
  const [liftReps, setLiftReps] = useState(6);
  const estimated1RM = Math.round(liftWeight * (1 + liftReps / 30));

  // Smart Rest Timer
  const [restSeconds, setRestSeconds] = useState(90);
  const [restRunning, setRestRunning] = useState(false);

  useEffect(() => {
    if (!restRunning) return;
    const id = window.setInterval(() => {
      setRestSeconds((s) => {
        if (s <= 1) {
          setRestRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRunning]);

  // Recovery score 0-100 strictly from real logged sleep/water/mood
  const recoveryScore = useMemo(() => {
    const sleep = todayLog.sleepHours || 0;
    const waterRatio = Math.min(1, (todayLog.waterMl || 0) / (profile?.dailyWaterGoalMl || 2800));
    const mood = todayLog.moodScore || 0;
    if (sleep === 0 && (todayLog.waterMl || 0) === 0 && mood === 0) return 0;
    return Math.min(100, Math.round((sleep / 8) * 45 + waterRatio * 25 + (mood / 10) * 30));
  }, [todayLog, profile]);

  // Zone 2 Heart Rate
  const age = profile?.age || 26;
  const maxHr = 220 - age;
  const zone2Min = Math.round(maxHr * 0.6);
  const zone2Max = Math.round(maxHr * 0.7);

  const muscleGroups = useMemo(() => {
    let savedSets: Array<{ exercise?: string }> = [];
    try {
      const uid = profile?.uid || todayLog.userId || '';
      const raw = uid ? localStorage.getItem(`zindoofit_sets_${uid}`) : '';
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) savedSets = parsed;
      }
    } catch {
      savedSets = [];
    }
    return MUSCLE_CATALOG.map((m) => {
      const count = savedSets.filter((s) => {
        const name = (s.exercise || '').toLowerCase();
        return m.keywords.some((kw) => name.includes(kw));
      }).length;
      const status =
        count >= 8
          ? 'تەواو مەشقی پێکراوە'
          : count > 0
          ? `${count} سێتی تۆمارکراو`
          : 'هێشتا تۆمار نەکراوە';
      return { id: m.id, label: m.label, sets: count, status };
    });
  }, [profile?.uid, todayLog.userId]);

  const [selectedMuscleId, setSelectedMuscleId] = useState<string>(MUSCLE_CATALOG[0].id);
  const selectedMuscle = muscleGroups.find((m) => m.id === selectedMuscleId) || muscleGroups[0];

  const waterGoal = profile?.dailyWaterGoalMl || 2800;
  const waterPct = Math.min(100, Math.round(((todayLog.waterMl || 0) / waterGoal) * 100));

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <KurdFitLogoBadge size="xs" className="mt-0.5" />
              <div>
                <h2 className="text-2xl font-bold text-white">{tr('ڕۆژووی زیرەک، جیم و بایۆهاکینگ', 'ڕۆژییا زیرەک، جیم و بایۆهاکینگ')}</h2>
                <p className="text-sm text-slate-400 mt-1">
                  {tr('تایمەری ڕۆژووی پچڕپچڕ، پێوەری GKI، نەخشەی گەرمی ماسولکە، ئاو، خەو و ڕیکەڤەری.', 'تایمەرا ڕۆژییا پچڕپچڕ، پیڤەرێ GKI، نەخشەیێ گەرما ماسولکان، ئاڤ، خەو و ڕیکەڤەری.')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => (onPrintReport ? onPrintReport() : window.print())}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-2 whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-lime-400" aria-hidden="true" />
              {tr('چاپکردنی ڕاپۆڕتی فەرمیی پێشکەوتن', 'چاپکرنا ڕاپۆرتا فەرمی یا پێشکەفتنێ')}
            </button>
          </div>

          {/* Zone 2 & Recovery Summary */}
          <div className="grid sm:grid-cols-3 gap-3 font-mono-num">
            <div className="rounded-xl bg-slate-900/90 border border-white/10 p-4">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-lime-400" aria-hidden="true" />
                {tr('نمرەی ئامادەباشی (Recovery)', 'نمرەیا ئامادەباشیێ (Recovery)')}
              </div>
              <div className="text-2xl font-extrabold text-lime-400 mt-1">{recoveryScore} / ١٠٠</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-white/10 p-4">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                {tr('ناوچەی ٢ی لێدانی دڵ', 'دەڤەرا ٢ یا لێدانا دلی')}
              </div>
              <div className="text-2xl font-extrabold text-cyan-300 mt-1">{zone2Min}–{zone2Max}</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-white/10 p-4">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-400" aria-hidden="true" />
                {tr('پێوەرەی GKI', 'پیڤەرێ GKI')}
              </div>
              <div className="text-2xl font-extrabold text-orange-300 mt-1">{gki}</div>
            </div>
          </div>
        </div>

        <AnimatedImage
          src={APP_MEDIA.workoutHiitStudio}
          alt={tr('هۆڵی ڕاهێنان و کاردیۆ', 'هۆڵا ڕاهێنانێ و کاردیۆ')}
          aspectClassName="h-full min-h-[190px] rounded-2xl border border-white/10"
          fallbackTitle={tr('ڕاهێنەری زیرەکی جیم', 'ڕاهێنەرێ زیرەک یێ جیمێ')}
        />
      </div>

      {/* Fasting Timer + Smart Water Glass */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Timer className="w-5 h-5 text-lime-400" aria-hidden="true" />
              {tr('تایمەری ڕۆژووی پچڕپچڕ', 'تایمەرا ڕۆژییا پچڕپچڕ')} ({fastingGoalHours}:8)
            </h3>
            <div className="flex gap-1.5">
              {[16, 18, 20, 24].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setFastingGoalHours(h)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold ${
                    fastingGoalHours === h ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {h}{tr('س', 'د')}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6">
            <svg viewBox="0 0 120 120" className="w-32 h-32 shrink-0">
              <circle cx="60" cy="60" r="52" stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
              <circle
                cx="60"
                cy="60"
                r="52"
                stroke="#A3E635"
                strokeWidth="10"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 52}
                strokeDashoffset={2 * Math.PI * 52 * (1 - fastingProgress)}
                transform="rotate(-90 60 60)"
                className="transition-all duration-500"
              />
              <text x="60" y="58" textAnchor="middle" className="fill-white text-lg font-bold font-mono-num">
                {elapsedHours.toFixed(1)}{tr('س', 'د')}
              </text>
              <text x="60" y="75" textAnchor="middle" className="fill-slate-400 text-[10px]">
                {tr('لە', 'ژ')} {fastingGoalHours} {tr('کاتژمێر', 'دەمژمێر')}
              </text>
            </svg>

            <div className="space-y-2.5 flex-1">
              <div className="text-xs text-lime-300 font-bold">{tr('قۆناغی ئێستا:', 'قۆناغا نها:')}</div>
              <div className="text-sm font-semibold text-white">{fastingStage}</div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFastingActive((v) => !v)}
                  className="px-3.5 py-2 rounded-xl bg-lime-400 text-slate-950 font-bold text-xs"
                >
                  {fastingActive ? tr('وەستاندنی کات', 'ڕاگرتنا دەمی') : tr('دەستپێکردنەوە', 'دەستپێکرن')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setElapsedMinutes((m) => m + 60);
                    onUpdateLog({ fastingHours: Number(((elapsedMinutes + 60) / 60).toFixed(1)) });
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                >
                  {tr('+١ کاتژمێر', '+١ دەمژمێر')}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Animated Water Glass */}
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Droplets className="w-5 h-5 text-cyan-400" aria-hidden="true" />
              {tr('پەرداخی زیرەکی ئاوی ڕۆژانە', 'پەرداخا زیرەک یا ئاڤا ڕۆژانە')}
            </h3>
            <span className="font-mono-num text-sm font-bold text-cyan-300">
              {todayLog.waterMl || 0} / {waterGoal} {tr('مل', 'مل')}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative w-24 h-32 rounded-b-3xl rounded-t-lg border-2 border-cyan-400/50 bg-slate-950 overflow-hidden shrink-0">
              <div
                style={{ height: `${waterPct}%` }}
                className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-cyan-500/80 to-cyan-300/60 transition-all duration-500"
              />
              <div className="relative z-10 h-full flex items-center justify-center font-mono-num font-bold text-white text-sm">
                {waterPct}%
              </div>
            </div>

            <div className="space-y-3 flex-1">
              <p className="text-xs text-slate-300 leading-relaxed">
                {tr(
                  'لە ڕێجیمی کیتۆدا لەش خێراتر ئاو و ئێلێکترۆلایت دەداتەوە؛ هەر پەرداخێک خاڵی XP زیاد دەکات.',
                  'د ڕێجیمێ کیتۆ دا لەش بلەزتر ئاڤ و ئێلیکترۆلایتان ژ دەست ددەت؛ هەر پەرداخەک خالێن XP زێدە دکەت.'
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateLog({ waterMl: (todayLog.waterMl || 0) + 250 })}
                  className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs"
                >
                  {tr('+٢٥٠ مل (١ پەرداخ)', '+٢٥٠ مل (١ پەرداخ)')}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateLog({ waterMl: (todayLog.waterMl || 0) + 500 })}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 text-cyan-300 font-bold text-xs"
                >
                  {tr('+٥٠٠ مل (بتڵێک)', '+٥٠٠ مل (بتلەک)')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gym 1RM + Rest Timer + Muscle Heat Map + GKI */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-lime-400" aria-hidden="true" />
            {tr('ژمێرەری 1RM و تایمەری پشوو', 'هەژمارکەرا 1RM و تایمەرا بێهنڤەدانێ')}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">{tr('کێش (کیلۆ)', 'کێش (کیلۆ)')}</label>
              <input
                type="number"
                value={liftWeight}
                onChange={(e) => setLiftWeight(Number(e.target.value) || 0)}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 font-mono-num text-white text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">{tr('دووبارەکردنەوە', 'دوبارەکرن')}</label>
              <input
                type="number"
                value={liftReps}
                onChange={(e) => setLiftReps(Number(e.target.value) || 1)}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 font-mono-num text-white text-sm"
              />
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/90 p-3 flex items-center justify-between">
            <span className="text-xs text-slate-300">{tr('ئەوپەڕی یەک جار (1RM):', 'بلندترین ئاست بۆ ئێک جار (1RM):')}</span>
            <span className="font-mono-num font-bold text-lime-400 text-lg">{estimated1RM} {tr('کگم', 'کگم')}</span>
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
            <span className="font-mono-num text-xl font-bold text-cyan-300">{restSeconds} {tr('چرکە', 'چرکە')}</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setRestSeconds(90);
                  setRestRunning(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-bold text-xs"
              >
                {tr('٩٠چ پشوو', '٩٠چ بێهنڤەدان')}
              </button>
              <button
                type="button"
                onClick={() => setRestRunning((r) => !r)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs"
              >
                {restRunning ? tr('وەستان', 'ڕاگرتن') : tr('دەستپێک', 'دەستپێکرن')}
              </button>
            </div>
          </div>
        </div>

        {/* Muscle Heat Map */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-white">{tr('نەخشەی گەرمی ماسولکەکان', 'نەخشەیێ گەرما ماسولکان')}</h3>
          <div className="grid grid-cols-2 gap-2">
            {muscleGroups.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMuscleId(m.id)}
                className={`p-2.5 rounded-xl text-right border transition-colors ${
                  selectedMuscle.id === m.id
                    ? 'bg-orange-500/20 border-orange-400/60 text-white'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="text-xs font-bold">{tr(m.label)}</div>
                <div className="text-[11px] font-mono-num text-orange-300">{m.sets} {tr('سێت', 'سێت')}</div>
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-slate-900/90 p-3 text-xs text-slate-200">
            <span className="font-bold text-orange-300">{tr(selectedMuscle.label)}:</span> {tr(selectedMuscle.status)}
          </div>
        </div>

        {/* GKI + Sleep/Bio Checkin */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Moon className="w-5 h-5 text-cyan-300" aria-hidden="true" />
            {tr('شیکەری GKI و خەوی شەوانە', 'شیکەرا GKI و خەوا شەڤێ')}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">{tr('شەکر (mg/dL)', 'شەکر (mg/dL)')}</label>
              <input
                type="number"
                value={glucose}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  setGlucose(v);
                  onUpdateLog({ glucoseMgDl: v });
                }}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 font-mono-num text-white text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">{tr('کیتۆن (mmol/L)', 'کیتۆن (mmol/L)')}</label>
              <input
                type="number"
                step="0.1"
                value={ketones}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  setKetones(v);
                  onUpdateLog({ ketonesMmol: v });
                }}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 font-mono-num text-white text-sm"
              />
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/90 p-3 text-xs text-slate-200">
            {tr('ئاستی GKI:', 'ئاستێ GKI:')} <strong className="font-mono-num text-lime-400">{gki}</strong> —{' '}
            {glucose === 0 || ketones === 0
              ? tr('تۆمار نەکراوە', 'نەهاتیە تۆمارکرن')
              : gki <= 3
              ? tr('کیتۆسزی قووڵ و نایاب', 'کیتۆسیسا کوور و نایاب')
              : gki <= 6
              ? tr('کیتۆسزی مامناوەند', 'کیتۆسیسا ناڤنجی')
              : tr('پێویستت بە کەمکردنەوەی کاربە', 'پێدڤییە کاربێ کێم بکەی')}
          </div>
          <div>
            <label className="text-xs text-slate-400 flex items-center justify-between mb-1">
              <span>{tr('خەوی شەوی ڕابردوو', 'خەوا شەڤا بووری')}</span>
              <span className="font-mono-num text-cyan-300">{todayLog.sleepHours || 0} {tr('کاتژمێر', 'دەمژمێر')}</span>
            </label>
            <input
              type="range"
              min={0}
              max={12}
              step={0.5}
              value={todayLog.sleepHours || 0}
              onChange={(e) => onUpdateLog({ sleepHours: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
