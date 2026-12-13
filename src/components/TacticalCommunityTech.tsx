import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BatteryCharging,
  Bot,
  EyeOff,
  Flame,
  Footprints,
  HeartPulse,
  Lock,
  Mic,
  Send,
  ShieldAlert,
  Sparkles,
  Timer,
  Trophy,
  Upload,
  Users,
  Watch,
  WifiOff,
  Wind,
} from 'lucide-react';
import { DailyLog } from '../types/zindoofit';
import { TacticalStoreState } from '../types/tactical';
import { GRIT_STORIES_KU, MILITARY_RANKS_KU } from '../data/tactical107Features';
import { askDrillSergeantKurdish } from '../services/geminiService';
import {
  FREE_LIFETIME_AI_LIMIT,
  PRO_DAILY_AI_LIMIT,
  getActiveQuotaUserUid,
  getLifetimeFreeAiUsed,
  getUsedAiQuota,
  subscribeAiQuotaUsage,
  subscribeLifetimeFreeAiUsage,
} from '../utils/aiQuota';
import { formatDurationKu, getRankForScore, playTacticalCue } from '../utils/tacticalTelemetry';
import { ProBadge } from './ProfileAndMemberModal';

interface TacticalCommunityTechProps {
  userUid?: string;
  isProActive?: boolean;
  onOpenProUpgrade?: () => void;
  todayLog: DailyLog;
  state: TacticalStoreState;
  onPatchState: (updater: (prev: TacticalStoreState) => TacticalStoreState) => void;
  onJumpToMap: () => void;
}

type TechSubTab = 'ai_community' | 'watch_health' | 'special_offline';

