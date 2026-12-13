import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BatteryCharging,
  Compass,
  Crown,
  EyeOff,
  Flame,
  ListChecks,
  Lock,
  Map,
  Search,
  Shield,
  X,
} from 'lucide-react';
import {
  DailyLog,
  GogginsProfileState,
  NavTab,
  UserProfile,
} from '../types/zindoofit';
import {
  TacticalRunSession,
  TacticalSectionId,
  TacticalStoreState,
} from '../types/tactical';
import {
  TACTICAL_107_FEATURES,
  TACTICAL_SECTIONS,
} from '../data/tactical107Features';
import { loadTacticalStore, saveTacticalStore } from '../utils/tacticalStore';
import { getRankForScore } from '../utils/tacticalTelemetry';
import { TacticalRadarMap } from './TacticalRadarMap';
import { TacticalResilienceLab } from './TacticalResilienceLab';
import { TacticalMindWarfare } from './TacticalMindWarfare';
import { TacticalRoutinePlanner } from './TacticalRoutinePlanner';
import { TacticalCommunityTech } from './TacticalCommunityTech';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';
import { ProBadge } from './ProfileAndMemberModal';

const PRO_TACTICAL_SECTIONS = new Set<TacticalSectionId>([
  'resilience',
  'mind_warfare',
  'routine_planner',
]);

interface TacticalStudioViewProps {
  userUid: string;
  displayName: string;
  profile: UserProfile | null;
  todayLog: DailyLog;
  gogginsState: GogginsProfileState | null;
  isProActive?: boolean;
  embeddedInHub?: boolean;
  onStartFreeTrial?: () => Promise<void>;
  trialUsed?: boolean;
  onOpenProUpgrade?: () => void;
  onLogWorkout: (payload: {
    exerciseId: string;
    exerciseTitleKu: string;
    reps: number;
    durationSec: number;
    accuracyPct: number;
    strictMode: boolean;
    cameraUsed: boolean;
    distanceKm?: number;
    notesKu?: string;
  }) => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
  onOpenGogginsCamera?: () => void;
}

