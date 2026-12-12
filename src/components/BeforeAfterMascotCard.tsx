import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Flame, Sparkles, Image as ImageIcon, Play } from 'lucide-react';
import { APP_MEDIA } from '../assets/media';
import { useTr } from '../context/DialectContext';
import { PandaHeroRig } from './PandaHeroRig';

const ANGRY_REACTION_SORANI = 'تۆ چ کارت بە من دایە؟ بۆ خۆت ئازابە وەکو من، خۆت ڕێک بخەوە!';
const ANGRY_REACTION_BADINI = 'تە چ کار ب من هەیە؟ بۆ خۆ زیرەک بە وەکی من، خۆ ڕێک بێخەڤە!';

interface BeforeAfterMascotCardProps {
  vipOutfit?: boolean;
}

export const BeforeAfterMascotCard: React.FC<BeforeAfterMascotCardProps> = ({ vipOutfit = false }) => {
  const { tr } = useTr();
  const [angryActive, setAngryActive] = useState(false);
  const [focusAfter, setFocusAfter] = useState(true);
  const [viewMode, setViewMode] = useState<'animated' | 'artwork'>('animated');
  const [afterBurst, setAfterBurst] = useState(false);
  const [beforeBurst, setBeforeBurst] = useState(false);

  const handleTapBefore = () => {
    setFocusAfter(false);
    setAngryActive(true);
    setBeforeBurst(true);
    window.setTimeout(() => setBeforeBurst(false), 900);
  };

  const handleTapAfter = () => {
    setFocusAfter(true);
    setAngryActive(true);
    setAfterBurst(true);
    window.setTimeout(() => setAfterBurst(false), 900);
  };

  return (
    <div className="luxury-card rounded-2xl p-5 border border-white/10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white">{tr('گۆڕانکاریی پێش و پاش', 'گوهۆرینا بەری و پشتی')}</h3>
          <p className="text-xs text-slate-400">
            {tr('پێش یاریی ئاسن و کیتۆ (١٥٠ کیلۆ) ← پاش کیتۆ و جیم (٦٠ کیلۆ)', 'بەری یاریا ئاسنی و کیتۆ (١٥٠ کیلۆ) ← پشتی کیتۆ و جیمێ (٦٠ کیلۆ)')}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('animated')}
            className={`px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors ${
              viewMode === 'animated'
                ? 'bg-lime-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {tr('ئەنیمەیشنی زیندوو', 'ئەنیمەیشنێ زیندی')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('artwork')}
            className={`px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors ${
              viewMode === 'artwork'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
            {tr('وێنەی ڕەسەن', 'وێنێ ڕەسەن')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 items-stretch">
        <motion.button
          type="button"
          onClick={handleTapBefore}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`text-right rounded-2xl overflow-hidden border transition-all bg-[#0B0F17] flex flex-col cursor-pointer focus-visible:ring-2 focus-visible:ring-orange-400 ${
            !focusAfter ? 'border-orange-400 shadow-lg shadow-orange-500/15' : 'border-white/10 opacity-90'
          }`}
        >
          <div className="aspect-square overflow-hidden bg-gradient-to-b from-slate-900 to-[#0B0F17] flex items-center justify-center p-3 relative">
            {viewMode === 'animated' ? (
              <motion.div
                animate={{ y: beforeBurst ? -12 : [0, -4, 0] }}
                transition={{ duration: beforeBurst ? 0.3 : 1.4, repeat: beforeBurst ? 0 : Infinity }}
                className="flex items-center justify-center w-full h-full"
              >
                <PandaHeroRig
                  variant="before"
                  actionMode={beforeBurst ? 'dance' : 'eat'}
                  excited={beforeBurst}
                  vipOutfit={vipOutfit}
                  className="w-32 h-36 sm:w-36 sm:h-40"
                />
              </motion.div>
            ) : (
              <motion.img
                src={APP_MEDIA.userPandaBefore}
                alt={tr('پێش یاریی ئاسن و کیتۆ - ١٥٠ کیلۆ', 'بەری یاریا ئاسنی و کیتۆ - ١٥٠ کیلۆ')}
                animate={{ y: [0, -5, 0], rotate: [-1, 1, -1] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full h-full object-contain drop-shadow-xl"
                referrerPolicy="no-referrer"
              />
            )}
          </div>
          <div className="p-3 border-t border-white/10 flex items-center justify-between text-xs bg-slate-950/80">
            <span className="text-slate-300 font-semibold">{tr('پێش ئاسن و کیتۆ', 'بەری ئاسن و کیتۆ')}</span>
            <span className="font-mono-num font-bold text-orange-400">١٥٠ کیلۆ</span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={handleTapAfter}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`text-right rounded-2xl overflow-hidden border transition-all bg-[#0B0F17] flex flex-col cursor-pointer focus-visible:ring-2 focus-visible:ring-lime-400 ${
            focusAfter ? 'border-lime-400 shadow-lg shadow-lime-500/20' : 'border-white/10 opacity-90'
          }`}
        >
          <div className="aspect-square overflow-hidden bg-gradient-to-b from-emerald-950/40 to-[#0B0F17] flex items-center justify-center p-3 relative">
            {viewMode === 'animated' ? (
              <motion.div
                animate={{ y: afterBurst ? -14 : [0, -5, 0] }}
                transition={{ duration: afterBurst ? 0.3 : 1.1, repeat: afterBurst ? 0 : Infinity }}
                className="flex items-center justify-center w-full h-full"
              >
                <PandaHeroRig
                  variant="after"
                  actionMode={afterBurst ? 'happy' : 'workout'}
                  excited={afterBurst}
                  vipOutfit={vipOutfit}
                  className="w-32 h-36 sm:w-36 sm:h-40"
                />
              </motion.div>
            ) : (
              <motion.img
                src={APP_MEDIA.userPandaAfter}
                alt={tr('پاش یاریی ئاسن و کیتۆ - ٦٠ کیلۆ و ماسولکەدار', 'پشتی یاریا ئاسنی و کیتۆ - ٦٠ کیلۆ و ماسولکەدار')}
                animate={{ y: [0, -6, 0], scale: [1, 1.03, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full h-full object-contain drop-shadow-xl"
                referrerPolicy="no-referrer"
              />
            )}
          </div>
          <div className="p-3 border-t border-white/10 flex items-center justify-between text-xs bg-slate-950/80">
            <span className="text-slate-200 font-bold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-lime-400" aria-hidden="true" />
              {tr('دوای کیتۆ و جیم', 'پشتی کیتۆ و جیمێ')}
            </span>
            <span className="font-mono-num font-bold text-lime-400">٦٠ کیلۆ</span>
          </div>
        </motion.button>
      </div>

      {angryActive && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl bg-orange-500/15 border border-orange-400/40 p-3.5 flex items-start gap-2.5 text-sm text-orange-200 font-semibold"
        >
          <Flame className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{tr(ANGRY_REACTION_SORANI, ANGRY_REACTION_BADINI)}</p>
        </motion.div>
      )}
    </div>
  );
};
