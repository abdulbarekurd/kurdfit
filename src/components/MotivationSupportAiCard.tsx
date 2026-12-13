import React, { useEffect, useRef, useState } from 'react';
import { Crown, HeartHandshake, Loader2, Lock, Send, Sparkles } from 'lucide-react';
import { useTr } from '../context/DialectContext';
import { askMotivationSupportKurdish, AiChatTurn } from '../services/geminiService';
import {
  FREE_LIFETIME_AI_LIMIT,
  PRO_DAILY_AI_LIMIT,
  getActiveQuotaUserUid,
  getLifetimeFreeAiUsed,
  getUsedAiQuota,
  subscribeAiQuotaUsage,
  subscribeLifetimeFreeAiUsage,
} from '../utils/aiQuota';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';
import { ProBadge } from './ProfileAndMemberModal';

interface MotivationSupportAiCardProps {
  displayName?: string;
  age?: number;
  streakDays?: number;
  userUid?: string;
  isProActive?: boolean;
  trialUsed?: boolean;
  onStartFreeTrial?: () => void;
  onOpenProUpgrade?: () => void;
}

const SUPPORT_PROMPTS = [
  {
    tag: 'fatigue',
    sorani: 'هەست بە ماندووبوون و بێهێزی دەکەم، چۆن بەردەوام بم؟',
    badini: 'هەست ب ماندیبوون و بێهێزیێ دکەم، چەوا بەردەوام بم؟',
    labelSorani: 'ماندووبوون و بێهێزی',
    labelBadini: 'ماندیبوون و بێهێزی',
  },
  {
    tag: 'restart',
    sorani: 'چەند ڕۆژێک ڕاهێنان و کیتۆم پچڕاوە، دەمەوێت بە ئارامی دەست پێ بکەمەوە.',
    badini: 'چەند ڕۆژە ڕاهێنان و کیتۆیا من بچڕیایە، دڤێت ب ئارامی دەستپێبکەمەڤە.',
    labelSorani: 'گەڕانەوە لە سفر',
    labelBadini: 'زڤرینەڤە ژ سفرێ',
  },
  {
    tag: 'stress',
    sorani: 'فشاری دەروونی و قەلەقیم زۆرە، پێویستیم بە هاندان و هەنگاوێکی بچووکە بۆ ئەمڕۆ.',
    badini: 'فشارا دەروونی و قەلەقیا من گەلەکە، پێدڤیا من ب هاندان و پێنگاڤەکا بچووکە بۆ ئەڤرۆ.',
    labelSorani: 'فشاری دەروونی و هاوسەنگی',
    labelBadini: 'فشارا دەروونی و هەڤسەنگی',
  },
  {
    tag: 'plan',
    sorani: 'تەنها ١٠ خولەکم هەیە، هاندان و پلانێکی زۆر سووکم بدەرێ تا دەستم پێ بکرێت.',
    badini: 'بتنێ ١٠ خولەکێن من هەنە، هاندان و پلانەکا گەلەک سڤک بدە من دا دەستپێبکەم.',
    labelSorani: 'پلانی ١٠ خولەکیی ئەمڕۆ',
    labelBadini: 'پلانا ١٠ خولەکی یا ئەڤرۆ',
  },
];