export const TacticalStudioView: React.FC<TacticalStudioViewProps> = ({
  userUid,
  displayName,
  profile,
  todayLog,
  gogginsState,
  isProActive = true,
  embeddedInHub = false,
  onStartFreeTrial,
  trialUsed = false,
  onOpenProUpgrade,
  onLogWorkout,
  onNavigateTab,
  onOpenGogginsCamera,
}) => {
  const [state, setState] = useState<TacticalStoreState>(() => loadTacticalStore(userUid));
  const [activeSection, setActiveSection] = useState<TacticalSectionId>('map_telemetry');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | TacticalSectionId>('all');

  useEffect(() => {
    setState(loadTacticalStore(userUid));
  }, [userUid]);

  const handlePatchState = (updater: (prev: TacticalStoreState) => TacticalStoreState) => {
    setState((prev) => {
      const next = updater(prev);
      saveTacticalStore(userUid, next);
      return next;
    });
  };

  // Sync Stay Hard (#40) & Ultra Battery Saver (#95) attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.stayHardMode) {
      root.dataset.tactical = 'stay-hard';
    } else {
      delete root.dataset.tactical;
    }
    if (state.ultraBatterySaver) {
      root.dataset.battery = 'ultra-saver';
    } else {
      delete root.dataset.battery;
    }
    return () => {
      delete root.dataset.tactical;
      delete root.dataset.battery;
    };
  }, [state.stayHardMode, state.ultraBatterySaver]);

  const totalDistanceKm = useMemo(() => {
    const localKm = state.runArchive.reduce((s, r) => s + r.distanceKm, 0);
    return Number((localKm + (gogginsState?.totalDistanceKm || 0)).toFixed(1));
  }, [state.runArchive, gogginsState?.totalDistanceKm]);

  const rankInfo = useMemo(
    () => getRankForScore(Math.round(totalDistanceKm * 45 + state.willpowerScore * 12)),
    [totalDistanceKm, state.willpowerScore]
  );

  const filteredFeatures = useMemo(() => {
    const q = catalogQuery.trim();
    return TACTICAL_107_FEATURES.filter((f) => {
      if (catalogFilter !== 'all' && f.section !== catalogFilter) return false;
      if (!q) return true;
      return (
        f.titleKu.includes(q) ||
        f.descKu.includes(q) ||
        f.badgeKu.includes(q) ||
        String(f.id) === q
      );
    });
  }, [catalogFilter, catalogQuery]);

  const handleSaveRunToProfile = async (session: TacticalRunSession) => {
    await onLogWorkout({
      exerciseId: session.activityMode,
      exerciseTitleKu: session.titleKu,
      reps: Math.max(1, session.dontStopCount + session.breakingPointsCount),
      durationSec: Math.max(60, session.durationSec),
      accuracyPct: session.pacingConsistencyScore,
      strictMode: true,
      cameraUsed: false,
      distanceKm: session.distanceKm,
      notesKu: [
        session.locationNameKu ? `شوێن: ${session.locationNameKu}` : '',
        session.avgHr > 0 ? `دڵ: ${session.avgHr}/${session.maxHr}` : '',
        `هەوراز: +${session.totalAscentM}م`,
      ]
        .filter(Boolean)
        .join(' · '),
    });
  };

  const handleLogSimpleWorkout = async (
    titleKu: string,
    reps: number,
    durationMin: number,
    distanceKm?: number
  ) => {
    await onLogWorkout({
      exerciseId: 'tactical_drill',
      exerciseTitleKu: titleKu,
      reps: Math.max(1, reps),
      durationSec: Math.max(60, durationMin * 60),
      accuracyPct: 100,
      strictMode: true,
      cameraUsed: false,
      distanceKm,
      notesKu: 'ستۆدیۆی تاکتیکی ١٠٧',
    });
  };

  return (
    <div className="space-y-6">
      {/* Calm Dark Tactical Minimalism Header */}
      <section className="tactical-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <KurdFitLogoBadge size="sm" />
              <div className="text-xs font-bold text-red-400 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> ستۆدیۆی تاکتیکیی کوردفیت · ١٠٧ تایبەتمەندیی ڕێکخراو
              </div>
              {isProActive && <ProBadge compact />}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              ژووری کۆنترۆڵی خۆڕاگری و مێشکی پۆڵایین
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              {displayName} — نەخشەی GPS و ڕاهێنەری AI بێبەرامبەرن؛ بەشەکانی 4x4x48، هەفتەی دۆزەخی و پلاندانەری قووڵ بە PRO دەکرێنەوە (٧ ڕۆژ بێبەرامبەر).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setCatalogOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold flex items-center gap-1.5 hover:brightness-105"
            >
              <ListChecks className="w-4 h-4" /> پێڕستی ١٠٧ تایبەتمەندی
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatchState((p) => ({ ...p, stayHardMode: !p.stayHardMode }))
              }
              className={`px-3 py-2.5 rounded-xl border font-bold flex items-center gap-1.5 ${
                state.stayHardMode
                  ? 'bg-red-600 text-white border-red-400'
                  : 'bg-slate-900 border-white/10 text-slate-300 hover:border-red-400/50'
              }`}
            >
              <Flame className="w-3.5 h-3.5" /> Stay Hard (#٤٠)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatchState((p) => ({ ...p, loneWolfMode: !p.loneWolfMode }))
              }
              className={`px-3 py-2.5 rounded-xl border font-bold flex items-center gap-1.5 ${
                state.loneWolfMode
                  ? 'bg-purple-500/20 border-purple-400/50 text-purple-200'
                  : 'bg-slate-900 border-white/10 text-slate-300 hover:border-purple-400/50'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" /> گورگی تەنها (#٤٦)
            </button>
            {!embeddedInHub && (
              <button
                type="button"
                onClick={() => onNavigateTab('goggins')}
                className="px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-200 font-bold hover:border-white/25"
              >
                دۆخی گۆگینز
              </button>
            )}
          </div>
        </div>

        {/* 4 Clean Key Telemetry KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="tactical-surface rounded-2xl p-3.5">
            <div className="text-slate-400">نمرەی ئیرادە (#٥٠)</div>
            <div className="text-2xl font-extrabold font-mono-num text-lime-400 mt-1">
              {state.willpowerScore} <span className="text-xs text-slate-400">/ ١٠٠</span>
            </div>
          </div>
          <div className="tactical-surface rounded-2xl p-3.5">
            <div className="text-slate-400">زنجیرەی نەپچڕاو (#٣٥)</div>
            <div className="text-2xl font-extrabold font-mono-num text-red-400 mt-1">
              {state.unbrokenStreakDays} <span className="text-xs text-slate-400">ڕۆژ</span>
            </div>
          </div>
          <div className="tactical-surface rounded-2xl p-3.5">
            <div className="text-slate-400">کۆی کیلۆمەتری تۆمارکراو</div>
            <div className="text-2xl font-extrabold font-mono-num text-sky-400 mt-1">
              {totalDistanceKm} <span className="text-xs text-slate-400">کم</span>
            </div>
          </div>
          <div className="tactical-surface rounded-2xl p-3.5">
            <div className="text-slate-400">پلەی سەربازی (#٨٤)</div>
            <div className="text-lg font-extrabold text-amber-300 mt-1 truncate">
              {rankInfo.current.titleKu}
            </div>
            <div className="h-1 rounded-full bg-slate-900 overflow-hidden mt-2">
              <div className="h-full bg-amber-400" style={{ width: `${rankInfo.progressPct}%` }} />
            </div>
          </div>
        </div>
      </section>

      {/* Focused 5-Section Switcher */}
      <nav aria-label="بەشەکانی ستۆدیۆی تاکتیکی" className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {TACTICAL_SECTIONS.map((sec) => {
          const active = activeSection === sec.id;
          const isProSec = PRO_TACTICAL_SECTIONS.has(sec.id);
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`p-3.5 rounded-2xl border text-right transition-all ${
                active
                  ? 'bg-lime-400/15 border-lime-400/60 text-white'
                  : 'tactical-surface text-slate-300 hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-extrabold ${active ? 'text-lime-300' : 'text-white'}`}>
                  {sec.titleKu}
                </span>
                {isProSec ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black flex items-center gap-1 ${
                      isProActive
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                    }`}
                  >
                    {!isProActive && <Lock className="w-2.5 h-2.5" />} PRO
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                    بێبەرامبەر
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{sec.subtitleKu}</p>
            </button>
          );
        })}
      </nav>

      {/* Active Section Workspace (Only 1 section mounted at a time for calm UX) */}
      <div>
        {activeSection === 'map_telemetry' && (
          <TacticalRadarMap
            warriorName={displayName}
            state={state}
            onPatchState={handlePatchState}
            onSaveRunToProfile={handleSaveRunToProfile}
          />
        )}

        {PRO_TACTICAL_SECTIONS.has(activeSection) && !isProActive ? (
          <div className="tactical-panel rounded-3xl p-6 sm:p-8 border border-amber-400/40 text-center space-y-4">
            <div className="flex items-center justify-center gap-2">
              <span className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Lock className="w-6 h-6" />
              </span>
              <ProBadge />
            </div>
            <h2 className="text-xl font-extrabold text-white">
              ئەم بەشە تایبەتە بە ئەندامانی PRO
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              تەحەدای 4x4x48، هەفتەی دۆزەخی، دۆخی ڕەهبەنی، ئاوێنەی لێپرسینەوە و پلاندانەری ١٥ خولەکی لە پاکێجی PROـدا کراوەن. دەتوانیت ٧ ڕۆژی بێبەرامبەر چالاک بکەیت یان لە کامێرادا ١٠٠ شناوی بەردەوام لێبدەیت بۆ وەرگرتنی +٧ ڕۆژ PRO!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {!trialUsed && onStartFreeTrial && (
                <button
                  type="button"
                  onClick={() => void onStartFreeTrial()}
                  className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs hover:brightness-105"
                >
                  چالاککردنی ٧ ڕۆژی بێبەرامبەر
                </button>
              )}
              <button
                type="button"
                onClick={() => (onOpenProUpgrade ? onOpenProUpgrade() : onNavigateTab('vip'))}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5"
              >
                <Crown className="w-4 h-4" /> کردنەوەی ئەندامێتی PRO / VIP
              </button>
            </div>
          </div>
        ) : (
          <>
            {activeSection === 'resilience' && (
              <TacticalResilienceLab
                state={state}
                onPatchState={handlePatchState}
                onOpenCameraWorkout={() => {
                  if (onOpenGogginsCamera) {
                    onOpenGogginsCamera();
                  } else {
                    onNavigateTab('goggins');
                  }
                }}
                onLogSimpleWorkout={handleLogSimpleWorkout}
              />
            )}

            {activeSection === 'mind_warfare' && (
              <TacticalMindWarfare
                profileAge={gogginsState?.age || profile?.age || 26}
                state={state}
                onPatchState={handlePatchState}
              />
            )}

            {activeSection === 'routine_planner' && (
              <TacticalRoutinePlanner
                todayLog={todayLog}
                state={state}
                onPatchState={handlePatchState}
              />
            )}
          </>
        )}

        {activeSection === 'community_tech' && (
          <TacticalCommunityTech
            userUid={userUid}
            isProActive={isProActive}
            onOpenProUpgrade={onOpenProUpgrade}
            todayLog={todayLog}
            state={state}
            onPatchState={handlePatchState}
            onJumpToMap={() => setActiveSection('map_telemetry')}
          />
        )}
      </div>

      {/* On-Demand 107 Features Search Drawer/Modal */}
      {catalogOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-4xl w-full max-h-[85vh] tactical-panel rounded-3xl p-5 flex flex-col gap-4 border border-white/15">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <KurdFitLogoBadge size="xs" />
                <div>
                  <h2 className="text-lg font-extrabold text-white">پێڕستی تەواوی ١٠٧ تایبەتمەندیی تاکتیکی</h2>
                  <p className="text-xs text-slate-400">کلیک لە هەر تایبەتمەندییەک بکە بۆ چوونی ڕاستەوخۆ بۆ بەشەکەی</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCatalogOpen(false)}
                className="p-2 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="flex-1 min-w-[200px] relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  value={catalogQuery}
                  onChange={(e) => setCatalogQuery(e.target.value)}
                  placeholder="گەڕان بە ناو یان ژمارە (١–١٠٧)..."
                  className="w-full rounded-xl bg-slate-950 border border-white/10 pr-9 pl-3 py-2 text-xs text-white"
                />
              </div>
              <select
                value={catalogFilter}
                onChange={(e) => setCatalogFilter(e.target.value as 'all' | TacticalSectionId)}
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="all">هەموو بەشەکان (١٠٧)</option>
                {TACTICAL_SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.titleKu}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 overflow-y-auto pr-1">
              {filteredFeatures.map((feat) => (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(feat.section);
                    setCatalogOpen(false);
                  }}
                  className="p-3 rounded-2xl bg-black/45 border border-white/10 hover:border-lime-400/50 text-right space-y-1 transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono-num font-bold text-lime-400">#{feat.id}</span>
                    <span className="text-slate-400">{feat.badgeKu}</span>
                  </div>
                  <div className="text-xs font-extrabold text-white">{feat.titleKu}</div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{feat.descKu}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
