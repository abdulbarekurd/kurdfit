import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Droplets,
  Dumbbell,
  Flame,
  Gamepad2,
  Hand,
  HeartHandshake,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { DailyLog, MascotStyle, NavTab } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { PandaActionMode, PandaHeroRig, PandaVariant } from './PandaHeroRig';

interface MascotCompanionProps {
  style: MascotStyle;
  onStyleChange: (style: MascotStyle) => void;
  onPoke: () => void;
  pokesCount: number;
  vipOutfit?: boolean;
  todayLog?: DailyLog;
  onQuickWater?: () => void;
  onQuickWorkout?: () => void;
  onNavigateTab?: (tab: NavTab) => void;
}

const POKE_LINES = [
  'ئەها! هەموو دەست و پەنجە و دەم و قاچم بۆ تۆ دەجوڵێنم، یەڵا پێکەوە یاری بکەین! 🐼',
  'بەنجەت لێدام! ١٠ سکوات یان +٢٥٠ مل ئاو، کامیان هەڵدەبژێریت پاڵەوان؟ 💪',
  'سەیری دەمامکە زەردەکەم بکە! لە پاندایەکی خڕیلەوە بووم بە پاڵەوانی کیتۆ! 🔥',
  'من لێرەم تا یارمەتیت بدەم: ئاو بخۆرەوە و کاربی سافی لە خوار ٢٥ گرام بهێڵەرەوە! 💧',
  'ئافەرین! هەر بەردەوام بە، من هەمیشە لە تەنیشتت دەمێنمەوە! ✨',
];

const MASCOT_WIDTH = 114;
const MASCOT_HEIGHT = 136;
const VIEWPORT_PADDING = 16;