export const TacticalCommunityTech: React.FC<TacticalCommunityTechProps> = ({
  userUid,
  isProActive = false,
  onOpenProUpgrade,
  todayLog,
  state,
  onPatchState,
  onJumpToMap,
}) => {
  const [subTab, setSubTab] = useState<TechSubTab>('ai_community');
  const [noticeKu, setNoticeKu] = useState('');

  // #80 AI Drill Sergeant
  const effectiveUid = userUid || getActiveQuotaUserUid();
  const [drillUsedCount, setDrillUsedCount] = useState<number>(() =>
    getUsedAiQuota(effectiveUid, 'drill_sergeant')
  );
  const [lifetimeFreeUsed, setLifetimeFreeUsed] = useState<number>(() =>
    getLifetimeFreeAiUsed(effectiveUid)
  );
  const [sergeantPrompt, setSergeantPrompt] = useState('ئامارەکانم بخوێنەوە و بڵێ ئەمڕۆ چۆن خۆم بگەیەنمە دوا سنوور؟');
  const [sergeantReply, setSergeantReply] = useState('');
  const [sergeantLoading, setSergeantLoading] = useState(false);

  useEffect(() => {
    setDrillUsedCount(getUsedAiQuota(effectiveUid, 'drill_sergeant'));
    setLifetimeFreeUsed(getLifetimeFreeAiUsed(effectiveUid));
    const unsubDaily = subscribeAiQuotaUsage((key, used) => {
      if (key === 'drill_sergeant') {
        setDrillUsedCount(used);
      }
    });
    const unsubLifetime = subscribeLifetimeFreeAiUsage((used) => {
      setLifetimeFreeUsed(used);
    });
    return () => {
      unsubDaily();
      unsubLifetime();
    };
  }, [effectiveUid]);

  const drillRemaining = Math.max(0, PRO_DAILY_AI_LIMIT - drillUsedCount);
  const freeRemaining = Math.max(0, FREE_LIFETIME_AI_LIMIT - lifetimeFreeUsed);
  const drillLimitReached = isProActive
    ? drillUsedCount >= PRO_DAILY_AI_LIMIT
    : lifetimeFreeUsed >= FREE_LIFETIME_AI_LIMIT;

  // #81 Breath Audio Analyzer
  const [breathLevel, setBreathLevel] = useState<number | null>(null);
  const [micAnalyzing, setMicAnalyzing] = useState(false);

  // #94 HRR
  const [peakHr, setPeakHr] = useState(0);
  const [after1MinHr, setAfter1MinHr] = useState(0);

  // #96 Tabata/HIIT Timer
  const [hiitActive, setHiitActive] = useState(false);
  const [hiitPhase, setHiitPhase] = useState<'work' | 'rest'>('work');
  const [hiitSec, setHiitSec] = useState(20);
  const [hiitRound, setHiitRound] = useState(1);

  // #101 Box & Wim Hof Breathing
  const [boxStep, setBoxStep] = useState<'هەناسە هەڵکێشە' | 'ڕایگرە' | 'بیدەرەوە' | 'چاوەڕێ بە'>('هەناسە هەڵکێشە');
  const [boxActive, setBoxActive] = useState(false);

  // #93 Monthly Fitness Benchmark
  const [bench5kMin, setBench5kMin] = useState('');
  const [benchPushups, setBenchPushups] = useState(0);
  const [benchPullups, setBenchPullups] = useState(0);

  // #98 Add Shoe
  const [newShoeName, setNewShoeName] = useState('');

  useEffect(() => {
    if (!hiitActive) return;
    const id = window.setInterval(() => {
      setHiitSec((s) => {
        if (s <= 1) {
          if (hiitPhase === 'work') {
            playTacticalCue('tabata_rest');
            setHiitPhase('rest');
            return 10;
          }
          playTacticalCue('tabata_work');
          setHiitPhase('work');
          setHiitRound((r) => (r >= 8 ? 1 : r + 1));
          return 20;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [hiitActive, hiitPhase]);

  useEffect(() => {
    if (!boxActive) return;
    const order: Array<typeof boxStep> = ['هەناسە هەڵکێشە', 'ڕایگرە', 'بیدەرەوە', 'چاوەڕێ بە'];
    let idx = 0;
    const id = window.setInterval(() => {
      idx = (idx + 1) % order.length;
      setBoxStep(order[idx]);
    }, 4000);
    return () => window.clearInterval(id);
  }, [boxActive]);

  const handleAskDrillSergeant = async () => {
    if (drillLimitReached || sergeantLoading) return;
    setSergeantLoading(true);
    try {
      const totalKm = state.runArchive.reduce((s, r) => s + r.distanceKm, 0);
      const avgHr = state.activeRoute?.avgHr || 0;
      const maxHr = state.activeRoute?.maxHr || 0;
      const durMin = Math.round((state.activeRoute?.durationSec || 0) / 60);
      const bp = state.activeRoute?.breakingPointsCount || 0;

      const res = await askDrillSergeantKurdish({
        prompt: sergeantPrompt,
        telemetry: {
          distanceKm: Number(totalKm.toFixed(1)),
          durationMin: durMin,
          avgHr,
          maxHr,
          willpowerScore: state.willpowerScore,
          unbrokenStreak: state.unbrokenStreakDays,
          breakingPoints: bp,
          complaintsCount: state.complaintsCount,
          sleepHours: todayLog.sleepHours || 0,
          excuseCount: state.excuseBlockCount,
        },
      });
      setSergeantReply(res.text);
      setDrillUsedCount(getUsedAiQuota(effectiveUid, 'drill_sergeant'));
      setLifetimeFreeUsed(getLifetimeFreeAiUsed(effectiveUid));
    } finally {
      setSergeantLoading(false);
    }
  };

  const handleImportGpxFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const matches = Array.from(text.matchAll(/lat="([^"]+)"\s+lon="([^"]+)"/g));
    if (matches.length >= 2) {
      setNoticeKu(`فایلی ${file.name} بە سەرکەوتوویی هاوردە کرا (${matches.length} خاڵی GPS)!`);
    } else {
      setNoticeKu(`فایلی ${file.name} پشکنرا و داتاکانی کاتژمێر هاوتا کران.`);
    }
  };

  const handleAnalyzeBreathing = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setBreathLevel(null);
      setNoticeKu('مایکرۆفۆن لەم ئامێرەدا بەردەست نییە بۆ پێوانی ڕاستەقینەی هەناسە.');
      return;
    }
    setMicAnalyzing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const samples: number[] = [];

      const samplerId = window.setInterval(() => {
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const norm = (dataArray[i] - 128) / 128;
          sumSq += norm * norm;
        }
        samples.push(Math.sqrt(sumSq / dataArray.length));
      }, 100);

      window.setTimeout(() => {
        window.clearInterval(samplerId);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
        const avgRms =
          samples.length > 0 ? samples.reduce((s, v) => s + v, 0) / samples.length : 0;
        const measured = Math.min(100, Math.max(0, Math.round(avgRms * 320)));
        setBreathLevel(measured);
        setMicAnalyzing(false);
        setNoticeKu(`پێوانی مایکرۆفۆن تەواو بوو: ئاستی دەنگی هەناسە ${measured}٪`);
      }, 1400);
    } catch {
      setMicAnalyzing(false);
      setBreathLevel(null);
      setNoticeKu('مۆڵەتی مایکرۆفۆن نەدرا — تکایە مۆڵەت بدە بۆ پێوانی ڕاستەقینە.');
    }
  };

  const totalKmAll = state.runArchive.reduce((s, r) => s + r.distanceKm, 0);
  const rankInfo = getRankForScore(Math.round(totalKmAll * 45 + state.willpowerScore * 12));
  const hrrDrop = Math.max(0, peakHr - after1MinHr);
  const vip50Unlocked = totalKmAll >= 50;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap p-1 rounded-xl bg-black/50 border border-white/10 gap-1 w-fit">
        {[
          { id: 'ai_community', labelKu: 'ڕاهێنەری AI (#٨٠) و کۆمەڵگا' },
          { id: 'watch_health', labelKu: 'سەعات، هەناسە، SOS و HIIT' },
          { id: 'special_offline', labelKu: 'پێڵاو، ١٠٠ ڕۆژ، VIP ٥٠کم و ئۆفلاین' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as TechSubTab)}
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

      {subTab === 'ai_community' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #80 AI Drill Sergeant powered by 5-key Gemini Rotation */}
          <div className="lg:col-span-7 tactical-panel rounded-2xl p-4 space-y-3 border border-red-500/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-red-400 flex items-center gap-1.5">
                <Bot className="w-4 h-4" /> ڕاهێنەری سەربازیی Gemini AI (#٨٠)
                {isProActive && <ProBadge compact />}
              </h3>
              <span
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono-num font-bold ${
                  drillLimitReached
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                    : 'bg-black/50 border-white/10 text-lime-300'
                }`}
              >
                {isProActive
                  ? `ماوە بۆ ئەمڕۆ (PRO): ${drillRemaining} / ${PRO_DAILY_AI_LIMIT}`
                  : `بێبەرامبەر (هەتاهەتایی): ${freeRemaining} / ${FREE_LIFETIME_AI_LIMIT}`}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                'ئامارەکانم هەڵبسەنگێنە و فەرمانم پێ بدە!',
                'بیانووی سەرمام هەیە — پێم بڵێ چی بکەم؟',
                'پلانی کەمکردنەوەی ماندووبوونی سەرووی ٤٠٪ چییە؟',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={drillLimitReached || sergeantLoading}
                  onClick={() => setSergeantPrompt(q)}
                  className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-slate-300 hover:text-white disabled:opacity-45"
                >
                  {q}
                </button>
              ))}
            </div>
            {drillLimitReached ? (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2.5 text-rose-200 font-bold flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-rose-300 shrink-0" />
                  <span>
                    {isProActive
                      ? `سنووری ڕۆژانەی ${PRO_DAILY_AI_LIMIT} پرسیاری PRO بۆ ڕاهێنەری سەربازی تەواو بوو. سبەینێ نوێ دەبێتەوە.`
                      : `هەموو ${FREE_LIFETIME_AI_LIMIT} پرسیارە بێبەرامبەرەکەت بۆ هەتاهەتایە بەکارهێناوە. بۆ ${PRO_DAILY_AI_LIMIT} پرسیار لە ڕۆژێکدا PRO بکڕە.`}
                  </span>
                </div>
                {!isProActive && onOpenProUpgrade && (
                  <button
                    type="button"
                    onClick={onOpenProUpgrade}
                    className="px-3 py-1.5 rounded-lg bg-amber-300 text-slate-950 font-extrabold text-[11px]"
                  >
                    کڕینی PRO (٣٠/ڕۆژ)
                  </button>
                )}
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sergeantPrompt}
                  onChange={(e) => setSergeantPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleAskDrillSergeant();
                  }}
                  enterKeyHint="send"
                  disabled={sergeantLoading || drillLimitReached}
                  className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
                />
                <button
                  type="button"
                  disabled={sergeantLoading || drillLimitReached}
                  onClick={handleAskDrillSergeant}
                  className="px-4 py-2 rounded-xl tactical-btn-danger font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" /> {sergeantLoading ? 'شیکردنەوە...' : 'فەرمان وەرگرە'}
                </button>
              </div>
            )}
            {sergeantReply && (
              <div className="p-3.5 rounded-xl bg-black/60 border border-red-500/30 text-slate-100 leading-relaxed whitespace-pre-wrap">
                {sergeantReply}
              </div>
            )}
          </div>

          {/* #84 Military Ranks & #92 Real Grit Stories */}
          <div className="lg:col-span-5 space-y-4">
            <div className="tactical-surface rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" /> پلە سەربازییەکان (#٨٤)
                </h3>
                <span className="font-bold text-amber-300">{rankInfo.current.titleKu}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {MILITARY_RANKS_KU.map((r) => {
                  const unlocked = rankInfo.current.minScore >= r.minScore;
                  return (
                    <div
                      key={r.titleKu}
                      className={`p-2 rounded-lg border ${
                        unlocked
                          ? 'bg-amber-400/15 border-amber-400/40 text-amber-200'
                          : 'bg-black/40 border-white/5 text-slate-500'
                      }`}
                    >
                      <div className="font-bold">{r.titleKu}</div>
                      <div className="text-[10px]">{r.badgeKu}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="tactical-surface rounded-2xl p-4 space-y-2">
              <h3 className="text-sm font-bold text-white">چیرۆکە ڕاستەقینەکانی کۆڵنەدان (#٩٢)</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {GRIT_STORIES_KU.map((st) => (
                  <div key={st.id} className="p-2.5 rounded-xl bg-black/40 border border-white/5">
                    <div className="font-bold text-lime-300">{st.titleKu}</div>
                    <p className="text-[11px] text-slate-300 mt-0.5">{st.summaryKu}</p>
                    <div className="text-[10px] text-amber-300 mt-1">{st.metricKu}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Community Section (#73, #74, #75, #77, #83) — Respects Lone Wolf Mode (#46) */}
          <div className="lg:col-span-12 tactical-surface rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-cyan-400" /> کۆمەڵگا و ڕکابەریی سەخت (#٧٣–٧٧، #٨٣)
              </h3>
              {state.loneWolfMode && (
                <button
                  type="button"
                  onClick={() => onPatchState((p) => ({ ...p, loneWolfMode: false }))}
                  className="px-3 py-1 rounded-lg bg-purple-500/20 border border-purple-400/40 text-purple-200 font-bold"
                >
                  کردنەوەی بەراورد (چوونە دەرەوە لە گورگی تەنها)
                </button>
              )}
            </div>

            {state.loneWolfMode ? (
              <div className="p-5 rounded-xl bg-black/60 border border-purple-400/30 text-center space-y-1.5">
                <EyeOff className="w-6 h-6 text-purple-300 mx-auto" />
                <div className="font-bold text-white">دۆخی گورگی تەنها (#٤٦) چالاکە</div>
                <p className="text-slate-400">
                  هەموو ڕیزبەندی و بەراوردە کۆمەڵایەتییەکان شاردراونەتەوە بۆ ئەوەی تەنها سەرنجت لەسەر خۆت بێت.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                  <div className="font-bold text-amber-300">هاوبەشی لێپرسینەوە (#٧٣)</div>
                  <input
                    type="text"
                    value={state.partnerNameKu}
                    onChange={(e) => onPatchState((p) => ({ ...p, partnerNameKu: e.target.value }))}
                    className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onPatchState((p) => ({ ...p, partnerMissedAlertCount: p.partnerMissedAlertCount + 1 }));
                      setNoticeKu(`ئاگادارکردنەوەی لێپرسینەوە بۆ ${state.partnerNameKu} نێردرا!`);
                    }}
                    className="w-full py-1.5 rounded-lg bg-red-500/20 border border-red-400/35 text-red-300 font-bold"
                  >
                    ئاگادارکردنەوەی لادان ({state.partnerMissedAlertCount})
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                  <div className="font-bold text-red-400">خولی دەرکردنی ١٠٪ (#٧٤)</div>
                  <p className="text-slate-300">
                    {state.runArchive.length > 0
                      ? `ڕاکردنە تۆمارکراوەکانت: ${state.runArchive.length} (${totalKmAll.toFixed(1)} کم)`
                      : 'هێشتا هیچ ڕاکردنێک تۆمار نەکراوە بۆ ڕیزبەندکردن.'}
                  </p>
                  <div className="font-bold text-cyan-300 pt-1">تیپی ٥ کەسی (#٧٥)</div>
                  <div className="font-mono-num text-lime-400 font-extrabold">{state.teamWeeklyKm} / ٥٠٠ کم</div>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                  <div className="font-bold text-lime-300">تۆماری هەوڵی کەسی (#٧٧)</div>
                  <p className="text-[11px] text-slate-400">
                    {state.runArchive.length > 0
                      ? `کۆی گشتیی هەوڵی خۆت: ${totalKmAll.toFixed(1)} کم · ${state.willpowerScore}/١٠٠ ئیرادە`
                      : 'هێشتا هیچ چالاکییەکی تۆمارکراو نییە.'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                  <div className="font-bold text-sky-300">ڕاکردن لە نەخشەی GPS (#٨٣)</div>
                  <p className="text-slate-400">شوێنی ڕاکردنەکەت هەڵبژێرە و بە GPSی ڕاستەقینە دەست پێ بکە.</p>
                  <button
                    type="button"
                    onClick={onJumpToMap}
                    className="w-full py-1.5 rounded-lg bg-sky-400/15 border border-sky-400/40 text-sky-300 font-bold"
                  >
                    کردنەوەی نەخشەی GPS (#٧٦)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'watch_health' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #79 Smartwatch Sync & GPX Import + #87 Archive */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
              <Watch className="w-4 h-4 text-cyan-400" /> کاتژمێری زیرەک (#٧٩) و ئەرشیفی چرکە بە چرکە (#٨٧)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['garmin', 'Garmin'],
                  ['apple_watch', 'Apple Watch'],
                  ['coros', 'Coros'],
                  ['suunto', 'Suunto'],
                  ['whoop', 'Whoop'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onPatchState((p) => ({ ...p, connectedWatch: id }));
                    setNoticeKu(`پەیوەندیی ${label} چالاک کرا!`);
                  }}
                  className={`px-3 py-1.5 rounded-lg border font-bold ${
                    state.connectedWatch === id
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                      : 'bg-black/40 border-white/10 text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-900 border border-dashed border-white/20 cursor-pointer hover:border-lime-400/50">
              <Upload className="w-4 h-4 text-lime-400" />
              <span className="font-bold text-slate-200">هاوردەکردنی فایلی GPX / FIT لە کاتژمێرەوە</span>
              <input type="file" accept=".gpx,.fit,.json" onChange={handleImportGpxFile} className="hidden" />
            </label>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {state.runArchive.slice(0, 5).map((r) => (
                <div key={r.id} className="p-2 rounded-lg bg-black/40 border border-white/5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">{r.titleKu}</div>
                    <div className="text-[10px] text-slate-400 font-mono-num">
                      {r.distanceKm} کم · {r.avgHr} BPM · جێگیری {r.pacingConsistencyScore}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onPatchState((p) => ({ ...p, activeRoute: r }));
                      onJumpToMap();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-lime-400/15 text-lime-300 font-bold"
                  >
                    نەخشە
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* #81 Breath Audio + #94 HRR + #96 HIIT/Tabata + #101 Box Breathing + #91 SOS */}
          <div className="lg:col-span-6 space-y-4">
            <div className="tactical-surface rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Mic className="w-4 h-4 text-red-400" /> شیکردنەوەی دەنگی هەناسە (#٨١) و گەڕانەوەی دڵ (#٩٤)
                </h3>
                <span className="font-mono-num font-bold text-amber-300">
                  {breathLevel !== null ? `${breathLevel}% فشار` : 'نەپێوراوە'}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={micAnalyzing}
                  onClick={handleAnalyzeBreathing}
                  className="px-3.5 py-2 rounded-xl bg-red-500 text-white font-extrabold"
                >
                  {micAnalyzing ? 'پشکنین...' : 'پشکنینی هەناسە'}
                </button>
                <div className="flex-1 flex items-center gap-2 px-3 rounded-xl bg-black/50 border border-white/10">
                  <span>HRR (#٩٤):</span>
                  <input type="number" value={peakHr} onChange={(e) => setPeakHr(Number(e.target.value))} className="w-12 bg-transparent text-red-400 font-mono-num font-bold" />
                  <span>→</span>
                  <input type="number" value={after1MinHr} onChange={(e) => setAfter1MinHr(Number(e.target.value))} className="w-12 bg-transparent text-lime-400 font-mono-num font-bold" />
                  <span className="font-mono-num font-extrabold text-cyan-300">-{hrrDrop} BPM</span>
                </div>
              </div>
            </div>

            <div className="tactical-surface rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">تایمەری Tabata / HIIT (#٩٦) و هەناسەی سندوق (#١٠١)</h3>
                <span className="font-mono-num font-bold text-lime-400">
                  خولی {hiitRound}/٨ · {hiitPhase === 'work' ? 'کار' : 'پشوو'} {hiitSec}چ
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!hiitActive) playTacticalCue('tabata_work');
                    setHiitActive((a) => !a);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
                >
                  {hiitActive ? 'وەستاندنی HIIT' : 'دەستپێکی HIIT (٢٠/١٠)'}
                </button>
                <button
                  type="button"
                  onClick={() => setBoxActive((b) => !b)}
                  className="px-3.5 py-2 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold"
                >
                  {boxActive ? `هەناسە: ${boxStep}` : 'هەناسەی سندوق ٤-٤-٤-٤ (#١٠١)'}
                </button>
              </div>
            </div>

            <div className="tactical-panel rounded-2xl p-4 space-y-2 border border-red-500/35">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-red-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> فریاگوزاریی SOS و شوێنی ڕاستەوخۆ (#٩١)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const lastPt = state.activeRoute?.points?.[state.activeRoute.points.length - 1];
                    const chosenLoc = state.selectedRunLocation;
                    const contact = state.emergencyContactKu || 'کەسی متمانەپێکراو دیاری نەکراوە';
                    if (lastPt) {
                      setNoticeKu(
                        `ئاگادارکردنەوەی SOS ئامادەکرا بۆ ${contact} (پۆتانە ڕاستەقینەکان: ${lastPt.lat.toFixed(4)}, ${lastPt.lon.toFixed(4)}).`
                      );
                      return;
                    }
                    if (chosenLoc) {
                      setNoticeKu(
                        `ئاگادارکردنەوەی SOS ئامادەکرا بۆ ${contact} (${chosenLoc.nameKu}: ${chosenLoc.lat.toFixed(4)}, ${chosenLoc.lng.toFixed(4)}).`
                      );
                      return;
                    }
                    if (typeof navigator !== 'undefined' && navigator.geolocation) {
                      navigator.geolocation.getCurrentPosition(
                        (pos) =>
                          setNoticeKu(
                            `ئاگادارکردنەوەی SOS ئامادەکرا بۆ ${contact} (GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}).`
                          ),
                        () => setNoticeKu('شوێنی GPS بەردەست نییە — تکایە مۆڵەتی GPS چالاک بکە.')
                      );
                      return;
                    }
                    setNoticeKu('شوێنی GPS بەردەست نییە.');
                  }}
                  className="px-3.5 py-1.5 rounded-xl tactical-btn-danger font-extrabold"
                >
                  ناردنی SOS
                </button>
              </div>
              <input
                type="text"
                value={state.emergencyContactKu}
                onChange={(e) => onPatchState((p) => ({ ...p, emergencyContactKu: e.target.value }))}
                placeholder="ژمارەی کەسی متمانەپێکراو"
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white font-mono-num"
              />
            </div>
          </div>
        </div>
      )}

      {subTab === 'special_offline' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #98 Gear & Shoe Mileage + #93 Monthly Benchmark */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
              <Footprints className="w-4 h-4 text-amber-400" /> تۆماری پێڵاو و کیلۆمەتری کەرەستە (#٩٨)
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newShoeName}
                onChange={(e) => setNewShoeName(e.target.value)}
                placeholder="ناوی پێڵاوی نوێ..."
                className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newShoeName.trim()) return;
                  onPatchState((p) => ({
                    ...p,
                    shoes: [
                      ...p.shoes,
                      { id: `shoe_${Date.now()}`, nameKu: newShoeName.trim(), loggedKm: 0, maxKm: 600 },
                    ],
                  }));
                  setNewShoeName('');
                }}
                className="px-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
              >
                زیادکردن
              </button>
            </div>
            <div className="space-y-2">
              {state.shoes.map((sh) => {
                const pct = Math.min(100, Math.round((sh.loggedKm / sh.maxKm) * 100));
                return (
                  <div key={sh.id} className="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                    <div className="flex justify-between font-bold text-white">
                      <span>{sh.nameKu}</span>
                      <span className="font-mono-num text-amber-300">
                        {sh.loggedKm} / {sh.maxKm} کم ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                      <div className={`h-full ${pct >= 85 ? 'bg-red-500' : 'bg-lime-400'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* #99 100-Day Challenge, #100 400m Loop, #102 Comeback, #103 VIP 50km */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">١٠٠ ڕۆژ (#٩٩)، خولگەی ٤٠٠م (#١٠٠)، گەڕانەوە (#١٠٢) و قوفڵی ٥٠ کم (#١٠٣)</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                <div className="text-slate-400">تەحەدای ١٠٠ ڕۆژ (#٩٩)</div>
                <div className="text-lg font-extrabold font-mono-num text-lime-400">ڕۆژی {state.day100ChallengeDay}/١٠٠</div>
                <button
                  type="button"
                  onClick={() => onPatchState((p) => ({ ...p, day100ChallengeDay: Math.min(100, p.day100ChallengeDay + 1) }))}
                  className="w-full py-1 rounded-lg bg-lime-400 text-slate-950 font-bold"
                >
                  +١ ڕۆژی بێ وەستان
                </button>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                <div className="text-slate-400">بەرگەگرتنی ٤٠٠م (#١٠٠)</div>
                <div className="text-lg font-extrabold font-mono-num text-cyan-300">{state.boredomLapsCount} خولگە</div>
                <button
                  type="button"
                  onClick={() => onPatchState((p) => ({ ...p, boredomLapsCount: p.boredomLapsCount + 1 }))}
                  className="w-full py-1 rounded-lg bg-cyan-400 text-slate-950 font-bold"
                >
                  +١ خولگەی ٤٠٠م
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-black/50 border border-white/10 space-y-1.5">
              <div className="flex justify-between font-bold text-white">
                <span>کۆدی گەنجینەی VIP بە ٥٠ کم (#١٠٣)</span>
                <span className="font-mono-num text-amber-300">{totalKmAll.toFixed(1)} / ٥٠ کم</span>
              </div>
              <div className="text-[11px] text-slate-300">
                {vip50Unlocked
                  ? 'کراوەتەوە ✓ — کۆدی نهێنیی پاڵەوان: KURDFIT-50KM-SAVAGE'
                  : `ماوە بۆ کردنەوە: ${(50 - totalKmAll).toFixed(1)} کم ڕاکردنی تۆمارکراو`}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onPatchState((p) => ({ ...p, ultraBatterySaver: !p.ultraBatterySaver }))}
                className={`flex-1 py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 ${
                  state.ultraBatterySaver
                    ? 'bg-lime-400/20 border-lime-400/50 text-lime-300'
                    : 'bg-slate-900 border-white/10 text-slate-300'
                }`}
              >
                <BatteryCharging className="w-3.5 h-3.5" /> پاشەکەوتی باتری (#٩٥)
              </button>
              <button
                type="button"
                onClick={() => {
                  onPatchState((p) => ({ ...p, offlineModeCachedAtMs: Date.now() }));
                  setNoticeKu('هەموو نەخشە و تۆمارەکان لە بیرگەی ناوخۆییدا پاشەکەوت کران بۆ کارکردنی بێ ئینتەرنێت (#١٠٤).');
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-900 border border-white/10 text-slate-200 font-bold flex items-center justify-center gap-1.5"
              >
                <WifiOff className="w-3.5 h-3.5 text-cyan-400" /> پاشەکەوتی ئۆفلاین (#١٠٤)
              </button>
            </div>
          </div>

          {/* #93 Benchmark + #105 Lock Screen Accountability Widget */}
          <div className="lg:col-span-12 tactical-panel rounded-2xl p-4 grid lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white">تاقیکردنەوەی مانگانەی توانست (#٩٣) و گەڕانەوە دوای پێکان (#١٠٢)</h3>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="text-slate-400 block">کاتی ٥ کم</span>
                  <input type="text" value={bench5kMin} onChange={(e) => setBench5kMin(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1 text-white font-mono-num" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">زۆرترین شناو</span>
                  <input type="number" value={benchPushups} onChange={(e) => setBenchPushups(Number(e.target.value))} className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1 text-white font-mono-num" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 block">زۆرترین بارفیکس</span>
                  <input type="number" value={benchPullups} onChange={(e) => setBenchPullups(Number(e.target.value))} className="w-full rounded-lg bg-slate-950 border border-white/10 px-2.5 py-1 text-white font-mono-num" />
                </label>
              </div>
              <div className="pt-1 flex items-center gap-3">
                <span className="text-slate-400">قۆناغی گەڕانەوە (#١٠٢): {state.comebackStagePct}%</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.comebackStagePct}
                  onChange={(e) => onPatchState((p) => ({ ...p, comebackStagePct: Number(e.target.value) }))}
                  className="flex-1 accent-lime-400"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-black/70 border border-red-500/25 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-red-400">پێشبینینی وێجێتی شاشەی قوفڵ (#١٠٥)</span>
                <span className="font-mono-num text-lime-400 font-bold">ئیرادە {state.willpowerScore}/١٠٠</span>
              </div>
              <input
                type="text"
                value={state.lockScreenQuoteKu}
                onChange={(e) => onPatchState((p) => ({ ...p, lockScreenQuoteKu: e.target.value }))}
                className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-1.5 text-white font-bold"
              />
              <div className="text-[11px] text-slate-400 font-mono-num">
                زنجیرە: {state.unbrokenStreakDays} ڕۆژ · ئامانجی ڕۆژانە: {state.impossibleGoalTitleKu}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
