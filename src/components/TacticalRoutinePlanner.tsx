import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Moon,
  Plus,
  ShieldAlert,
  Sparkles,
  Sun,
  Timer,
  TrendingDown,
  Utensils,
} from 'lucide-react';
import { DailyLog } from '../types/zindoofit';
import { TacticalStoreState } from '../types/tactical';
import { getRankForScore, getTodayKey, playTacticalCue } from '../utils/tacticalTelemetry';

interface TacticalRoutinePlannerProps {
  todayLog: DailyLog;
  state: TacticalStoreState;
  onPatchState: (updater: (prev: TacticalStoreState) => TacticalStoreState) => void;
}

type PlannerSubTab = 'blocks_launch' | 'periodization_metrics' | 'sleep_fuel';

export const TacticalRoutinePlanner: React.FC<TacticalRoutinePlannerProps> = ({
  todayLog,
  state,
  onPatchState,
}) => {
  const [subTab, setSubTab] = useState<PlannerSubTab>('blocks_launch');
  const [noticeKu, setNoticeKu] = useState('');

  // #53 Add Time Block
  const [newBlockTime, setNewBlockTime] = useState('٠٦:٣٠ – ٠٧:٠٠');
  const [newBlockTask, setNewBlockTask] = useState('');

  // #55 5-Second Launch Pad
  const [launchCount, setLaunchCount] = useState<number | null>(null);
  const [launchFired, setLaunchFired] = useState(false);

  // #56 Morning Alarm Verification
  const [alarmVerifiedToday, setAlarmVerifiedToday] = useState(false);

  // #59 Fuel Not Pleasure
  const [mealName, setMealName] = useState('');
  const [mealSugarFlag, setMealSugarFlag] = useState<string | null>(null);

  // #65 Pain vs Injury Check
  const [painSharpness, setPainSharpness] = useState<'dull' | 'sharp'>('dull');
  const [painSwelling, setPainSwelling] = useState(false);

  // #66 Weight & Fat Log
  const [weightInput, setWeightInput] = useState(
    todayLog.weightKg > 20 ? todayLog.weightKg : state.weightFatHistory[state.weightFatHistory.length - 1]?.weightKg || 0
  );
  const [fatInput, setFatInput] = useState(
    state.weightFatHistory[state.weightFatHistory.length - 1]?.bodyFatPct || 0
  );

  // #72 Annual Warrior Wrapped Modal
  const [wrappedOpen, setWrappedOpen] = useState(false);

  useEffect(() => {
    if (launchCount === null) return;
    if (launchCount <= 0) {
      playTacticalCue('countdown_launch');
      setLaunchCount(null);
      setLaunchFired(true);
      setNoticeKu('دەستپێکرا! ئێستا بجووڵێ و مەگەڕێوە دواوە!');
      return;
    }
    playTacticalCue('countdown_beep');
    const id = window.setTimeout(() => {
      setLaunchCount((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [launchCount]);

  const todayKey = getTodayKey();
  const totalArchiveKm = state.runArchive.reduce((s, r) => s + r.distanceKm, 0);
  const rankInfo = getRankForScore(Math.round(totalArchiveKm * 45 + state.willpowerScore * 12));

  // #54 Time Leak Equivalents
  const lostKmEquivalent = Number(((state.timeLeakMinutesToday / 60) * 10.5).toFixed(1));
  const lostPushupsEquivalent = Math.round(state.timeLeakMinutesToday * 4);

  // #60 Sweat Hydration Calculation (computed strictly from active recorded session)
  const lastSweatMl = state.activeRoute?.sweatLossMl || 0;
  const recommendedWaterMl = state.activeRoute ? Math.round(2200 + lastSweatMl * 1.25) : 0;
  const recommendedSodiumMg = state.activeRoute ? Math.round(1500 + (state.activeRoute.sodiumLossMg || 0)) : 0;

  // #62 Last 14 days for No-Zero calendar
  const last14Days = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const key = d.toISOString().slice(0, 10);
    return {
      key,
      label: key.slice(5),
      status: state.noZeroDaysMap[key] || 'pending',
    };
  });

  const handleCheckFuel = () => {
    const clean = mealName.trim();
    if (!clean) return;
    const sugarWords = ['شەکر', 'کێک', 'شیرینی', 'کۆلا', 'بسکیت', 'نوقڵ', 'شۆکۆلاتە', 'ئایسکریم', 'پاقلاوە'];
    const hasSugar = sugarWords.some((w) => clean.includes(w));
    setMealSugarFlag(
      hasSugar
        ? `ئاگاداری (#٥٩): «${clean}» شەکری زیادە و چێژی کاتی تێدایە — سووتەمەنیی پاک نییە!`
        : `سووتەمەنیی پاک (#٥٩): «${clean}» پەسەند کرا بۆ وزە و مەشق.`
    );
    setMealName('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap p-1 rounded-xl bg-black/50 border border-white/10 gap-1 w-fit">
        {[
          { id: 'blocks_launch', labelKu: 'کات، بلۆک و دەستپێک (٥٣–٥٧، ٦٢)' },
          { id: 'periodization_metrics', labelKu: 'خولی ٣ مانگە، پێوەر و ڕاپۆرت (٦٣–٧٢)' },
          { id: 'sleep_fuel', labelKu: 'خەو، ئاو، سووتەمەنی و خوێندنەوە (٥٨–٦١، ٦٧، ٧٠)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as PlannerSubTab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              subTab === t.id ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t.labelKu}
          </button>
        ))}
      </div>

      {noticeKu && (
        <div className="rounded-xl bg-lime-400/10 border border-lime-400/35 px-4 py-2.5 text-xs font-bold text-lime-300 flex items-center justify-between">
          <span>{noticeKu}</span>
          <button type="button" onClick={() => setNoticeKu('')} className="text-slate-400 hover:text-white">
            داخستن
          </button>
        </div>
      )}

      {subTab === 'blocks_launch' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #53 15/30 Min Block Scheduler */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">خشتەی بلۆکی ١٥ و ٣٠ خولەکی (#٥٣)</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newBlockTime}
                onChange={(e) => setNewBlockTime(e.target.value)}
                className="w-32 rounded-xl bg-slate-950 border border-white/10 px-2.5 py-1.5 text-white font-mono-num"
              />
              <input
                type="text"
                value={newBlockTask}
                onChange={(e) => setNewBlockTask(e.target.value)}
                placeholder="ئەرکی بلۆک بنووسە..."
                className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newBlockTask.trim()) return;
                  onPatchState((p) => ({
                    ...p,
                    scheduleBlocks: [
                      ...p.scheduleBlocks,
                      { id: `blk_${Date.now()}`, timeRange: newBlockTime, taskKu: newBlockTask.trim(), done: false },
                    ],
                  }));
                  setNewBlockTask('');
                }}
                className="px-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
              >
                زیادکردن
              </button>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {state.scheduleBlocks.length === 0 ? (
                <div className="p-4 rounded-xl bg-black/40 border border-dashed border-white/10 text-center text-slate-400">
                  هێشتا هیچ بلۆکێکی کات تۆمار نەکراوە — یەکەم بلۆک زیاد بکە.
                </div>
              ) : (
                state.scheduleBlocks.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() =>
                      onPatchState((p) => ({
                        ...p,
                        scheduleBlocks: p.scheduleBlocks.map((x) =>
                          x.id === b.id ? { ...x, done: !x.done } : x
                        ),
                      }))
                    }
                    className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-right ${
                      b.done
                        ? 'bg-lime-400/10 border-lime-400/35 text-lime-200'
                        : 'bg-black/40 border-white/10 text-slate-200'
                    }`}
                  >
                    <div>
                      <span className="font-mono-num text-amber-300 ml-2">{b.timeRange}</span>
                      <span className={b.done ? 'line-through opacity-80' : 'font-bold'}>{b.taskKu}</span>
                    </div>
                    <CheckCircle2 className={`w-4 h-4 ${b.done ? 'text-lime-400' : 'text-slate-600'}`} />
                  </button>
                ))
              )}
            </div>
          </div>

          {/* #55 5-Second Launch Pad + #54 Time Leak + #56 Morning Alarm */}
          <div className="lg:col-span-6 space-y-4">
            <div className="tactical-panel rounded-2xl p-4 space-y-3 border border-red-500/25">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">دەستپێکی ٥ چرکەیی (#٥٥)</h3>
                <button
                  type="button"
                  onClick={() => {
                    setLaunchFired(false);
                    setLaunchCount(5);
                  }}
                  className="px-4 py-2 rounded-xl tactical-btn-danger font-extrabold"
                >
                  {launchCount !== null ? `بجووڵێ: ${launchCount}` : 'دەستپێکی ٥..٤..٣'}
                </button>
              </div>
              {launchFired && (
                <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 font-bold">
                  جووڵا! بڕۆ ناو ڕاکردن یان مەشق بێ بیرکردنەوەی زیادە!
                </div>
              )}

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <span>ئەلارمی بەیانی (#٥٦): {alarmVerifiedToday ? 'پشتڕاستکرایەوە ✓' : 'چاوەڕوانی ئامادەبوون'}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAlarmVerifiedToday(true);
                    onPatchState((p) => ({ ...p, willpowerScore: Math.min(100, p.willpowerScore + 2) }));
                    setNoticeKu('ئامادەبوونی بەیانی پشتڕاستکرایەوە و ئەلارم وەستێنرا!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold"
                >
                  پشتڕاستکردنەوەی بەیانی
                </button>
              </div>
            </div>

            <div className="tactical-surface rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">دۆزەرەوەی بەفیڕۆچوونی کات (#٥٤)</h3>
                <span className="font-mono-num font-bold text-red-400">{state.timeLeakMinutesToday} خولەک</span>
              </div>
              <input
                type="range"
                min={0}
                max={180}
                step={5}
                value={state.timeLeakMinutesToday}
                onChange={(e) =>
                  onPatchState((p) => ({ ...p, timeLeakMinutesToday: Number(e.target.value) }))
                }
                className="w-full accent-red-500"
              />
              <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-slate-300">
                ئەم کاتە بەفیڕۆچووە یەکسانە بە <strong className="text-red-400 font-mono-num">{lostKmEquivalent} کم</strong> ڕاکردن یان <strong className="text-amber-300 font-mono-num">{lostPushupsEquivalent} شناو</strong>ی لەدەستچوو!
              </div>
            </div>
          </div>

          {/* #57 Impossible Goal + #62 No-Zero Calendar */}
          <div className="lg:col-span-5 tactical-surface rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-white">دابەشکردنی ئامانجی مەحاڵ (#٥٧)</h3>
            <input
              type="text"
              value={state.impossibleGoalTitleKu}
              onChange={(e) => onPatchState((p) => ({ ...p, impossibleGoalTitleKu: e.target.value }))}
              className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-slate-400 block">کۆی کم</span>
                <input
                  type="number"
                  value={state.impossibleGoalTotalKm}
                  onChange={(e) =>
                    onPatchState((p) => ({ ...p, impossibleGoalTotalKm: Math.max(1, Number(e.target.value) || 1) }))
                  }
                  className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1.5 text-white font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">ژمارەی ڕۆژ</span>
                <input
                  type="number"
                  value={state.impossibleGoalDays}
                  onChange={(e) =>
                    onPatchState((p) => ({ ...p, impossibleGoalDays: Math.max(1, Number(e.target.value) || 1) }))
                  }
                  className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1.5 text-white font-mono-num"
                />
              </label>
            </div>
            <div className="p-2.5 rounded-xl bg-lime-400/10 border border-lime-400/30 text-lime-300 font-bold">
              پشکی ناچاری ڕۆژانە: {(state.impossibleGoalTotalKm / Math.max(1, state.impossibleGoalDays)).toFixed(2)} کم/ڕۆژ
            </div>
          </div>

          <div className="lg:col-span-7 tactical-surface rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">ڕۆژژمێری بێ-سفر (No-Zero Days #٦٢)</h3>
              <span className="text-[11px] text-slate-400">کلیک لە هەر ڕۆژێک بکە بۆ گۆڕینی دۆخ</span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {last14Days.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() =>
                    onPatchState((p) => ({
                      ...p,
                      noZeroDaysMap: {
                        ...p.noZeroDaysMap,
                        [d.key]: d.status === 'done' ? 'missed' : 'done',
                      },
                    }))
                  }
                  className={`p-2 rounded-xl border text-center font-mono-num ${
                    d.status === 'done'
                      ? 'bg-lime-400/15 border-lime-400/45 text-lime-300'
                      : d.status === 'missed'
                      ? 'bg-red-500/15 border-red-400/45 text-red-300'
                      : 'bg-black/40 border-white/10 text-slate-400'
                  }`}
                >
                  <div className="text-[10px]">{d.label}</div>
                  <div className="text-xs font-extrabold mt-0.5">
                    {d.status === 'done' ? '✓' : d.status === 'missed' ? '✕' : '•'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'periodization_metrics' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #63 3-Month Periodization + #64 Mobility + #71 Emergency Minimum */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">بزوێنەری خولی ٣ مانگە (١٢ هەفتە #٦٣)</h3>
              <span className="font-mono-num text-amber-300 font-bold">هەفتەی {state.periodizationWeek}/١٢</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((wk) => (
                <button
                  key={wk}
                  type="button"
                  onClick={() => onPatchState((p) => ({ ...p, periodizationWeek: wk }))}
                  className={`py-2 rounded-lg border font-mono-num font-bold ${
                    state.periodizationWeek === wk
                      ? 'bg-lime-400 text-slate-950 border-lime-300'
                      : wk === 12 || wk === 6
                      ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
                      : 'bg-black/40 border-white/10 text-slate-300'
                  }`}
                >
                  هـ{wk}
                </button>
              ))}
            </div>
            <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-slate-300">
              {state.periodizationWeek <= 4
                ? 'قۆناغی بنچینە (١–٤): بنیاتنانی خۆڕاگری و هەناسە بێ پەلەکردن.'
                : state.periodizationWeek <= 8
                ? 'قۆناغی فشار (٥–٨): هەورازی قورس، کۆڵەپشت و تێپەڕاندنی ٤٠٪.'
                : state.periodizationWeek < 12
                ? 'قۆناغی لوتکە (٩–١١): تاقیکردنەوەی درێژ و ڕاکردنی ٢١+ کم.'
                : 'هەفتەی چاکبوونەوە (١٢): کەمکردنەوەی ٤٠٪ی بارستایی بۆ پاراستن لە پێکان.'}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  onPatchState((p) => ({ ...p, mobilityCompletedToday: !p.mobilityCompletedToday }))
                }
                className={`flex-1 py-2 px-3 rounded-xl border font-bold ${
                  state.mobilityCompletedToday
                    ? 'bg-lime-400/15 border-lime-400/45 text-lime-300'
                    : 'bg-slate-900 border-white/10 text-slate-200'
                }`}
              >
                مۆبیلیتی و کشانی ناچاری (#٦٤) {state.mobilityCompletedToday ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={() =>
                  onPatchState((p) => ({ ...p, emergencyMinimumActive: !p.emergencyMinimumActive }))
                }
                className={`flex-1 py-2 px-3 rounded-xl border font-bold ${
                  state.emergencyMinimumActive
                    ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                    : 'bg-slate-900 border-white/10 text-slate-200'
                }`}
              >
                کەمترین ئاستی فریاگوزاری (#٧١)
              </button>
            </div>
          </div>

          {/* #65 Pain vs Injury + #68 Tactical Reward + #69 6-Month Benchmark + #72 Wrapped */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">پشکنینی ئازار دژی پێکان (#٦٥)</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPainSharpness('dull')}
                className={`px-3 py-1.5 rounded-lg border font-bold ${
                  painSharpness === 'dull' ? 'bg-lime-400 text-slate-950' : 'bg-black/40 border-white/10 text-slate-300'
                }`}
              >
                ئازاری گشتی ماسولکە (DOMS)
              </button>
              <button
                type="button"
                onClick={() => setPainSharpness('sharp')}
                className={`px-3 py-1.5 rounded-lg border font-bold ${
                  painSharpness === 'sharp' ? 'bg-red-500 text-white' : 'bg-black/40 border-white/10 text-slate-300'
                }`}
              >
                ئازاری تیژی جومگە یان تاندۆن
              </button>
              <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={painSwelling}
                  onChange={(e) => setPainSwelling(e.target.checked)}
                  className="accent-red-500"
                />
                <span>ئاوسان هەیە</span>
              </label>
            </div>
            <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-slate-200">
              {painSharpness === 'sharp' || painSwelling
                ? 'هۆشداریی پزیشکی: ئەمە نیشانەی پێکانە — مەشقی قورس مەکە، تەنها ساردکردنەوە و چاکبوونەوە ئەنجام بدە.'
                : 'ئەمە ماندووبوونی ئاسایی مەشقە — کشان و ئاو و بەردەوامبوونی هێواش گونجاوە.'}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
                <div className="text-slate-400">پاداشتیی تاکتیکی (#٦٨)</div>
                <div className="font-bold text-amber-300 mt-0.5">{rankInfo.current.titleKu}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
                <div className="text-slate-400">بەراوردی ٦ مانگە (#٦٩)</div>
                <div className="font-bold text-lime-300 font-mono-num mt-0.5">
                  {totalArchiveKm > 0 ? `${totalArchiveKm.toFixed(1)} کم تۆمارکراو` : '٠.٠ کم تۆمارکراو'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold"
            >
              بینینی پوختەی ساڵانەی جەنگاوەر (#٧٢)
            </button>
          </div>

          {/* #66 Weight & Body Fat Trend Chart */}
          <div className="lg:col-span-12 tactical-surface rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">گرافی کێش و ڕێژەی چەوری (#٦٦)</h3>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step={0.1}
                  value={weightInput}
                  onChange={(e) => setWeightInput(Number(e.target.value))}
                  className="w-20 rounded-lg bg-slate-950 border border-white/10 px-2 py-1 text-white font-mono-num"
                />
                <span className="text-slate-400">کگم</span>
                <input
                  type="number"
                  step={0.1}
                  value={fatInput}
                  onChange={(e) => setFatInput(Number(e.target.value))}
                  className="w-20 rounded-lg bg-slate-950 border border-white/10 px-2 py-1 text-white font-mono-num"
                />
                <span className="text-slate-400">% چەوری</span>
                <button
                  type="button"
                  onClick={() => {
                    onPatchState((p) => ({
                      ...p,
                      weightFatHistory: [
                        ...p.weightFatHistory,
                        { dateKey: todayKey, weightKg: weightInput, bodyFatPct: fatInput, noteKu: 'تۆماری نوێ' },
                      ].slice(-12),
                    }));
                    setNoticeKu('کێش و چەوری تۆمار کرا!');
                  }}
                  className="px-3 py-1 rounded-lg bg-lime-400 text-slate-950 font-extrabold"
                >
                  تۆمار
                </button>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {state.weightFatHistory.length === 0 ? (
                <div className="sm:col-span-3 lg:col-span-6 p-4 rounded-xl bg-black/40 border border-dashed border-white/10 text-center text-slate-400">
                  هێشتا هیچ تۆمارێکی کێش و چەوری زیاد نەکراوە.
                </div>
              ) : (
                state.weightFatHistory.map((w, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-black/40 border border-white/5 font-mono-num">
                    <div className="text-[10px] text-slate-400">{w.dateKey}</div>
                    <div className="text-sm font-extrabold text-white mt-0.5">{w.weightKg} کگم</div>
                    <div className="text-xs text-cyan-300">{w.bodyFatPct}% چەوری</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'sleep_fuel' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #58 Sleep + #60 Hydration + #61 Reading + #70 Zero Sugar */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">خەو (#٥٨)، ئاو و ئەلیکترۆلایت (#٦٠)</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-slate-400">خەوی تۆمارکراوی ئەمڕۆ</div>
                <div className="text-lg font-extrabold text-purple-300 font-mono-num mt-0.5">
                  {todayLog.sleepHours > 0 ? `${todayLog.sleepHours} کاتژمێر` : 'تۆمار نەکراوە'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-slate-400">پێویستیی ئاو بەپێی ئارەقە</div>
                <div className="text-lg font-extrabold text-sky-300 font-mono-num mt-0.5">
                  {state.activeRoute ? `${recommendedWaterMl} مل · ${recommendedSodiumMg} ملگم Na` : 'تۆمار نەکراوە'}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">تۆمارکەری خوێندنەوە (#٦١): {state.readingMinutesToday} خولەک · {state.readingTotalPages} لاپەڕە</span>
                <button
                  type="button"
                  onClick={() =>
                    onPatchState((p) => ({
                      ...p,
                      readingMinutesToday: p.readingMinutesToday + 15,
                      readingTotalPages: p.readingTotalPages + 12,
                    }))
                  }
                  className="px-3 py-1 rounded-lg bg-lime-400 text-slate-950 font-extrabold"
                >
                  +١٥ خولەک
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-white">بێ-شەکر و کەم-کافایین (#٧٠): {state.zeroSugarDays} ڕۆژ</span>
                <button
                  type="button"
                  onClick={() =>
                    onPatchState((p) => ({
                      ...p,
                      zeroSugarDays: p.zeroSugarDays + 1,
                      lowCaffeineDays: p.lowCaffeineDays + 1,
                    }))
                  }
                  className="px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold"
                >
                  +١ ڕۆژی پاک
                </button>
              </div>
            </div>
          </div>

          {/* #59 Fuel Not Pleasure + #67 Night-Before Readiness */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">خواردن وەک سووتەمەنی (#٥٩) و ئامادەباشیی شەو (#٦٧)</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder="ناوی ژەم بنووسە (نموونە: گۆشتی برژاو یان کێک)..."
                className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={handleCheckFuel}
                className="px-3.5 rounded-xl bg-cyan-400 text-slate-950 font-extrabold"
              >
                پشکنین
              </button>
            </div>
            {mealSugarFlag && (
              <div className="p-2.5 rounded-xl bg-black/50 border border-amber-400/35 text-amber-200 font-bold">
                {mealSugarFlag}
              </div>
            )}

            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <div className="font-bold text-white">لیستی شەوی پێشوو (#٦٧):</div>
              {[
                'پێڵاوی ڕاکردن و گۆرەوی لە تەنیشت دەرگا دانراون',
                'جلی مەشقی بەیانی ئامادەیە',
                'بتڵی ئاو و ئەلیکترۆلایت پڕکراوە',
                'پلانی کاتژمێری ٥:٠٠ی بەیانی دیاریکراوە',
              ].map((label, idx) => (
                <label key={idx} className="flex items-center justify-between p-2 rounded-lg bg-black/40 cursor-pointer">
                  <span className="text-slate-200">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(state.nightBeforeChecklist[idx])}
                    onChange={(e) =>
                      onPatchState((p) => {
                        const next = [...p.nightBeforeChecklist];
                        next[idx] = e.target.checked;
                        return { ...p, nightBeforeChecklist: next };
                      })
                    }
                    className="accent-lime-400 w-4 h-4"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* #72 Annual Warrior Wrapped Modal */}
      {wrappedOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full tactical-panel rounded-3xl p-6 space-y-4 border border-amber-400/40">
            <div className="text-xs font-bold text-amber-300">پوختەی ساڵانەی جەنگاوەر (#٧٢)</div>
            <h3 className="text-xl font-extrabold text-white">ئامارە ڕاستەقینەکانی تۆ لە کوردفیت</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-slate-400">کۆی کیلۆمەتری تۆمارکراو</div>
                <div className="text-lg font-extrabold font-mono-num text-lime-400">{totalArchiveKm.toFixed(1)} کم</div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-slate-400">زنجیرەی نەپچڕاو</div>
                <div className="text-lg font-extrabold font-mono-num text-amber-300">{state.unbrokenStreakDays} ڕۆژ</div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-slate-400">کۆی بارفیکس</div>
                <div className="text-lg font-extrabold font-mono-num text-cyan-300">{state.pullups1000Total}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-slate-400">نمرەی ئیرادە</div>
                <div className="text-lg font-extrabold font-mono-num text-red-400">{state.willpowerScore}/١٠٠</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setWrappedOpen(false)}
              className="w-full py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs"
            >
              داخستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