export const MascotCompanion: React.FC<MascotCompanionProps> = ({
  style,
  onStyleChange,
  onPoke,
  pokesCount,
  vipOutfit = false,
  todayLog,
  onQuickWater,
  onQuickWorkout,
  onNavigateTab,
}) => {
  const { tr } = useTr();
  const prefersReducedMotion = useReducedMotion();
  const [hidden, setHidden] = useState(false);
  const [posX, setPosX] = useState(32);
  const [facingRight, setFacingRight] = useState(true);
  const [speech, setSpeech] = useState<string>('سڵاو پاڵەوان! کلیکم لەسەر بکە با یاری بکەین و یارمەتیت بدەم 🐼');
  const [showBubble, setShowBubble] = useState(true);
  const [isHopping, setIsHopping] = useState(false);
  const [playPanelOpen, setPlayPanelOpen] = useState(false);
  const [pandaForm, setPandaForm] = useState<PandaVariant>('after');
  const [actionMode, setActionMode] = useState<PandaActionMode>('walk');
  const [playScore, setPlayScore] = useState(0);
  const [squatReps, setSquatReps] = useState(0);
  const dirRef = useRef<1 | -1>(1);
  const lineIndexRef = useRef(0);

  useEffect(() => {
    const clampToViewport = (x: number) => {
      const maxX = Math.max(VIEWPORT_PADDING, window.innerWidth - MASCOT_WIDTH - VIEWPORT_PADDING);
      return Math.min(Math.max(VIEWPORT_PADDING, x), maxX);
    };

    setPosX((prev) => clampToViewport(prev));

    const handleResize = () => {
      setPosX((prev) => clampToViewport(prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || hidden || playPanelOpen) return;
    const interval = window.setInterval(() => {
      setPosX((prev) => {
        const maxX = Math.max(VIEWPORT_PADDING, window.innerWidth - MASCOT_WIDTH - VIEWPORT_PADDING);
        const step = actionMode === 'dance' ? 24 : 18;
        let next = prev + dirRef.current * step;
        if (next >= maxX) {
          next = maxX;
          dirRef.current = -1;
          setFacingRight(false);
        } else if (next <= VIEWPORT_PADDING) {
          next = VIEWPORT_PADDING;
          dirRef.current = 1;
          setFacingRight(true);
        }
        return next;
      });
    }, 850);

    return () => window.clearInterval(interval);
  }, [prefersReducedMotion, hidden, playPanelOpen, actionMode]);

  const smartHelperTip = useMemo(() => {
    if (!todayLog) {
      return 'ئەمڕۆ دەست پێبکە بە پەرداخێک ئاو و ژەمێکی کیتۆی پڕ پڕۆتین!';
    }
    if ((todayLog.waterMl || 0) === 0) {
      return 'هێشتا ئەمڕۆ هیچ ئاوێکت تۆمار نەکردووە! با بە پەرداخێک ئاو دەست پێبکەین 💧';
    }
    if ((todayLog.waterMl || 0) < 1800) {
      return `ئەمڕۆ ${todayLog.waterMl || 0} مل ئاوت تۆمار کردووە — تکایە پەرداخێکی تر ئاو بخۆرەوە 💧`;
    }
    if ((todayLog.netCarbs || 0) >= 20) {
      return `ئاگاداربە! کاربی سافیت گەیشتووەتە ${todayLog.netCarbs} گرام — ئەم ئێوارەیە تەنها سەوزەی سەوز و پڕۆتین بخۆ 🥑`;
    }
    if ((todayLog.workoutsCount || 0) === 0) {
      return 'کاتی جووڵەیە! با پێکەوە ١٠ سکوات یان ڕاهێنانێکی خێرا بکەین 💪';
    }
    return 'زۆر نایابیت! بەردەوام بە لەم ڕیتمە شاهانەیە 🔥';
  }, [todayLog]);

  const triggerBounce = (msg: string, mode?: PandaActionMode) => {
    if (mode) setActionMode(mode);
    setSpeech(msg);
    setShowBubble(true);
    setIsHopping(true);
    window.setTimeout(() => setIsHopping(false), 750);
  };

  const handleMascotPoke = () => {
    const line = POKE_LINES[lineIndexRef.current % POKE_LINES.length];
    lineIndexRef.current += 1;
    triggerBounce(line);
    onPoke();
  };

  const handleHighFive = () => {
    setPlayScore((s) => s + 10);
    triggerBounce('های فایڤ! +١٠ خاڵی یاریکردن و وزەی کیتۆ! 🙌🔥', 'dance');
    onPoke();
  };

  const handleFeedKeto = () => {
    setPlayScore((s) => s + 15);
    triggerBounce('ئم ممم! ئاڤۆکادۆ و چەوریی پاک، زۆر بەتام بوو! 🥑😋', 'eat');
  };

  const handleDoSquatTogether = () => {
    const nextReps = squatReps + 5;
    setSquatReps(nextReps);
    setPlayScore((s) => s + 20);
    triggerBounce(`ئافەرین! پێکەوە ${nextReps} سکواتمان تەواو کرد! 💪🔥`, 'workout');
    if (onQuickWorkout && nextReps % 10 === 0) {
      onQuickWorkout();
    }
  };

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="fixed bottom-20 left-4 z-40 px-3.5 py-2 rounded-xl bg-slate-900/95 border border-lime-400/50 text-xs font-bold text-lime-300 shadow-lg hover:bg-slate-800 transition-colors no-print"
      >
        {tr('پیشاندانی پاندای یارمەتیدەر', 'نیشاندانا پاندایێ هاریکار')}
      </button>
    );
  }

  const bubbleAlignRight = posX < 200;

  return (
    <>
      {playPanelOpen && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="fixed bottom-44 left-4 right-4 sm:right-auto sm:w-[375px] z-50 luxury-card rounded-3xl p-4 sm:p-5 border border-lime-400/50 shadow-2xl space-y-3.5 no-print max-h-[70vh] overflow-y-auto"
          dir="rtl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-lime-400" aria-hidden="true" />
              <div>
                <div className="text-sm font-extrabold text-white">{tr('هاوڕێ و یارمەتیدەرەکەت', 'هەڤال و هاریکارێ تە')}</div>
                <div className="text-[11px] text-amber-300 font-mono-num">
                  {tr('خاڵی یاری:', 'خالێن یاریێ:')} {playScore} · {tr('بەنجە:', 'تبل لێدان:')} {pokesCount}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPlayPanelOpen(false)}
              aria-label={tr('داخستن', 'گرتن')}
              className="p-1.5 rounded-lg bg-slate-900 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-2xl bg-slate-950/80 border border-cyan-400/30 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
              <HeartHandshake className="w-4 h-4" aria-hidden="true" />
              {tr('ئامۆژگاریی ڕاستەوخۆی پاندا بۆ تۆ:', 'شیرەتکاریا ڕاستەوخۆ یا پاندای بۆ تە:')}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{tr(smartHelperTip)}</p>
            {onQuickWater && (
              <button
                type="button"
                onClick={() => {
                  onQuickWater();
                  triggerBounce('نۆشت بێت! +٢٥٠ مل ئاو تۆمارکرا 💧', 'happy');
                }}
                className="w-full py-2 rounded-xl bg-cyan-400/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold hover:bg-cyan-400/30 transition-colors flex items-center justify-center gap-1.5"
              >
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                {tr('ئاو بخۆرەوە و تۆماری بکە (+٢٥٠ مل)', 'ئاڤێ ڤەخۆ و تۆمار بکە (+٢٥٠ مل)')}
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">{tr('جووڵاندنی هەموو جەستەی کارەکتەر:', 'لڤاندنا هەمی لەشێ کارەکتەری:')}</div>
            <div className="grid grid-cols-4 gap-1.5 text-[11px]">
              {[
                { id: 'workout', label: tr('ئاسن 💪', 'ئاسن 💪') },
                { id: 'dance', label: tr('سەما 🕺', 'سەما 🕺') },
                { id: 'eat', label: tr('کیتۆ 🥑', 'کیتۆ 🥑') },
                { id: 'walk', label: tr('پیاسە 🐾', 'گەڕیان 🐾') },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setStyleIfNeeded(style, onStyleChange);
                    setActionMode(m.id as PandaActionMode);
                    triggerBounce(`دۆخی جووڵە گۆڕدرا بۆ ${m.label}!`, m.id as PandaActionMode);
                  }}
                  className={`py-1.5 rounded-lg font-bold border transition-colors ${
                    actionMode === m.id
                      ? 'bg-lime-400 text-slate-950 border-lime-300'
                      : 'bg-slate-900 text-slate-300 border-white/10 hover:border-lime-400/40'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {style === 'panda' && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-300">{tr('شێوەی پاندا (پێش کیتۆ یان دوای جیم):', 'شێوێ پاندای (بەری کیتۆ یان پشتی جیمێ):')}</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setPandaForm('after');
                    triggerBounce('ئێستا! پاندای ماسولکەدار و بەهێزی جیم! 💪');
                  }}
                  className={`py-2 px-2 rounded-xl font-bold border ${
                    pandaForm === 'after'
                      ? 'bg-emerald-500/25 border-lime-400 text-lime-200'
                      : 'bg-slate-900 border-white/10 text-slate-400'
                  }`}
                >
                  {tr('دوای جیم و کیتۆ', 'پشتی جیم و کیتۆیێ')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPandaForm('before');
                    triggerBounce('پێش یاریی ئاسن و کیتۆ بووم! سەیرکە چۆن دەجووڵێم 🐼');
                  }}
                  className={`py-2 px-2 rounded-xl font-bold border ${
                    pandaForm === 'before'
                      ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                      : 'bg-slate-900 border-white/10 text-slate-400'
                  }`}
                >
                  {tr('پێش کیتۆ و ئاسن', 'بەری کیتۆ و ئاسنی')}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">{tr('یاری لەگەڵ کارەکتەر بکە:', 'یاریێ دگەل کارەکتەری بکە:')}</div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <button
                type="button"
                onClick={handleHighFive}
                className="p-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 font-bold hover:bg-amber-400/25 flex flex-col items-center gap-1"
              >
                <Hand className="w-4 h-4" aria-hidden="true" />
                {tr('های فایڤ', 'های فایڤ')}
              </button>
              <button
                type="button"
                onClick={handleDoSquatTogether}
                className="p-2 rounded-xl bg-lime-400/15 border border-lime-400/40 text-lime-200 font-bold hover:bg-lime-400/25 flex flex-col items-center gap-1"
              >
                <Dumbbell className="w-4 h-4" aria-hidden="true" />
                {tr('+٥ سکوات', '+٥ سکوات')}
              </button>
              <button
                type="button"
                onClick={handleFeedKeto}
                className="p-2 rounded-xl bg-emerald-400/15 border border-emerald-400/40 text-emerald-200 font-bold hover:bg-emerald-400/25 flex flex-col items-center gap-1"
              >
                <Flame className="w-4 h-4" aria-hidden="true" />
                {tr('ئاڤۆکادۆ', 'ئاڤۆکادۆ')}
              </button>
            </div>
          </div>

          {onNavigateTab && (
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  onNavigateTab('ai');
                  setPlayPanelOpen(false);
                }}
                className="py-2 px-3 rounded-xl bg-slate-900 border border-white/10 text-lime-300 font-bold hover:border-lime-400/50 flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {tr('یارمەتیدەری AI', 'هاریکارێ AI')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigateTab('foods');
                  setPlayPanelOpen(false);
                }}
                className="py-2 px-3 rounded-xl bg-slate-900 border border-white/10 text-cyan-300 font-bold hover:border-cyan-400/50 flex items-center justify-center gap-1.5"
              >
                <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
                {tr('خواردنە کیتۆکان', 'خوارنێن کیتۆ')}
              </button>
            </div>
          )}
        </motion.div>
      )}

      <div
        style={{
          left: `${posX}px`,
          bottom: '76px',
          width: `${MASCOT_WIDTH}px`,
          height: `${MASCOT_HEIGHT}px`,
        }}
        className="fixed z-40 select-none pointer-events-auto transition-[left] duration-700 ease-linear no-print"
        aria-live="polite"
      >
        {showBubble && !playPanelOpen && (
          <div
            style={{
              maxWidth: '240px',
              left: bubbleAlignRight ? '0px' : 'auto',
              right: bubbleAlignRight ? 'auto' : '0px',
            }}
            className="absolute -top-16 w-max rounded-xl bg-slate-900/95 border border-lime-400/45 px-3 py-2 text-xs font-medium text-slate-100 shadow-2xl backdrop-blur-md"
          >
            <p className="leading-snug">{tr(speech)}</p>
            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span>{tr('بەنجە:', 'تبل لێدان:')} {pokesCount}</span>
              <button
                type="button"
                onClick={() => setShowBubble(false)}
                className="text-slate-400 hover:text-white"
              >
                {tr('داخستن', 'گرتن')}
              </button>
            </div>
          </div>
        )}

        <div className="w-full h-full flex flex-col items-center justify-end">
          <motion.button
            type="button"
            onClick={handleMascotPoke}
            aria-label={tr('بەنجە لێدان و یاری لەگەڵ پاندای لەشجوانی', 'تبل لێدان و یاری دگەل پاندایێ لەشجوانیێ')}
            animate={
              prefersReducedMotion
                ? {}
                : {
                    y: isHopping ? -20 : actionMode === 'dance' ? [0, -8, 0] : [0, -4, 0],
                  }
            }
            transition={{
              duration: isHopping ? 0.25 : actionMode === 'dance' ? 0.45 : 0.72,
              repeat: isHopping ? 0 : Infinity,
            }}
            className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 rounded-2xl"
          >
            <div
              className={`w-26 h-26 rounded-2xl border flex items-center justify-center backdrop-blur-md p-1 ${
                vipOutfit
                  ? 'border-amber-400/80 bg-[#0A0803]/95 shadow-xl shadow-amber-400/30'
                  : 'border-lime-400/50 bg-[#0A0F18]/90 shadow-xl shadow-lime-400/20'
              }`}
              style={{
                transform: facingRight ? 'scaleX(1)' : 'scaleX(-1)',
              }}
            >
              {style === 'panda' && (
                <PandaHeroRig
                  variant={pandaForm}
                  actionMode={actionMode}
                  excited={isHopping}
                  vipOutfit={vipOutfit}
                  className="w-24 h-24"
                />
              )}

              {style === 'blob' && (
                <svg viewBox="0 0 120 120" className="w-22 h-22 overflow-visible" aria-hidden="true">
                  <g className="panda-leg-l">
                    <rect x="42" y="84" width="12" height="18" rx="6" fill="#65A30D" />
                  </g>
                  <g className="panda-leg-r">
                    <rect x="66" y="84" width="12" height="18" rx="6" fill="#65A30D" />
                  </g>
                  <g className="panda-arm-l">
                    <rect x="22" y="54" width="14" height="20" rx="7" fill="#A3E635" />
                  </g>
                  <g className="panda-arm-r">
                    <rect x="84" y="54" width="14" height="20" rx="7" fill="#A3E635" />
                  </g>
                  <g className="panda-torso">
                    <rect x="34" y="28" width="52" height="60" rx="26" fill="#84CC16" stroke="#0F172A" strokeWidth="2" />
                    <g className="panda-eye">
                      <circle cx="48" cy="52" r="4.2" fill="#0F172A" />
                      <circle cx="72" cy="52" r="4.2" fill="#0F172A" />
                    </g>
                    <path d="M50 65 Q60 72 70 65" stroke="#0F172A" strokeWidth="3" fill="none" strokeLinecap="round" />
                  </g>
                </svg>
              )}

              {style === 'tiger' && (
                <svg viewBox="0 0 120 120" className="w-22 h-22 overflow-visible" aria-hidden="true">
                  <g className="panda-leg-l">
                    <rect x="43" y="84" width="13" height="20" rx="6" fill="#EA580C" />
                  </g>
                  <g className="panda-leg-r">
                    <rect x="64" y="84" width="13" height="20" rx="6" fill="#EA580C" />
                  </g>
                  <g className="panda-arm-l">
                    <rect x="24" y="54" width="14" height="22" rx="7" fill="#FB923C" />
                  </g>
                  <g className="panda-arm-r">
                    <rect x="82" y="54" width="14" height="22" rx="7" fill="#FB923C" />
                  </g>
                  <g className="panda-torso">
                    <rect x="37" y="50" width="46" height="38" rx="16" fill="#F97316" />
                  </g>
                  <g className="panda-head">
                    <circle cx="41" cy="24" r="8" fill="#FB923C" />
                    <circle cx="79" cy="24" r="8" fill="#FB923C" />
                    <rect x="38" y="22" width="44" height="36" rx="16" fill="#FB923C" />
                    <path d="M44 30 L52 32 M68 32 L76 30" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
                    <g className="panda-eye">
                      <circle cx="50" cy="40" r="3.4" fill="#0F172A" />
                      <circle cx="70" cy="40" r="3.4" fill="#0F172A" />
                    </g>
                    <path d="M53 48 Q60 53 67 48" stroke="#0F172A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                  </g>
                </svg>
              )}
            </div>
          </motion.button>

          <div className="mt-1 flex items-center gap-1 bg-slate-950/95 border border-white/15 rounded-xl px-2 py-1 text-[10px] shadow-lg">
            <button
              type="button"
              onClick={() => setPlayPanelOpen((v) => !v)}
              className="text-amber-300 hover:text-amber-200 font-bold whitespace-nowrap"
            >
              {playPanelOpen ? tr('داخستن', 'گرتن') : tr('یاری و یارمەتی', 'یاری و هاریکاری')}
            </button>
            <span className="text-slate-600">·</span>
            <button
              type="button"
              onClick={() => {
                const order: MascotStyle[] = ['panda', 'blob', 'tiger'];
                const next = order[(order.indexOf(style) + 1) % order.length];
                onStyleChange(next);
              }}
              className="text-lime-300 hover:text-lime-200 whitespace-nowrap"
            >
              {tr('گۆڕین', 'گوهۆرین')}
            </button>
            <span className="text-slate-600">·</span>
            <button
              type="button"
              onClick={() => setHidden(true)}
              className="text-slate-400 hover:text-slate-200 whitespace-nowrap"
            >
              {tr('شاردنەوە', 'ڤەشارتن')}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

function setStyleIfNeeded(current: MascotStyle, onStyleChange: (s: MascotStyle) => void) {
  if (current !== 'panda') {
    onStyleChange('panda');
  }
}
