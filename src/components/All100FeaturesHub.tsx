import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { FEATURES_100, FEATURE_PARTS } from '../data/features100';
import {
  CommunityPost,
  DailyLog,
  Dialect,
  FeatureItem,
  FeaturePartId,
  LeaderboardEntry,
  MealEntry,
  NavTab,
  UserProfile,
} from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { Feature100ToolModal } from './Feature100ToolModal';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface All100FeaturesHubProps {
  profile: UserProfile | null;
  todayLog: DailyLog;
  ramadanMode: boolean;
  isVipEffective?: boolean;
  posts: CommunityPost[];
  leaderboard: LeaderboardEntry[];
  onNavigateTab: (tab: NavTab) => void;
  onVoiceLogMeal: (spokenText: string) => void;
  onUpdateLog?: (patch: Partial<DailyLog>) => Promise<void>;
  onLogMeal?: (meal: Omit<MealEntry, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  onChangeDialect?: (dialect: Dialect) => void;
  onToggleRamadan?: () => void;
  onPrintReport?: () => void;
}

export const All100FeaturesHub: React.FC<All100FeaturesHubProps> = ({
  profile,
  todayLog,
  ramadanMode,
  isVipEffective = false,
  posts,
  leaderboard,
  onNavigateTab,
  onVoiceLogMeal,
  onUpdateLog,
  onLogMeal,
  onChangeDialect,
  onToggleRamadan,
  onPrintReport,
}) => {
  const { tr } = useTr();
  const [selectedPart, setSelectedPart] = useState<FeaturePartId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [activeFeature, setActiveFeature] = useState<FeatureItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FEATURES_100.filter((f) => {
      if (selectedPart !== 'all' && f.part !== selectedPart) return false;
      if (!q) return true;
      return (
        f.titleKu.toLowerCase().includes(q) ||
        f.descKu.toLowerCase().includes(q) ||
        tr(f.titleKu).toLowerCase().includes(q) ||
        tr(f.descKu).toLowerCase().includes(q) ||
        String(f.id) === q
      );
    });
  }, [selectedPart, search, tr]);

  const handleOpenFeature = (feat: FeatureItem) => {
    setActiveFeature(feat);
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <KurdFitLogoBadge size="xs" className="mt-0.5" />
            <div>
              <h2 className="text-2xl font-bold text-white">
                {tr('ناوەندی تەواوی ١٠٠ تایبەتمەندیی کوردفیت', 'ناڤەندا تەماما ١٠٠ تایبەتمەندیێن کوردفیت')}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {tr(
                  'هەر هەموو ٨ بەشەکە (١–١٠٠) لە یەک شوێندا — کلیک لەسەر هەر تایبەتمەندییەک بکە بۆ کردنەوەی ئامرازەکە ڕاستەوخۆ لێرە.',
                  'هەمی ٨ پشک (١–١٠٠) د ئێک جهدا — کلیک ل سەر هەر تایبەتمەندیەکێ بکە بۆ ڤەکرنا ئامرازی ڕاستەوخۆ ل ڤێرێ.'
                )}
              </p>
            </div>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('گەڕان لە ناو ١٠٠ تایبەتمەندی...', 'لێگەڕیان د ناڤ ١٠٠ تایبەتمەندیان دا...')}
              className="w-full rounded-xl bg-slate-900 border border-white/10 pr-10 pl-3 py-2 text-sm text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedPart('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
              selectedPart === 'all' ? 'bg-lime-400 text-slate-950' : 'bg-slate-900 text-slate-300'
            }`}
          >
            {tr('هەمووی (١٠٠)', 'هەمی (١٠٠)')}
          </button>
          {([1, 2, 3, 4, 5, 6, 7, 8] as FeaturePartId[]).map((pid) => (
            <button
              key={pid}
              type="button"
              onClick={() => setSelectedPart(pid)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                selectedPart === pid ? 'bg-cyan-400 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              {tr(`بەشی ${pid} (${FEATURE_PARTS[pid].rangeKu})`, `پشکا ${pid} (${FEATURE_PARTS[pid].rangeKu})`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((feat) => (
          <button
            key={feat.id}
            type="button"
            onClick={() => handleOpenFeature(feat)}
            className="text-right glass-panel rounded-2xl p-4 border border-white/10 hover:border-lime-400/50 transition-all flex flex-col justify-between gap-2 group"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{tr(FEATURE_PARTS[feat.part].titleKu)}</span>
                <span className="font-mono-num text-lime-400 font-bold">#{feat.id}</span>
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-lime-300 transition-colors">
                {tr(feat.titleKu)}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">{tr(feat.descKu)}</p>
            </div>
            <div className="text-[11px] font-semibold text-cyan-300 pt-1">
              {tr('کردنەوەی ئامراز ←', 'ڤەکرنا ئامرازی ←')}
            </div>
          </button>
        ))}
      </div>

      {activeFeature && (
        <Feature100ToolModal
          feature={activeFeature}
          profile={profile}
          todayLog={todayLog}
          ramadanMode={ramadanMode}
          isVipEffective={isVipEffective}
          posts={posts}
          leaderboard={leaderboard}
          onClose={() => setActiveFeature(null)}
          onNavigateTab={onNavigateTab}
          onVoiceLogMeal={onVoiceLogMeal}
          onUpdateLog={onUpdateLog}
          onLogMeal={onLogMeal}
          onChangeDialect={onChangeDialect}
          onToggleRamadan={onToggleRamadan}
          onPrintReport={onPrintReport}
        />
      )}
    </div>
  );
};
