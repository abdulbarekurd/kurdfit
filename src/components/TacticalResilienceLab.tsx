import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  CloudRain,
  Dumbbell,
  Flame,
  Gauge,
  HeartPulse,
  Lock,
  Play,
  Plus,
  ShieldAlert,
  Snowflake,
  Square,
  Sunrise,
  Timer,
  VolumeX,
  Wind,
} from 'lucide-react';
import { TacticalStoreState } from '../types/tactical';
import { formatDurationKu, getTodayKey, playTacticalCue } from '../utils/tacticalTelemetry';

interface TacticalResilienceLabProps {
  state: TacticalStoreState;
  onPatchState: (updater: (prev: TacticalStoreState) => TacticalStoreState) => void;
  onOpenCameraWorkout: (exerciseId?: string) => void;
  onLogSimpleWorkout: (titleKu: string, reps: number, durationMin: number, distanceKm?: number) => Promise<void>;
}

type ResilienceSubTab = 'running' | 'strength_cam' | 'extreme';

const BUDS_DAYS_KU = [
  { day: 1, titleKu: 'ڕۆژی ١: بڕینی ١٦ کم + ٢٠٠ شناو + سەرمای بەرەبەیان', focusKu: 'بنچینەی خۆڕاگری' },
  { day: 2, titleKu: 'ڕۆژی ٢: ٢٤ کم ڕاکردنی پچڕپچڕ + ١٥٠ بارفیکس', focusKu: 'تیپ و هاوکاری' },
  { day: 3, titleKu: 'ڕۆژی ٣: هەورازی قورس بە کۆڵەپشتی ١٠ کگم + ٣٠٠ سکوات', focusKu: 'خاڵی ٤٠٪' },
  { day: 4, titleKu: 'ڕۆژی ٤: ڕاکردنی شەوانە + پشووی کەم + مەشقی پلانک', focusKu: 'ڕێکوپێکیی دەروون' },
  { day: 5, titleKu: 'ڕۆژی ٥: تاقیکردنەوەی کۆتایی ١٠ کم + ١٠٠ بەرپیز + ئاوی سارد', focusKu: 'سەرکەوتنی تەواو' },
];