export const MotivationSupportAiCard: React.FC<MotivationSupportAiCardProps> = ({
  displayName,
  age,
  streakDays,
  userUid,
  isProActive = false,
  trialUsed = false,
  onStartFreeTrial,
  onOpenProUpgrade,
}) => {
  const { tr, dialect } = useTr();
  const effectiveUid = userUid || getActiveQuotaUserUid();

  const [dailyUsedCount, setDailyUsedCount] = useState<number>(() =>
    getUsedAiQuota(effectiveUid, 'motivation_help')
  );
  const [lifetimeFreeUsed, setLifetimeFreeUsed] = useState<number>(() =>
    getLifetimeFreeAiUsed(effectiveUid)
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<AiChatTurn[]>([
    {
      role: 'assistant',
      text: tr(
        `سڵاو ${displayName || 'پاڵەوان'}! من زیرەکی دەستکردی تایبەتی مۆتۆڤەیشن و پشتگیریم لە کوردفیت. ئەگەر هەست بە ماندووبوون، دڵتەنگی یان دابڕان دەکەیت، پێم بڵێ تا بە هەنگاوی سادە و هاندانی ڕاستەقینە هاوکارت بم.`,
        `سلاڤ ${displayName || 'قەهرەمان'}! ئەز ژیریا دەستکرد یا تایبەت ب مۆتۆڤەیشن و هاریکاریێ مە ل کوردفیت. ئەگەر هەست ب ماندیبوون، دلتەنگی یان دابڕانێ دکەی، بۆ من بێژە دا ب پێنگاڤێن سادە و هاندانا ڕاستەقینە هاریکاریا تە بکەم.`
      ),
    },
  ]);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDailyUsedCount(getUsedAiQuota(effectiveUid, 'motivation_help'));
    setLifetimeFreeUsed(getLifetimeFreeAiUsed(effectiveUid));
    const unsubDaily = subscribeAiQuotaUsage((featureKey, nextUsed) => {
      if (featureKey === 'motivation_help') {
        setDailyUsedCount(nextUsed);
      }
    });
    const unsubLifetime = subscribeLifetimeFreeAiUsage((nextUsed) => {
      setLifetimeFreeUsed(nextUsed);
    });
    return () => {
      unsubDaily();
      unsubLifetime();
    };
  }, [effectiveUid]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [turns, loading]);

  const remainingDaily = Math.max(0, PRO_DAILY_AI_LIMIT - dailyUsedCount);
  const remainingFree = Math.max(0, FREE_LIFETIME_AI_LIMIT - lifetimeFreeUsed);
  const quotaReached = isProActive
    ? dailyUsedCount >= PRO_DAILY_AI_LIMIT
    : lifetimeFreeUsed >= FREE_LIFETIME_AI_LIMIT;

  const sendMessage = async (textOverride?: string, moodTag?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || loading || quotaReached) return;

    const userTurn: AiChatTurn = { role: 'user', text: prompt };
    const nextHistory = [...turns, userTurn];
    setTurns(nextHistory);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const res = await askMotivationSupportKurdish({
        prompt,
        history: nextHistory.slice(-8),
        userContext: {
          displayName,
          moodTag,
          age,
          streakDays,
        },
        dialect,
      });

      setTurns((prev) => [...prev, { role: 'assistant', text: res.text }]);
      setDailyUsedCount(getUsedAiQuota(effectiveUid, 'motivation_help'));
      setLifetimeFreeUsed(getLifetimeFreeAiUsed(effectiveUid));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500/10 via-slate-950/90 to-cyan-500/10 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <KurdFitLogoBadge size="xs" />
          <span className="w-9 h-9 rounded-xl bg-emerald-400/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
            <HeartHandshake className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-white flex flex-wrap items-center gap-2">
              <span>{tr('زیرەکی دەستکردی مۆتۆڤەیشن و یارمەتی', 'ژیریا دەستکرد یا مۆتۆڤەیشن و هاریکاریێ')}</span>
              {isProActive ? (
                <ProBadge compact />
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-extrabold">
                  {tr('٥ بێبەرامبەر / هەتاهەتایی', '٥ بێ بەرامبەر / هەتا هەتایە')}
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-300">
              {tr(
                'پشتگیریی دەروونی، هاندان و هەنگاوی سادە بۆ کاتە سەختەکان و گەڕانەوە بۆ سەر ڕێڕەو.',
                'پشتگیریا دەروونی، هاندان و پێنگاڤێن سادە بۆ دەمێن سەخت و زڤڕینەڤە بۆ سەر ڕێکێ.'
              )}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/95 border border-white/10 px-3 py-1.5 text-xs font-mono-num flex items-center gap-2 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
          {isProActive ? (
            <>
              <span className="text-slate-300 font-sans text-[11px]">
                {tr('ماوە بۆ ئەمڕۆ (PRO):', 'مای بۆ ئەڤرۆ (PRO):')}
              </span>
              <span className={`font-extrabold ${quotaReached ? 'text-rose-400' : 'text-emerald-300'}`}>
                {remainingDaily} / {PRO_DAILY_AI_LIMIT}
              </span>
            </>
          ) : (
            <>
              <span className="text-slate-300 font-sans text-[11px]">
                {tr('ماوەی بێبەرامبەر (هەتاهەتایی):', 'مایێ بێ بەرامبەر (هەتا هەتایە):')}
              </span>
              <span className={`font-extrabold ${quotaReached ? 'text-rose-400' : 'text-emerald-300'}`}>
                {remainingFree} / {FREE_LIFETIME_AI_LIMIT}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Quick support chips */}
      <div className="flex flex-wrap gap-2">
        {SUPPORT_PROMPTS.map((item) => (
          <button
            key={item.tag}
            type="button"
            disabled={loading || quotaReached}
            onClick={() => void sendMessage(tr(item.sorani, item.badini), item.tag)}
            className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-emerald-400/25 hover:border-emerald-400/60 text-[11px] font-bold text-emerald-200 transition-colors disabled:opacity-45"
          >
            {tr(item.labelSorani, item.labelBadini)}
          </button>
        ))}
      </div>

      {/* Chat turns */}
      <div
        ref={chatScrollRef}
        className="rounded-2xl bg-slate-950/85 border border-white/10 p-3.5 space-y-2.5 max-h-64 overflow-y-auto"
      >
        {turns.map((turn, idx) => (
          <div
            key={idx}
            className={`flex ${turn.role === 'user' ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                turn.role === 'user'
                  ? 'bg-emerald-400/15 border border-emerald-400/35 text-emerald-50'
                  : 'bg-slate-900 border border-white/10 text-slate-100'
              }`}
            >
              {turn.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-end">
            <div className="rounded-2xl bg-slate-900 border border-white/10 px-3.5 py-2 text-xs text-emerald-300 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{tr('ئامادەکردنی هاندان و ڕێنمایی...', 'ئامادەکرنا هاندان و ڕێنمایێ...')}</span>
            </div>
          </div>
        )}
      </div>

      {quotaReached ? (
        <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-xs text-rose-100 flex flex-wrap items-center justify-between gap-3 font-semibold">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-rose-300 shrink-0" />
            <span>
              {isProActive
                ? tr(
                    `سنووری ڕۆژانەی ${PRO_DAILY_AI_LIMIT} پرسیاری PROت بۆ ئەم زیرەکییە تەواو بوو. سبەینێ بە شێوەی خۆکار نوێ دەبێتەوە.`,
                    `سنۆرێ ڕۆژانە یێ ${PRO_DAILY_AI_LIMIT} پسیارێن PRO بۆ ڤێ ژیریا دەستکرد تەمام بوو. سوبەهی ب شێوەیێ خۆکار نوو دبیتەڤە.`
                  )
                : tr(
                    `هەموو ${FREE_LIFETIME_AI_LIMIT} پرسیارە بێبەرامبەرەکەت بۆ هەتاهەتایە بەکارهێناوە. بە کڕینی PRO ڕۆژانە ${PRO_DAILY_AI_LIMIT} پرسیار بکە!`,
                    `تە هەمی ${FREE_LIFETIME_AI_LIMIT} پسیارێن بێ بەرامبەر بۆ هەتا هەتایە بکارئینانە. ب کڕینا PRO ڕۆژانە ${PRO_DAILY_AI_LIMIT} پسیاران بکە!`
                  )}
            </span>
          </div>
          {!isProActive && (onOpenProUpgrade || onStartFreeTrial) && (
            <div className="flex flex-wrap items-center gap-2">
              {!trialUsed && onStartFreeTrial && (
                <button
                  type="button"
                  onClick={onStartFreeTrial}
                  className="px-3 py-1.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-[11px] whitespace-nowrap"
                >
                  {tr('٧ ڕۆژ بێبەرامبەر', '٧ ڕۆژ بێ بەرامبەر')}
                </button>
              )}
              {onOpenProUpgrade && (
                <button
                  type="button"
                  onClick={onOpenProUpgrade}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 whitespace-nowrap"
                >
                  <Crown className="w-3.5 h-3.5" />
                  {tr('کڕینی PRO (٣٠/ڕۆژ)', 'کڕینا PRO (٣٠/ڕۆژ)')}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            enterKeyHint="send"
            disabled={loading || quotaReached}
            placeholder={tr(
              'بڵێ چیت بەسەر هاتووە یان چ یارمەتییەکت دەوێت...',
              'بێژە چ ب سەرێ تە هاتیە یان چ هاریکاریەک تە دڤێت...'
            )}
            className="flex-1 min-w-0 rounded-xl bg-slate-900 border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={loading || quotaReached || !input.trim()}
            aria-label={tr('ناردن', 'هنارتن')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-45"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{tr('ناردن', 'هنارتن')}</span>
          </button>
        </form>
      )}
    </div>
  );
};
