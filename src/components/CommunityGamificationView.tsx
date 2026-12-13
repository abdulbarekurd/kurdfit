import React, { useState } from 'react';
import { Award, EyeOff, Flame, Heart, MessageSquarePlus, Sprout, Trophy, Users } from 'lucide-react';
import { CommunityPost, LeaderboardEntry, UserProfile } from '../types/zindoofit';
import { ProBadge } from './ProfileAndMemberModal';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface CommunityGamificationViewProps {
  profile: UserProfile | null;
  posts: CommunityPost[];
  leaderboard: LeaderboardEntry[];
  onCreatePost: (payload: { category: 'story' | 'question'; titleKu: string; bodyKu: string }) => Promise<void>;
  onLikePost: (postId: string) => Promise<void>;
  onSignIn: () => void;
  onInspectMember: (entry: LeaderboardEntry) => void;
}

export const CommunityGamificationView: React.FC<CommunityGamificationViewProps> = ({
  profile,
  posts,
  leaderboard,
  onCreatePost,
  onLikePost,
  onSignIn,
  onInspectMember,
}) => {
  const { tr } = useTr();
  const [category, setCategory] = useState<'story' | 'question'>('question');
  const [titleKu, setTitleKu] = useState('');
  const [bodyKu, setBodyKu] = useState('');
  const [challenge30Days, setChallenge30Days] = useState(false);
  const [challenge10kSteps, setChallenge10kSteps] = useState(false);

  const xp = profile?.xp || 0;
  const level = Math.max(1, Math.floor(xp / 250) + 1);
  const plantStage =
    xp < 250
      ? tr('تۆو', 'تۆڤ')
      : xp < 750
      ? tr('نەمامی سەوز', 'شەتلێ کەسک')
      : tr('داری بەهێزی تەندروست', 'دارێ بهێزێ ساخلەم');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onSignIn();
      return;
    }
    if (!titleKu.trim() || !bodyKu.trim()) return;
    await onCreatePost({ category, titleKu: titleKu.trim(), bodyKu: bodyKu.trim() });
    setTitleKu('');
    setBodyKu('');
  };

  const inspectAuthorFromPost = (post: CommunityPost) => {
    const matched = leaderboard.find((m) => m.userId === post.userId);
    if (matched) {
      onInspectMember(matched);
      return;
    }
    onInspectMember({
      userId: post.userId,
      displayName: post.authorName,
      photoURL: post.authorPhotoURL,
      isVip: post.authorIsVip,
      xp: 0,
      streakDays: 0,
      level: 1,
    });
  };

  return (
    <div className="space-y-6">
      {/* XP, Level, Streaks, Virtual Health Plant */}
      <div className="grid md:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-lime-400" /> {tr('ئاست و خاڵ (XP)', 'ئاست و خال (XP)')}
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-white">
            {tr(`ئاستی ${level}`, `ئاستێ ${level}`)}
          </div>
          <div className="text-xs font-mono-num text-lime-400">{xp} XP</div>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-400" /> {tr('زنجیرەی بەردەوامی (Streak)', 'زنجیرەیا بەردەوامیێ (Streak)')}
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-orange-300">
            {profile?.streakDays || 0} {tr('ڕۆژ', 'ڕۆژ')}
          </div>
          <div className="text-xs text-slate-400">
            {tr('میدالیای ئاگرینی کیتۆ', 'میدالیا ئاگرین یا کیتۆ')}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Sprout className="w-4 h-4 text-emerald-400" /> {tr('ڕووەکی تەندروستیی تۆ', 'ڕووەکێ ساخلەمیا تە')}
          </div>
          <div className="text-lg font-bold text-emerald-300">{plantStage}</div>
          <div className="text-xs text-slate-400">
            {tr('بە هەر ژەم و ئاوێک گەشە دەکات', 'ب هەر دان و ئاڤەکێ مەزن دبیت')}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-cyan-400" /> {tr('تەحەددا چالاکەکان', 'هەڤڕکیێن چالاک')}
          </div>
          <div className="flex flex-col gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setChallenge30Days((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-right font-semibold ${
                challenge30Days ? 'bg-lime-400/20 text-lime-300' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {challenge30Days ? '✓ ' : ''}
              {tr('٣٠ ڕۆژ بێ شەکر', '٣٠ ڕۆژ بێ شەکر')}
            </button>
            <button
              type="button"
              onClick={() => setChallenge10kSteps((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-right font-semibold ${
                challenge10kSteps ? 'bg-cyan-400/20 text-cyan-300' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {challenge10kSteps ? '✓ ' : ''}
              {tr('١٠,٠٠٠ هەنگاوی ڕۆژانە', '١٠,٠٠٠ پێنگاڤێن ڕۆژانە')}
            </button>
          </div>
        </div>
      </div>

      {/* Leaderboard / Public Member Directory + Forum */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <KurdFitLogoBadge size="xs" />
              <Users className="w-5 h-5 text-cyan-300" aria-hidden="true" />
              {tr('ئەندامان و ڕیزبەندیی هەفتە', 'ئەندام و ڕێزبەندیا حەفتیێ')}
            </h3>
            <p className="text-[11px] text-slate-400">
              {tr(
                'کلیک لەسەر هەر ئەندامێک بکە بۆ بینینی پڕۆفایل و داتاکانی (ئەگەر VIP نەیشاردبێتەوە)',
                'کلیک ل سەر هەر ئەندامەکی بکە بۆ دیتنا پرۆفایل و داتایێن وی (ئەگەر VIP نەڤەشارتبیت)'
              )}
            </p>
          </div>

          <div className="space-y-2.5">
            {leaderboard.length === 0 ? (
              <p className="text-xs text-slate-400">
                {tr('هێشتا هیچ ئەندامێک لە لیستەکەدا نییە.', 'هێشتا چ ئەندام د لیستێ دا نینن.')}
              </p>
            ) : (
              leaderboard.map((entry, idx) => {
                const isPrivateVip = Boolean(entry.hideProfile && entry.isVip && entry.userId !== profile?.uid);
                return (
                  <button
                    key={entry.userId}
                    type="button"
                    onClick={() => onInspectMember(entry)}
                    className={`w-full text-right rounded-xl bg-slate-900/90 border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors hover:border-amber-400/60 ${
                      entry.isVip ? 'border-amber-400/35' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num font-bold text-lime-400 shrink-0">#{idx + 1}</span>
                      {entry.photoURL ? (
                        <img
                          src={entry.photoURL}
                          alt={entry.displayName}
                          className="w-7 h-7 rounded-lg object-cover border border-white/15 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-lime-300 shrink-0">
                          {entry.displayName.slice(0, 1)}
                        </div>
                      )}
                      <span className="font-semibold text-white truncate">{entry.displayName}</span>
                      {entry.isVip && <ProBadge compact />}
                    </div>

                    {isPrivateVip ? (
                      <span className="text-[11px] text-amber-300 font-semibold flex items-center gap-1 shrink-0">
                        <EyeOff className="w-3 h-3" aria-hidden="true" />
                        {tr('شاردراوە', 'ڤەشارتی')}
                      </span>
                    ) : (
                      <span className="font-mono-num text-cyan-300 shrink-0">{entry.xp} XP</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <MessageSquarePlus className="w-5 h-5 text-lime-400" />
                {tr('مەکۆی کۆمەڵگا و چیرۆکی سەرکەوتن', 'جڤاکێ ئەندامان و چیرۆکا سەرکەفتنێ')}
              </h3>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategory('question')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    category === 'question' ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {tr('پرسیار', 'پسیار')}
                </button>
                <button
                  type="button"
                  onClick={() => setCategory('story')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    category === 'story' ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {tr('چیرۆکی سەرکەوتن', 'چیرۆکا سەرکەفتنێ')}
                </button>
              </div>
            </div>
            <input
              type="text"
              value={titleKu}
              onChange={(e) => setTitleKu(e.target.value)}
              placeholder={tr('ناونیشانی پرسیار یان چیرۆکەکەت...', 'ناڤونیشانێ پسیار یان چیرۆکا خۆ...')}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <textarea
              rows={2}
              value={bodyKu}
              onChange={(e) => setBodyKu(e.target.value)}
              placeholder={tr('ئەزموون یان پرسیارەکەت بە کوردی بنووسە...', 'تەجروبە یان پسیارا خۆ ب کوردی بنڤیسە...')}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-bold text-xs"
            >
              {profile
                ? tr('بڵاوکردنەوە لە کۆمەڵگا', 'بەلاڤکرن د جڤاکیدا')
                : tr('بۆ بڵاوکردنەوە بچۆ ژوورەوە', 'بۆ بەلاڤکرنێ هەڕە ژوور')}
            </button>
          </form>

          <div className="space-y-3">
            {posts.map((post) => (
              <div key={post.id} className="glass-panel rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => inspectAuthorFromPost(post)}
                    className="flex items-center gap-2 hover:text-amber-300 transition-colors"
                  >
                    {post.authorPhotoURL && (
                      <img
                        src={post.authorPhotoURL}
                        alt={post.authorName}
                        className="w-6 h-6 rounded-full object-cover border border-white/15"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <span className="font-bold text-slate-200">{post.authorName}</span>
                    {post.authorIsVip && <ProBadge compact />}
                    <span>
                      · {post.category === 'story' ? tr('چیرۆکی سەرکەوتن', 'چیرۆکا سەرکەفتنێ') : tr('پرسیار', 'پسیار')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLikePost(post.id)}
                    className="flex items-center gap-1 text-rose-300 hover:text-rose-200 font-mono-num"
                  >
                    <Heart className="w-3.5 h-3.5" /> {post.likesCount}
                  </button>
                </div>
                <h4 className="text-sm font-bold text-white">{tr(post.titleKu)}</h4>
                <p className="text-xs text-slate-300 leading-relaxed">{tr(post.bodyKu)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