export const TacticalResilienceLab: React.FC<TacticalResilienceLabProps> = ({
  state,
  onPatchState,
  onOpenCameraWorkout,
  onLogSimpleWorkout,
}) => {
  const [subTab, setSubTab] = useState<ResilienceSubTab>('running');
  const [noticeKu, setNoticeKu] = useState('');

  // #10 40% Rule Interactive Gauge
  const [fatigueLevel, setFatigueLevel] = useState(40);

  // #20 Squat Depth Interactive Tester
  const [simKneeAngle, setSimKneeAngle] = useState(88);
  const [squatPassedCount, setSquatPassedCount] = useState(0);
  const [squatRejectedCount, setSquatRejectedCount] = useState(0);

  // #21 Failure Set Form
  const [failExercise, setFailExercise] = useState('بارفیکس (Pull-ups)');
  const [failReps, setFailReps] = useState(12);
  const [failWeight, setFailWeight] = useState(0);
  const [failNotes, setFailNotes] = useState('');

  // #22 Micro-Rest Timer
  const [microRestLeft, setMicroRestLeft] = useState(state.microRestSec || 45);
  const [microRestActive, setMicroRestActive] = useState(false);

  // #25 Breath Hold Timer
  const [breathHoldSec, setBreathHoldSec] = useState(0);
  const [breathHoldRunning, setBreathHoldRunning] = useState(false);

  // #27 Cold Exposure Timer
  const [coldSec, setColdSec] = useState(0);
  const [coldRunning, setColdRunning] = useState(false);
  const [coldHrAfter, setColdHrAfter] = useState(0);

  // #9 4x4x48 Next Leg Countdown (runs only when user starts a leg or timer)
  const [nextLegSec, setNextLegSec] = useState(4 * 3600);
  const [legTimerActive, setLegTimerActive] = useState(false);

  useEffect(() => {
    if (!legTimerActive) return;
    const id = window.setInterval(() => {
      setNextLegSec((s) => (s > 0 ? s - 1 : 4 * 3600));
    }, 1000);
    return () => window.clearInterval(id);
  }, [legTimerActive]);

  useEffect(() => {
    if (!microRestActive) return;
    const id = window.setInterval(() => {
      setMicroRestLeft((s) => {
        if (s <= 1) {
          playTacticalCue('countdown_launch');
          setMicroRestActive(false);
          setNoticeKu('کاتی پشووی کورت تەواو بوو — دەست بە سێتی داهاتوو بکە!');
          return state.microRestSec;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [microRestActive, state.microRestSec]);

  useEffect(() => {
    if (!breathHoldRunning) return;
    const id = window.setInterval(() => setBreathHoldSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [breathHoldRunning]);

  useEffect(() => {
    if (!coldRunning) return;
    const id = window.setInterval(() => setColdSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [coldRunning]);

  const completedLegsCount = state.legs4x4x48.filter((l) => l.completed).length;

  const handleComplete4x4x48Leg = (legIndex: number) => {
    onPatchState((prev) => ({
      ...prev,
      legs4x4x48: prev.legs4x4x48.map((l) =>
        l.legIndex === legIndex ? { ...l, completed: !l.completed, completedAtMs: Date.now() } : l
      ),
      willpowerScore: Math.min(100, prev.willpowerScore + 2),
    }));
    setNextLegSec(4 * 3600);
    setLegTimerActive(true);
    setNoticeKu(`قۆناغی #${legIndex} لە تەحەدای 4x4x48 نوێ کرایەوە.`);
  };

  const handleTestSquatDepth = () => {
    if (simKneeAngle <= 95) {
      playTacticalCue('tabata_work');
      setSquatPassedCount((c) => c + 1);
      setNoticeKu(`سکوات پەسەند کرا (${simKneeAngle}°) — قووڵایی تەواو بوو!`);
    } else {
      playTacticalCue('shallow_squat');
      setSquatRejectedCount((c) => c + 1);
      setNoticeKu(`هۆشداری: نیوە-سکوات ڕەتکرایەوە (${simKneeAngle}°)! دەبێت خوار ٩٥° دابەزیت.`);
    }
  };

  const handleAddFailureSet = () => {
    if (failReps <= 0) return;
    onPatchState((prev) => ({
      ...prev,
      failureSets: [
        {
          id: `fail_${Date.now()}`,
          exerciseKu: failExercise,
          repsCompleted: failReps,
          weightKg: failWeight,
          dateKey: getTodayKey(),
          notesKu: failNotes || 'گەیشتن بە دوا خاڵی ماسولکە.',
        },
        ...prev.failureSets,
      ].slice(0, 20),
      willpowerScore: Math.min(100, prev.willpowerScore + 1),
    }));
    setFailNotes('');
    setNoticeKu('سێتی شکست تۆمار کرا!');
  };

  const handleLogColdExposure = async () => {
    if (coldSec <= 0) {
      setNoticeKu('سەرەتا تایمەری ئاوی سارد دەست پێ بکە پێش تۆمارکردن.');
      return;
    }
    const dur = coldSec;
    setColdRunning(false);
    onPatchState((prev) => ({
      ...prev,
      coldExposureHistory: [
        {
          dateKey: getTodayKey(),
          sec: dur,
          hrAfter: coldHrAfter,
          noteKu: `مانەوە لە ئاوی سارددا بۆ ${dur} چرکە.`,
        },
        ...prev.coldExposureHistory,
      ].slice(0, 15),
      willpowerScore: Math.min(100, prev.willpowerScore + 2),
    }));
    setColdSec(0);
    await onLogSimpleWorkout('ئاوی سارد و کۆنترۆڵی هەناسە (#٢٧)', 1, Math.max(1, Math.round(dur / 60)));
    setNoticeKu(`مانەوەی ${dur} چرکە لە ئاوی سارددا تۆمار کرا.`);
  };

  return (
    <div className="space-y-5">
      {/* Focused Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap p-1 rounded-xl bg-black/50 border border-white/10 gap-1">
          {[
            { id: 'running', labelKu: 'تەحەداکانی ڕاکردن (٩–١٧)' },
            { id: 'strength_cam', labelKu: 'هێز و کامێرا (١٨–٢٣)' },
            { id: 'extreme', labelKu: 'بەرگەگرتنی قورس (٢٤–٢٧)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as ResilienceSubTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                subTab === t.id ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.labelKu}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onPatchState((prev) => ({ ...prev, rawMindMode: !prev.rawMindMode }))
          }
          className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
            state.rawMindMode
              ? 'bg-red-500/20 border-red-400/50 text-red-300'
              : 'bg-slate-900 border-white/10 text-slate-300'
          }`}
        >
          <VolumeX className="w-3.5 h-3.5" />
          دۆخی مێشکی خاو (#١٧): {state.rawMindMode ? 'بێ مۆسیقا چالاکە' : 'ناچالاک'}
        </button>
      </div>

      {noticeKu && (
        <div className="rounded-xl bg-lime-400/10 border border-lime-400/35 px-4 py-2.5 text-xs font-bold text-lime-300 flex items-center justify-between">
          <span>{noticeKu}</span>
          <button type="button" onClick={() => setNoticeKu('')} className="text-slate-400 hover:text-white">
            داخستن
          </button>
        </div>
      )}

      {subTab === 'running' && (
        <div className="grid lg:grid-cols-12 gap-4">
          {/* #9 4x4x48 Tracker */}
          <div className="lg:col-span-7 tactical-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white">تەحەدای 4x4x48 (#٩)</h3>
                <p className="text-xs text-slate-400">٤ میل (٦.٤٤ کم) هەر ٤ کاتژمێر جارێک — ١٢ قۆناغ</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-xs font-mono-num px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-400/30 text-red-300 font-bold">
                  قۆناغی داهاتوو: {formatDurationKu(nextLegSec)}
                </div>
                <button
                  type="button"
                  onClick={() => setLegTimerActive((a) => !a)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-slate-200 hover:border-lime-400/40"
                >
                  {legTimerActive ? 'وەستانی تایمەر' : 'دەستپێکی ٤ کاتژمێر'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {state.legs4x4x48.map((leg) => (
                <button
                  key={leg.legIndex}
                  type="button"
                  onClick={() => handleComplete4x4x48Leg(leg.legIndex)}
                  className={`p-2.5 rounded-xl border text-center transition-colors ${
                    leg.completed
                      ? 'bg-lime-400/15 border-lime-400/50 text-lime-300'
                      : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-extrabold font-mono-num">#{leg.legIndex}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">ک+{leg.scheduledHourOffset}</div>
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-300 font-mono-num">
              تەواوکراو: {completedLegsCount}/١٢ قۆناغ ({(completedLegsCount * 6.44).toFixed(1)} کم)
            </div>
          </div>

          {/* #10 40% Rule Live Gauge */}
          <div className="lg:col-span-5 tactical-surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-red-400" /> پێوانەی یاسای ٤٠٪ (#١٠)
              </h3>
              <span className="text-xs font-mono-num text-amber-300 font-bold">{fatigueLevel}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={fatigueLevel}
              onChange={(e) => setFatigueLevel(Number(e.target.value))}
              className="w-full accent-red-500"
            />
            <div className="p-3 rounded-xl bg-black/50 border border-white/10 text-xs space-y-1">
              <div className="font-bold text-white">
                {fatigueLevel <= 40
                  ? 'مێشکت دەڵێت بوەستە — بەڵام تۆ تەنها گەیشتوویتەتە سنووری ٤٠٪!'
                  : fatigueLevel <= 75
                  ? 'ئێستا چوویتە ناو ناوچەی گەشەکردن — ٦٠٪ی شاراوە کار دەکات.'
                  : 'ئاستی جەنگاوەری ڕاستەقینە: هیچ بەربەستێک ناتوانێت ڕاتگرێت!'}
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden mt-2">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-red-500 to-lime-400 transition-all"
                  style={{ width: `${fatigueLevel}%` }}
                />
              </div>
            </div>
          </div>

          {/* #11 Unknown Distance + #12 Stop Penalty + #13 No-Ride Back */}
          <div className="lg:col-span-4 tactical-surface rounded-2xl p-4 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">ڕاکردنی دووریی نەزانراو (#١١)</h3>
            <p className="text-slate-400">
              مەودای کۆتایی (٥–٢٠ کم) تا ناوەڕاستی ڕاکردنەکە دەشاردرێتەوە.
            </p>
            <div className="p-3 rounded-xl bg-black/50 border border-white/10 text-center font-mono-num text-base font-extrabold text-amber-300">
              {state.unknownDistanceRevealed
                ? `${state.unknownDistanceTargetKm} کیلۆمەتر`
                : '؟ ؟ . ؟ کم (شاراوە)'}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const presetTargets = [5, 8, 10, 12, 15, 20];
                  const currIdx = presetTargets.indexOf(state.unknownDistanceTargetKm);
                  const nextKm = presetTargets[(currIdx + 1) % presetTargets.length];
                  onPatchState((prev) => ({
                    ...prev,
                    unknownDistanceTargetKm: nextKm,
                    unknownDistanceRevealed: false,
                  }));
                  setNoticeKu('ئەرکی نوێی نەزانراو دانرا — دەست بە ڕاکردن بکە!');
                }}
                className="flex-1 py-2 rounded-xl bg-slate-900 border border-white/10 text-slate-200 font-bold"
              >
                دیاریکردنی نەزانراو
              </button>
              <button
                type="button"
                onClick={() =>
                  onPatchState((prev) => ({ ...prev, unknownDistanceRevealed: true }))
                }
                className="flex-1 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold"
              >
                ئاشکراکردن
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 tactical-surface rounded-2xl p-4 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">سزای وەستان (#١٢) و گەڕانەوە بە پێ (#١٣)</h3>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/50 border border-red-500/25">
              <span className="text-slate-300">سزای وەستانی کەڵەکەبوو:</span>
              <span className="font-mono-num font-bold text-red-400">+{state.stopPenaltyAddedKm} کم</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onPatchState((prev) => ({
                    ...prev,
                    stopPenaltyAddedKm: prev.stopPenaltyAddedKm + 2,
                  }))
                }
                className="flex-1 py-2 rounded-xl bg-red-500/15 border border-red-400/35 text-red-300 font-bold"
              >
                +٢ کم سزا
              </button>
              <button
                type="button"
                onClick={() =>
                  onPatchState((prev) => ({ ...prev, stopPenaltyAddedKm: 0 }))
                }
                className="flex-1 py-2 rounded-xl bg-lime-400/15 border border-lime-400/35 text-lime-300 font-bold"
              >
                بڕدرا (سفرکردن)
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="space-y-1">
                <span className="text-slate-400 block">چوون (کم)</span>
                <input
                  type="number"
                  step={0.5}
                  value={state.outboundKm}
                  onChange={(e) =>
                    onPatchState((prev) => ({ ...prev, outboundKm: Number(e.target.value) || 0 }))
                  }
                  className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1.5 text-white font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">گەڕانەوە بە پێ (کم)</span>
                <input
                  type="number"
                  step={0.5}
                  value={state.returnFootKm}
                  onChange={(e) =>
                    onPatchState((prev) => ({ ...prev, returnFootKm: Number(e.target.value) || 0 }))
                  }
                  className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1.5 text-white font-mono-num"
                />
              </label>
            </div>
            <div className="text-[11px] font-bold text-cyan-300">
              {state.returnFootKm >= state.outboundKm
                ? 'پابەندبوونی تەواو: بێ ئۆتۆمبێل گەڕایتەوە ✓'
                : `ماوە بۆ گەڕانەوە بە پێ: ${(state.outboundKm - state.returnFootKm).toFixed(1)} کم`}
            </div>
          </div>

          {/* #14 Bad Weather + #15 4:00 AM Club + #16 Weighted Vest */}
          <div className="lg:col-span-4 tactical-surface rounded-2xl p-4 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">بارانی توند، ٤:٠٠ی بەیانی و کۆڵەپشت (#١٤–١٦)</h3>
            <label className="space-y-1 block">
              <span className="text-slate-400">کێشی ئیلەک/کۆڵەپشت (کگم): {state.weightedVestKg} کگم</span>
              <input
                type="range"
                min={0}
                max={35}
                value={state.weightedVestKg}
                onChange={(e) =>
                  onPatchState((prev) => ({ ...prev, weightedVestKg: Number(e.target.value) }))
                }
                className="w-full accent-lime-400"
              />
            </label>
            <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-[11px] text-slate-300">
              زیادەی سووتانی کالۆری بە کۆڵەپشت: <span className="text-lime-400 font-mono-num font-bold">+{Math.round(state.weightedVestKg * 8.5)} کالۆری/کاتژمێر</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onLogSimpleWorkout('مەشق لە کەشوهەوای سەختدا (٢x #١٤)', 1, 35, 5);
                  onPatchState((p) => ({ ...p, willpowerScore: Math.min(100, p.willpowerScore + 4) }));
                  setNoticeKu('پاداشتی ٢x بۆ کەشوهەوای سەخت تۆمار کرا!');
                }}
                className="py-2 px-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 font-bold flex items-center justify-center gap-1"
              >
                <CloudRain className="w-3.5 h-3.5" /> تۆماری ٢x (#١٤)
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onLogSimpleWorkout('یانەی ٤:٠٠ی بەیانی (#١٥)', 1, 40, 6);
                  onPatchState((p) => ({ ...p, willpowerScore: Math.min(100, p.willpowerScore + 4) }));
                  setNoticeKu('مەدالیای یانەی کاتژمێر ٤:٠٠ی بەیانی بەدەستهات!');
                }}
                className="py-2 px-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 font-bold flex items-center justify-center gap-1"
              >
                <Sunrise className="w-3.5 h-3.5" /> ٤:٠٠ بەیانی (#١٥)
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'strength_cam' && (
        <div className="grid lg:grid-cols-12 gap-4">
          {/* #18 Camera Launcher & #19 1,000 Pullups */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">کامێرای بارفیکس و شناو (#١٨) و ١,٠٠٠ بارفیکس (#١٩)</h3>
              <button
                type="button"
                onClick={() => onOpenCameraWorkout('pushups')}
                className="px-3 py-1.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" /> کردنەوەی کامێرا
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-bold">پێشکەوتنی ١,٠٠٠ بارفیکس</span>
                <span className="font-mono-num font-extrabold text-lime-400">
                  {state.pullups1000Total} / ١٠٠٠
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-lime-400 transition-all"
                  style={{ width: `${Math.min(100, (state.pullups1000Total / 1000) * 100)}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {[5, 10, 20, 50].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={async () => {
                      onPatchState((prev) => ({
                        ...prev,
                        pullups1000Total: prev.pullups1000Total + cnt,
                      }));
                      await onLogSimpleWorkout(`بارفیکس +${cnt} (#١٩)`, cnt, 5);
                      setNoticeKu(`+${cnt} بارفیکس زیاد کرا!`);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-lime-400/50 text-xs font-bold text-white font-mono-num"
                  >
                    +{cnt} بارفیکس
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* #20 Squat Depth Sensor & #22 Micro-Rest & #23 After-Work Grind */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">هەستەوەری قووڵایی سکوات (#٢٠)</h3>
              <button
                type="button"
                onClick={() => onOpenCameraWorkout('squats')}
                className="px-2.5 py-1 rounded-lg bg-cyan-400/15 border border-cyan-400/40 text-cyan-300 font-bold"
              >
                کامێرای سکوات
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-slate-300">
                <span>تاقیکردنەوەی گۆشەی ئەژنۆ (خوار ٩٥° پەسەندە):</span>
                <span className="font-mono-num font-bold text-white">{simKneeAngle}°</span>
              </div>
              <input
                type="range"
                min={65}
                max={140}
                value={simKneeAngle}
                onChange={(e) => setSimKneeAngle(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleTestSquatDepth}
                  className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-extrabold"
                >
                  تاقیکردنەوەی قووڵایی (بە دەنگ)
                </button>
                <div className="font-mono-num text-slate-300">
                  تەواو: <span className="text-lime-400">{squatPassedCount}</span> · نیوە-ڕەتکراو: <span className="text-red-400">{squatRejectedCount}</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold text-white">تایمەری پشووی کورت (#٢٢): </span>
                <span className="font-mono-num text-amber-300 font-extrabold">{microRestLeft}چ</span>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextSec = Math.max(15, state.microRestSec - 5);
                    onPatchState((p) => ({ ...p, microRestSec: nextSec }));
                    setMicroRestLeft(nextSec);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-slate-200"
                >
                  -٥چ ئاستی سەربازی
                </button>
                <button
                  type="button"
                  onClick={() => setMicroRestActive((a) => !a)}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold"
                >
                  {microRestActive ? 'وەستان' : 'پشوو دەستپێبکە'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onLogSimpleWorkout('جەنگی دوای کار و خوێندن (#٢٣)', 60, 20);
                    setNoticeKu('جەنگی دوای کار (١٠٠ شناو + ١٠٠ سکوات + ٣ خولەک پلانک) تەواو کرا!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-400/40 text-red-300 font-bold"
                >
                  جەنگی دوای کار (#٢٣)
                </button>
              </div>
            </div>
          </div>

          {/* #21 Failure Set Tracker */}
          <div className="lg:col-span-12 tactical-surface rounded-2xl p-4 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-white">تۆمارکەری سێتی شکست (Failure Sets #٢١)</h3>
            <div className="grid sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={failExercise}
                onChange={(e) => setFailExercise(e.target.value)}
                placeholder="جۆری ڕاهێنان"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <input
                type="number"
                value={failReps}
                onChange={(e) => setFailReps(Number(e.target.value))}
                placeholder="ژمارەی دووبارەبوونەوە"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono-num"
              />
              <input
                type="text"
                value={failNotes}
                onChange={(e) => setFailNotes(e.target.value)}
                placeholder="تێبینی (گەیشتن بە دوا سنوور)"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={handleAddFailureSet}
                className="rounded-xl bg-lime-400 text-slate-950 font-extrabold px-4 py-2"
              >
                تۆمارکردنی سێتی شکست
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-2">
              {state.failureSets.slice(0, 6).map((f) => (
                <div key={f.id} className="rounded-xl bg-black/40 border border-white/5 p-2.5">
                  <div className="font-bold text-white flex justify-between">
                    <span>{f.exerciseKu}</span>
                    <span className="text-lime-400 font-mono-num">{f.repsCompleted}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{f.notesKu}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'extreme' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #24 5-Day BUD/S Hell Week Simulation */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">هەفتەی دۆزەخی ٥ ڕۆژە (#٢٤)</h3>
              <span className="font-mono-num text-amber-300 font-bold">
                {state.budsCompletedDays.length}/٥ ڕۆژ
              </span>
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-2.5 text-[11px] text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                ئاگاداریی تەندروستی: ئەم خشتەیە هاوشێوەکردنی مەشقی سەختە؛ لانیکەم ٦ کاتژمێر خەو و ئاو و ئەلیکترۆلایتی پێویست بپارێزە.
              </span>
            </div>
            <div className="space-y-2">
              {BUDS_DAYS_KU.map((d) => {
                const done = state.budsCompletedDays.includes(d.day);
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() =>
                      onPatchState((prev) => ({
                        ...prev,
                        budsCompletedDays: done
                          ? prev.budsCompletedDays.filter((x) => x !== d.day)
                          : [...prev.budsCompletedDays, d.day],
                      }))
                    }
                    className={`w-full p-2.5 rounded-xl border text-right flex items-center justify-between ${
                      done
                        ? 'bg-lime-400/15 border-lime-400/40 text-lime-200'
                        : 'bg-black/40 border-white/10 text-slate-200'
                    }`}
                  >
                    <div>
                      <div className="font-bold">{d.titleKu}</div>
                      <div className="text-[10px] text-slate-400">{d.focusKu}</div>
                    </div>
                    <CheckCircle2 className={`w-4 h-4 ${done ? 'text-lime-400' : 'text-slate-600'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* #25 VO2 & Breath Hold + #26 Stairway to Hell + #27 Cold Exposure */}
          <div className="lg:col-span-6 space-y-4">
            <div className="tactical-surface rounded-2xl p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-cyan-400" /> ڕاگرتنی هەناسە و VO2 Max (#٢٥)
              </h3>
              <div className="flex items-center justify-between p-3 rounded-xl bg-black/50 border border-white/10">
                <span className="text-2xl font-extrabold font-mono-num text-cyan-300">
                  {formatDurationKu(breathHoldSec)}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBreathHoldRunning((r) => !r)}
                    className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-extrabold"
                  >
                    {breathHoldRunning ? 'وەستان' : 'دەستپێکردن'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBreathHoldRunning(false);
                      setBreathHoldSec(0);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-slate-300"
                  >
                    سفر
                  </button>
                </div>
              </div>
            </div>

            <div className="tactical-surface rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">پلیکانە بۆ دۆزەخ (#٢٦)</h3>
                <span className="font-mono-num font-bold text-amber-300">{state.stairsTotalFloors} قات</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[10, 25, 50, 100].map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => {
                      onPatchState((p) => ({ ...p, stairsTotalFloors: p.stairsTotalFloors + fl }));
                      setNoticeKu(`+${fl} قات پلیکانە تۆمار کرا!`);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-amber-400/50 text-white font-bold font-mono-num"
                  >
                    +{fl} قات
                  </button>
                ))}
              </div>
            </div>

            <div className="tactical-surface rounded-2xl p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <Snowflake className="w-4 h-4 text-sky-400" /> ئاوی سارد و حەوزی سەهۆڵ (#٢٧)
              </h3>
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-black/50 border border-white/10">
                <span className="text-2xl font-extrabold font-mono-num text-sky-300">
                  {formatDurationKu(coldSec)}
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <span>دڵ دوای ساردی:</span>
                  <input
                    type="number"
                    value={coldHrAfter}
                    onChange={(e) => setColdHrAfter(Math.max(0, Number(e.target.value) || 0))}
                    className="w-16 rounded-lg bg-slate-950 border border-white/10 px-2 py-1 text-white font-mono-num"
                  />
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setColdRunning((r) => !r)}
                    className="px-3 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-extrabold"
                  >
                    {coldRunning ? 'وەستان' : 'تایمەر'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogColdExposure}
                    className="px-3 py-1.5 rounded-lg bg-lime-400 text-slate-950 font-extrabold"
                  >
                    تۆمار
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
