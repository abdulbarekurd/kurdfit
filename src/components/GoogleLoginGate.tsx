import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  Barcode,
  CalendarClock,
  Camera,
  CheckCircle2,
  ChefHat,
  Crown,
  Droplets,
  Dumbbell,
  Flame,
  Laptop,
  Lock,
  Monitor,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Timer,
  Trophy,
  Utensils,
  Wallet,
  Wifi,
} from 'lucide-react';
import { APP_MEDIA } from '../assets/media';
import { useTr } from '../context/DialectContext';
import { AnimatedImage } from './AnimatedImage';
import { PandaHeroRig } from './PandaHeroRig';
import { ThreeDPreLoginHero } from './ThreeDPreLoginHero';

interface GoogleLoginGateProps {
  onSignIn: () => void;
  loadingAuth: boolean;
  authError: string | null;
  connectionStatus: { ok: boolean; messageKu: string };
}

type DeviceTab = 'all' | 'mobile' | 'tablet' | 'desktop';
type AiDemoTab = 'photo' | 'fridge' | 'coach' | 'form';

export const GoogleLoginGate: React.FC<GoogleLoginGateProps> = ({
  onSignIn,
  loadingAuth,
  authError,
  connectionStatus,
}) => {
  const { dialect, setDialect, tr } = useTr();
  const [deviceTab, setDeviceTab] = useState<DeviceTab>('all');
  const [aiDemoTab, setAiDemoTab] = useState<AiDemoTab>('photo');

  const aiDemos: Record<
    AiDemoTab,
    { titleKu: string; howToKu: string; promptKu: string; replyKu: string; badgeKu: string }
  > = {
    photo: {
      titleKu: tr('وێنەگرتنی قاپی خواردن (Food Lens)', 'وێنەگرتنا سەحنێ خوارنێ (Food Lens)'),
      badgeKu: tr('وێنە بۆ ماکرۆ', 'وێنە بۆ ماکرۆ'),
      howToKu: tr(
        'تەنها وێنەی ژەمەکەت بگرە یان هەڵیبژێرە؛ زیرەکیی دەستکرد جۆری خواردن، کالۆری، چەوری، پڕۆتین و کاربی سافیت بۆ دەردەکات.',
        'بتنێ وێنێ دانێ خۆ بگرە یان هەلبژێرە؛ ژیریا دەستکرد جورێ خوارنێ، کالۆری، ڕوین، پرۆتین و کاربا سافی بۆ تە دەردئێخیت.'
      ),
      promptKu: tr('وێنەی قاپێک کەباب و سەوزە و ئاڤۆکادۆ نێردرا...', 'وێنێ سەحنەکێ کەباب و کەسکاتی و ئاڤۆکادۆ هاتە هنارتن...'),
      replyKu: tr(
        'شیکردنەوەی کوردفیت: ٥٤٠ کالۆری · پڕۆتین ٤٢گ · چەوری ٣٨گ · کاربی سافی ٤گ ✅ گونجاوە بۆ کیتۆ!',
        'شیکاریا کوردفیت: ٥٤٠ کالۆری · پرۆتین ٤٢گ · ڕوین ٣٨گ · کاربا سافی ٤گ ✅ گونجایە بۆ کیتۆ!'
      ),
    },
    fridge: {
      titleKu: tr('ژەم دروستکردن لە بەفرگرەکەت', 'دروستکرنا دانەکی ژ بەفرگەها تە'),
      badgeKu: tr('چێشتلێنەری زیرەک', 'شێفێ زیرەک'),
      howToKu: tr(
        'ئەو کەرەستانەی لە ماڵەوە هەتە بینووسە؛ ئەپەکە دەستبەجێ ڕەچەتەیەکی کوردیی بێ شەکر و بێ نانت بۆ دروست دەکات.',
        'ئەو کەرەستێن ل مال هەین بنڤیسە؛ ئەپ ئێکسەر وەسفەکا کوردی یا بێ شەکر و بێ نان بۆ تە دروست دکەت.'
      ),
      promptKu: tr(
        'لە بەفرگرەکەمدا تەنها هێلکە، پەنیر، سپێناخ و ڕۆنی زەیتوون هەیە.',
        'د بەفرگەها من دا بتنێ هێک، پەنیر، سپێناخ و ڕوینێ زەیتوونان هەیە.'
      ),
      replyKu: tr(
        'پێشنیار: ئۆملێتی سپێناخ و پەنیری کوردی بە کەرە — ٣٩٠ کالۆری و تەنها ٣ گرام کاربی سافی!',
        'پێشنیار: ئۆملێتا سپێناخێ و پەنیرێ کوردی ب نیڤشکی — ٣٩٠ کالۆری و بتنێ ٣ گرام کاربا سافی!'
      ),
    },
    coach: {
      titleKu: tr('ڕاهێنەری تایبەتی سۆرانی و بادینی', 'ڕاهێنەرێ تایبەتێ سۆرانی و بادینی'),
      badgeKu: tr('ڕاوێژی کەسی', 'شیرەتکاریا کەسی'),
      howToKu: tr(
        'بە سۆرانی یان بادینی پرسیار لەسەر وەستانی کێش، ڕۆژوو یان پلان بکە و وەڵامی زانستی و خێرا وەربگرە.',
        'ب سۆرانی یان بادینی پسیارێ ل سەر ڕاوەستانا سەنگی، ڕۆژی یان پلانی بکە و بەرسڤا زانستی و بلەز وەربگرە.'
      ),
      promptKu: tr('ماوەی هەفتەیەکە کێشم لە ٨٢ کیلۆ وەستاوە، چی بکەم؟', 'دەمێ حەفتیەکێ یە سەنگێ من ل ٨٢ کیلۆیان ڕاوەستیایە، چ بکەم؟'),
      replyKu: tr(
        'ئاو و خوێی سروشتی زیاد بکە، ٤٨ کاتژمێر کارب دابەزێنە بۆ ١٥گ و ٣٠ خولەک پیادەڕەوی بە گەدەی بەتاڵ بکە.',
        'ئاڤ و خوێیا سروشتی زێدە بکە، ٤٨ دەمژمێران کاربێ بینە خوار بۆ ١٥گ و ٣٠ خۆلەکان ب زکێ ڤالا ب پیا بڕێڤە بچە.'
      ),
    },
    form: {
      titleKu: tr('پشکنینی فۆرم و پلانی وەرزش', 'پشکنینا فۆرمی و پلانا وەرزشێ'),
      badgeKu: tr('مامۆستای جیم', 'مامۆستایێ جیمێ'),
      howToKu: tr(
        'ئاستی جیم و کێشەکانت پێ دەڵێیت و خشتەی سێت، دووبارەبوونەوە و ڕاستکردنەوەی جووڵەت بۆ دادەنێت.',
        'ئاستێ جیمێ و سەنگێن خۆ پێ دبێژی و خشتێ سێت، دووبارەبوون و ڕاستکرنا لڤینان بۆ تە دادەنێت.'
      ),
      promptKu: tr('پلانێکی ٤ ڕۆژەی ئاسنم دەوێت بۆ سنگ و پشت و قاچ.', 'من پلانەکا ٤ ڕۆژی یا جیمێ دڤێت بۆ سینگ و پشت و پێیان.'),
      replyKu: tr(
        'ڕۆژی ١: سنگ و سەرشان (٤×١٠) · ڕۆژی ٢: پشت و بایسێپس · ڕۆژی ٤: قاچ و سک (سکوات + دێدلیفت).',
        'ڕۆژا ١: سینگ و مل (٤×١٠) · ڕۆژا ٢: پشت و بایسێپس · ڕۆژا ٤: پێ و زک (سکوات + دێدلیفت).'
      ),
    },
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#05080F] text-slate-100 relative overflow-x-hidden pb-16"
    >
      {/* Animated Multi-Color Luxury Aurora Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-36 -right-36 w-[520px] h-[520px] rounded-full bg-lime-400/18 blur-3xl ambient-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 -left-40 w-[500px] h-[500px] rounded-full bg-cyan-400/15 blur-3xl ambient-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 right-1/3 w-[560px] h-[360px] rounded-full bg-emerald-400/12 blur-3xl ambient-glow"
      />

      {/* Royal Top Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05080F]/88 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src={APP_MEDIA.zindfitLogo}
              alt={tr('لۆگۆی کوردفیت', 'لۆگۆیا کوردفیت')}
              className="w-10 h-10 rounded-xl object-contain border border-white/15 bg-black p-0.5 shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="text-base sm:text-lg font-extrabold text-white whitespace-nowrap">
              {tr('کوردفیت (KurdFit) — کیتۆ، خۆراک و هێزی جەستە و دەروون', 'کوردفیت (KurdFit) — کیتۆ، خوارن و هێزا لەش و دەروونی')}
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold text-slate-300">
            <button type="button" onClick={() => scrollToSection('goggins-spotlight')} className="hover:text-orange-300 text-orange-300 font-bold transition-colors whitespace-nowrap">
              {tr('دۆخی دەیڤد گۆگینز', 'دۆخێ دەیڤد گۆگینز')}
            </button>
            <button type="button" onClick={() => scrollToSection('devices-guide')} className="hover:text-lime-300 transition-colors whitespace-nowrap">
              {tr('مۆبایل · تابلێت · کۆمپیوتەر', 'مۆبایل · تابلێت · کۆمپیوتەر')}
            </button>
            <button type="button" onClick={() => scrollToSection('how-it-works')} className="hover:text-lime-300 transition-colors whitespace-nowrap">
              {tr('چۆن کار دەکات؟', 'چاوا کار دکەت؟')}
            </button>
            <button type="button" onClick={() => scrollToSection('ai-guide')} className="hover:text-lime-300 transition-colors whitespace-nowrap">
              {tr('زیرەکی دەستکرد', 'ژیریا دەستکرد')}
            </button>
            <button type="button" onClick={() => scrollToSection('daily-plan-guide')} className="hover:text-lime-300 transition-colors whitespace-nowrap">
              {tr('پلانی ڕۆژانە', 'پلانا ڕۆژانە')}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex p-0.5 rounded-xl bg-slate-900 border border-white/15 text-[11px]">
              <button
                type="button"
                onClick={() => setDialect('sorani')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors ${
                  dialect === 'sorani' ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                سۆرانی
              </button>
              <button
                type="button"
                onClick={() => setDialect('badini')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors ${
                  dialect === 'badini' ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                بادینی
              </button>
            </div>

            <button
              type="button"
              onClick={onSignIn}
              disabled={loadingAuth}
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-lime-400 via-cyan-300 to-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm hover:brightness-105 transition-all flex items-center gap-2 whitespace-nowrap shrink-0 shadow-lg shadow-lime-400/20"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              {loadingAuth
                ? tr('چاوەڕوان بە...', 'چاڤەڕێ بە...')
                : tr('چوونەژوورەوە بە گۆگڵ', 'چوونا ژوور ب گۆگڵی')}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-16">
        {/* SECTION 1: ROYAL HERO & AUTH GATE */}
        <section className="grid lg:grid-cols-12 gap-6 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 luxury-card royal-shimmer rounded-3xl p-6 sm:p-10 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  {tr('ئەزموونێکی شاهانە لە کوردفیت بۆ سۆرانی و بادینی', 'سەربۆڕەکا شاهانە ل کوردفیت ب سۆرانی و بادینی')}
                </span>
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Wifi
                    className={`w-3.5 h-3.5 ${connectionStatus.ok ? 'text-lime-400' : 'text-rose-400'}`}
                    aria-hidden="true"
                  />
                  {tr(connectionStatus.messageKu)}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight luxury-gradient-text">
                {tr('کوردفیت: ڕێجیمی کیتۆ، خۆراک و هێزی بێسنووری جەستە و دەروون', 'کوردفیت: ڕێجیمێ کیتۆ، خوارن و هێزا بێ سنۆر یا لەش و دەروونی')}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {tr(
                  'بەخێربێیت بۆ کوردفیت (KurdFit)! تەنها ئەپێکی کیتۆ نییە، بەڵکو سیستەمێکی تەواوە بۆ توانەوەی چەوری، بنیاتنانی ماسولکە و «دۆخی دەیڤد گۆگینز» بە ١٠٠ تایبەتمەندیی ڕێکخراو، ڕاهێنانی ژماردنی جووڵە بە کامێرا، و بەراوردکردنی نهێنیی وێنەی پێش و پاش. هەموو ئەندامێکی نوێ ٧ ڕۆژی تاقیکردنەوەی خۆڕایی بۆ دەکرێتەوە!',
                  'بخێرهاتی بۆ کوردفیت (KurdFit)! بتنێ ئەپەکێ کیتۆ نینە، بەلکو سیستەمەکێ تەمامە بۆ حەلاندنا ڕوینی، ئاڤاکرنا ماسولکان و «دۆخێ دەیڤد گۆگینز» ب ١٠٠ تایبەتمەندیێن ڕێکخستی، ڕاهێنانا هەژمارتنا لڤینان ب کامێرایێ، و هەڤبەرکرنا نهێنی یا وێنێن بەری و پشتی. هەر ئەندامەکێ نوو ٧ ڕۆژێن جەرباندنا بێ بەرامبەر بۆ دهێنە ڤەکرن!'
                )}
              </p>

              <div className="grid sm:grid-cols-3 gap-3 pt-1">
                <div className="rounded-2xl bg-slate-950/75 border border-lime-400/25 p-3">
                  <div className="text-xl font-extrabold font-mono-num text-lime-400">١٠٠+</div>
                  <div className="text-xs text-slate-300 font-semibold mt-0.5">{tr('تایبەتمەندیی دۆخی دەیڤد گۆگینز', 'تایبەتمەندیێن دۆخێ دەیڤد گۆگینز')}</div>
                </div>
                <div className="rounded-2xl bg-slate-950/75 border border-cyan-400/25 p-3">
                  <div className="text-xl font-extrabold font-mono-num text-cyan-300">AI کامێرا</div>
                  <div className="text-xs text-slate-300 font-semibold mt-0.5">{tr('ژماردنی تەواوی جەستە و فۆرم', 'هەژمارتنا تەماما لەشی و فۆرمی')}</div>
                </div>
                <div className="rounded-2xl bg-slate-950/75 border border-emerald-400/25 p-3">
                  <div className="text-xl font-extrabold font-mono-num text-emerald-300">{tr('٧ ڕۆژ', '٧ ڕۆژ')}</div>
                  <div className="text-xs text-slate-300 font-semibold mt-0.5">{tr('تاقیکردنەوەی خۆڕایی + VIP', 'جەرباندنا بێ بەرامبەر + VIP')}</div>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-white/10">
              {authError && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 font-semibold">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={loadingAuth}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-lime-400 via-cyan-300 to-emerald-400 text-slate-950 font-extrabold text-base shadow-2xl shadow-lime-400/25 hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-3 disabled:opacity-60"
              >
                <Lock className="w-5 h-5" aria-hidden="true" />
                {loadingAuth
                  ? tr('چاوەڕوانی بەستنەوە بە هەژماری گۆگڵ بە...', 'چاڤەڕێیا گرێدانێ ب هەژمارا گۆگڵی بە...')
                  : tr('بەردەوامبە بە گۆگڵ (چوونەژوورەوە)', 'بەردەوامبە ب گۆگڵی (چوونا ژوور)')}
              </button>

              <p className="text-center text-xs text-slate-400">
                {tr(
                  'چوونەژوورەوە بە گۆگڵ پێویستە بۆ پاراستنی پڕۆفایل، پلانی ڕۆژانە، پێوانەی کێش، و هاوتاکردن لە نێوان مۆبایل و کۆمپیوتەر.',
                  'چوونا ژوور ب گۆگڵی پێدڤیە بۆ پاراستنا پرۆفایل، پلانا ڕۆژانە، پیڤانا سەنگی، و هەڤدەمکرن د ناڤبەرا مۆبایل و کۆمپیوتەری دا.'
                )}
              </p>
            </div>
          </motion.div>

          {/* Animated Dual-Character & Visual Showcase */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="luxury-card rounded-3xl p-5 flex-1 flex flex-col justify-between gap-4 bg-gradient-to-br from-slate-900/95 via-[#09111E] to-emerald-950/30">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-lime-300">{tr('هاوڕێی زیندووی پاندای کوردفیت', 'هەڤالێ زیندی یێ پاندایێ کوردفیت')}</span>
                <span className="text-amber-300 font-semibold">{tr('پێش و پاش کیتۆ و جیم', 'بەری و پشتی کیتۆ و جیمێ')}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center py-2">
                <div className="rounded-2xl bg-slate-950/75 border border-orange-400/30 p-3 flex flex-col items-center gap-2">
                  <div className="float-slow">
                    <PandaHeroRig variant="before" actionMode="eat" className="w-28 h-32" />
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-bold text-orange-300">{tr('پێش کیتۆ و ئاسن', 'بەری کیتۆ و ئاسنی')}</div>
                    <div className="text-[11px] text-slate-400 font-mono-num">١٥٠ کیلۆ</div>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-950/75 border border-lime-400/40 p-3 flex flex-col items-center gap-2">
                  <div className="float-slow">
                    <PandaHeroRig variant="after" actionMode="workout" className="w-28 h-32" />
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-bold text-lime-300">{tr('پاش کیتۆ و جیم', 'پشتی کیتۆ و جیمێ')}</div>
                    <div className="text-[11px] text-slate-400 font-mono-num">٦٠ کیلۆ · ماسولکەدار</div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-3.5 text-xs text-slate-300 leading-relaxed">
                {tr(
                  'لە ناو ئەپەکەدا ئەم پاندایە دەست و پەنجە و دەم و سەر و قاچەکانی دەجوڵێنێت، یاریت لەگەڵ دەکات، و ڕۆژانە ئاگادارت دەکاتەوە لە ئاو و ڕاهێنان و کیتۆ!',
                  'د ناڤ ئەپێ دا ئەڤ پاندایە دەست و تبل و دەڤ و سەر و پێیێن خۆ دجولینیت، یاریێ دگەل تە دکەت، و ڕۆژانە تە ئاگەهدار دکەت ژ ئاڤ و ڕاهێنان و کیتۆیێ!'
                )}
              </div>
            </div>

            <ThreeDPreLoginHero />
          </div>
        </section>

        {/* DEDICATED DAVID GOGGINS MODE SPOTLIGHT (BEFORE SIGN-IN) */}
        <section
          id="goggins-spotlight"
          className="rounded-3xl p-6 sm:p-8 border border-orange-500/40 bg-gradient-to-br from-[#0F0B0A] via-slate-950 to-[#140A07] shadow-2xl space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="text-xs font-extrabold text-orange-400 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-400" aria-hidden="true" />
                {tr('دۆخی دەیڤد گۆگینز لە کوردفیت — بەرنامەی خۆڕاگریی توند', 'دۆخێ دەیڤد گۆگینز د کوردفیت دا — بەرنامێ خۆڕاگرییا دژوار')}
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                {tr(
                  '١٠٠ تایبەتمەندیی ڕێکخراو، ڕاهێنان بە کامێرا، و بەراوردکردنی پێش و پاش',
                  '١٠٠ تایبەتمەندیێن ڕێکخستی، ڕاهێنان ب کامێرایێ، و هەڤبەرکرنا بەری و پشتی'
                )}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {tr(
                  'لەم مۆدیۆڵە تایبەتەدا، بەرنامەکە سەرەتا تەمەن، ئاست و ئامانجت دەپشکنێت و داوای وێنەی تەواوی جەستەی ڕۆژی یەکەم دەکات (بە پاراستنی تەواوی نهێنی تەنها بۆ خۆت)، پاشان ١٠٠ ئامرازی خۆڕاگری، کیتۆ، و ڕاهێنانی کامێرای تەواوی جەستەت بۆ دەکاتەوە.',
                  'د ڤێ مۆدیۆلا تایبەت دا، بەرنامە دەستپێکێ ژی، ئاست و ئارمانجا تە دپشکنیت و داخوازیا وێنێ تەمامێ لەشی یێ ڕۆژا ئێکێ دکەت (ب پاراستنا تەماما نهێنی بتنێ بۆ تە)، پاشی ١٠٠ ئامرازێن خۆڕاگریێ، کیتۆیێ و ڕاهێنانا کامێرایا تەماما لەشی بۆ تە ڤەدکەت.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              disabled={loadingAuth}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm hover:brightness-105 transition-all whitespace-nowrap shadow-lg shadow-orange-500/20"
            >
              {tr('بەردەوامبە بە گۆگڵ و ٧ ڕۆژی خۆڕایی وەربگرە ←', 'بەردەوامبە ب گۆگڵی و ٧ ڕۆژێن بێ بەرامبەر وەربگرە ←')}
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              {
                icon: ShieldCheck,
                color: 'text-orange-400',
                title: tr('١٠٠ تایبەتمەندیی دەروون و جەستە', '١٠٠ تایبەتمەندیێن دەروون و لەشی'),
                desc: tr(
                  'کۆکی جار، ئاوێنەی لێپرسینەوە، یاسای ٤٠٪، بەرنامەی ٣٠ ڕۆژە، ماکرۆی کیتۆ و شیکاریی تەواو بەپێی تەمەن.',
                  'کۆکی جار، خودیکا لێپرسینێ، یاسایێ ٤٠٪، بەرنامێ ٣٠ ڕۆژی، ماکرۆیا کیتۆ و شیکاریا تەمام ب پێی ژی.'
                ),
              },
              {
                icon: Camera,
                color: 'text-cyan-400',
                title: tr('ڕاهێنانی کامێرا و شوێنپێی جەستە', 'ڕاهێنانا کامێرا و شۆپپێگەڕا لەشی'),
                desc: tr(
                  'ژماردنی ڕاستەوخۆی شناو، سکوات، بەرپیز، پلانک و ٢٠ جووڵە بە هێڵکاریی جومگەکان و ئاگادارکردنەوەی دەنگی کوردی.',
                  'هەژمارتنا ڕاستەوخۆ یا شناڤ، سکوات، بەرپیز، پلانک و ٢٠ لڤینان ب هێلکاریا جومگان و ئاگەهداریا دەنگی یا کوردی.'
                ),
              },
              {
                icon: Activity,
                color: 'text-lime-400',
                title: tr('وێنەی پێش و پاش (تایبەت و پارێزراو)', 'وێنێ بەری و پشتی (تایبەت و پاراستی)'),
                desc: tr(
                  'وێنەی تەواوی جەستەی ڕۆژی یەکەم تەنها لە هەژماری تایبەتی خۆتدا هەڵدەگیرێت لەگەڵ سلایدەری بەراوردکردنی پێش و پاش.',
                  'وێنێ تەمامێ لەشی یێ ڕۆژا ئێکێ بتنێ د هەژمارا تایبەت یا تە دا دهێتە هەلگرتن دگەل سلایدەرێ هەڤبەرکرنا بەری و پشتی.'
                ),
              },
              {
                icon: Crown,
                color: 'text-amber-300',
                title: tr('٧ ڕۆژ خۆڕایی + پاکێج و کۆدی داشکاندن', '٧ ڕۆژ بێ بەرامبەر + پاکێج و کۆدێ داشکاندنێ'),
                desc: tr(
                  'تاقیکردنەوەی ٧ ڕۆژی بێ بەرامبەر پاشان بەشداریکردن بە کۆدی داشکاندن و بینینی نرخی کۆتایی ڕاستەوخۆ.',
                  'جەرباندنا ٧ ڕۆژی بێ بەرامبەر پاشی بەشداریکرن ب کۆدێ داشکاندنێ و دیتنا بهایا دوماهیێ ڕاستەوخۆ.'
                ),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl bg-slate-900/80 border border-white/10 p-4 space-y-2">
                  <Icon className={`w-5 h-5 ${item.color}`} aria-hidden="true" />
                  <h3 className="font-extrabold text-white text-sm">{item.title}</h3>
                  <p className="text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ISOLATED GOLD-COATED PRO PREVIEW SHOWCASE (ONLY THIS SECTION IS GOLD PRE-LOGIN) */}
        <section id="pro-gold-showcase" className="pro-gold-coat royal-shimmer rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-2xl overflow-hidden border-2 border-amber-400/70 shadow-2xl shadow-amber-500/20 bg-black">
                <img
                  src={APP_MEDIA.proVipShowcase}
                  alt={tr('وێنەی وەشانی شاهانەی کوردفیت پڕۆ', 'وێنێ وەشانا شاهانە یا کوردفیت پرۆ')}
                  className="w-full h-56 sm:h-64 object-cover"
                />
              </div>
              <div className="rounded-2xl bg-black/80 border border-amber-400/40 p-3.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {tr('پارەدانی فەرمیی ئێستا: تەنها FIB', 'پارەدانا فەرمی یا نوکە: بتنێ FIB')}
                </span>
                <span className="font-mono-num font-extrabold text-amber-200" dir="ltr">07517674074</span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                  <Crown className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  {tr('وەشانی شاهانەی کوردفیت VIP پڕۆ (Gold & Obsidian)', 'وەشانا شاهانە یا کوردفیت VIP پرۆ (Gold & Obsidian)')}
                </span>
                <span className="text-[11px] font-bold text-amber-200/90">
                  {tr('تەنها لە کاتی کڕینی پڕۆ هەموو ئەپەکە دەبێتە گۆڵد و ڕەش', 'بتنێ دەمێ کڕینا پرۆ هەمی ئەپ دبیتە گۆڵد و ڕەش')}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold pro-gold-title leading-snug">
                {tr(
                  'تایبەتمەندییە شاهانەکانی وەشانی پڕۆ ببینە پێش چوونەژوورەوە',
                  'تایبەتمەندیێن شاهانە یێن وەشانا پرۆ ببینە بەری چوونا ژوور'
                )}
              </h2>

              <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  tr('ڕووکاری تەواوی گۆڵد و ڕەش (24K Gold CSS) + جلی شاهانەی پاندا', 'ڕووکارێ تەمامێ گۆڵد و ڕەش (24K Gold CSS) + جلکێن شاهانە یێن پاندای'),
                  tr('چاتی بێسنوور لەگەڵ زیرەکی دەستکرد و خوێندنەوەی قاپی خواردن', 'چاتێ بێ سنۆر دگەل ژیریا دەستکرد و خویندنا سەحنێ خوارنێ'),
                  tr('تۆماری مێژوویی کیتۆن و شەکری خوێن لەسەر هێڵی کات', 'تۆمارا مێژوویی یا کیتۆن و شەکرێ ل سەر هێلا دەمێ'),
                  tr('سووڕی ڕاهێنانی Deload / Total Volume و ڕاپۆڕتی چاپکراوی PDF', 'سووڕێ ڕاهێنانا Deload / Total Volume و ڕاپۆرتا چاپکری یا PDF'),
                  tr('لیستی کڕینی مارکێت بەپێی پلان و پێوانەکانی جەستە (Split View)', 'لیستا کڕینا مارکێتێ ب پلان و پیڤانێن لەشی (Split View)'),
                  tr('شاردنەوەی داتای پڕۆفایل لە ئەندامان + نیشانەی VIP + کارکردن ئۆفلاین', 'ڤەشارتنا داتایێن پرۆفایلی ژ ئەندامان + نیشانا VIP + کارکرنا ئۆفلاین'),
                ].map((feat) => (
                  <div
                    key={feat}
                    className="rounded-xl bg-black/75 border border-amber-400/35 px-3 py-2.5 flex items-start gap-2 text-amber-100"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="leading-relaxed">{feat}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-amber-200/85">
                  {tr(
                    'بەمزوانە هەموو ڕێگاکانی پارەدان لە کوردفیت بەردەست دەبێت · ئێستا لە ڕێگەی FIB چالاک دەکرێت.',
                    'ب نێزیکی هەمی ڕێکێن پارەدانێ د کوردفیت دا دێ بەردەست بن · نوکە ب ڕێیا FIB دهێتە چالاککرن.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={loadingAuth}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-400/25 hover:brightness-105 transition-all whitespace-nowrap"
                >
                  {tr('چوونەژوورەوە و کڕینی پڕۆ ←', 'چوونا ژوور و کڕینا پرۆ ←')}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: MULTI-DEVICE EXPERIENCE (MOBILE, TABLET, DESKTOP) */}
        <section id="devices-guide" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-cyan-300">{tr('دیزاینی گونجاو بۆ هەموو شاشەیەک', 'دیزاینا گونجای بۆ هەمی شاشان')}</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {tr('لەسەر مۆبایل، تابلێت و کۆمپیوتەر چۆن دەردەکەوێت و چۆن کار دەکات؟', 'ل سەر مۆبایل، تابلێت و کۆمپیوتەری چاوا دەردکەڤیت و چاوا کار دکەت؟')}
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-white/10 text-xs">
              {[
                { id: 'all', label: tr('هەموویان پێکەوە', 'هەمیان پێکڤە'), icon: Sparkles },
                { id: 'mobile', label: tr('مۆبایل', 'مۆبایل'), icon: Smartphone },
                { id: 'tablet', label: tr('تابلێت', 'تابلێت'), icon: Tablet },
                { id: 'desktop', label: tr('کۆمپیوتەر', 'کۆمپیوتەر'), icon: Laptop },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDeviceTab(t.id as DeviceTab)}
                    className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-colors ${
                      deviceTab === t.id
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6 items-stretch">
            {(deviceTab === 'all' || deviceTab === 'mobile') && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className={`luxury-card rounded-3xl p-6 flex flex-col justify-between gap-5 ${
                  deviceTab === 'mobile' ? 'lg:col-span-3 max-w-2xl mx-auto w-full' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-lime-400 font-bold text-sm">
                    <Smartphone className="w-5 h-5" aria-hidden="true" />
                    {tr('لەسەر مۆبایل (بە یەک دەست لە جیم و بازاڕ)', 'ل سەر مۆبایلی (ب ئێک دەست د جیم و بازاڕی دا)')}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr('مینیۆی خوارەوەی خێرا، کلیکێک بۆ زیادکردنی ئاو و ژەمی کیتۆ، سکانکردنی بارکۆدی مارکێت بە کامێرای مۆبایل، و پاندای جووڵاو لە گۆشەی خوارەوە بۆ یاریکردن و یارمەتی.')}
                  </p>
                </div>

                <div className="mx-auto w-60 rounded-[2rem] border-4 border-slate-700 bg-[#070B13] p-3 shadow-2xl space-y-2.5">
                  <div className="w-16 h-1.5 rounded-full bg-slate-700 mx-auto" />
                  <div className="rounded-xl bg-gradient-to-r from-lime-400/20 to-cyan-400/20 border border-lime-400/30 p-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-lime-300 font-bold">{tr('کاربی ئەمڕۆ', 'کاربا ئەڤرۆ')}</div>
                      <div className="text-sm font-extrabold font-mono-num text-white">١٤ / ٢٥ {tr('گرام', 'گرام')}</div>
                    </div>
                    <Flame className="w-5 h-5 text-lime-400" aria-hidden="true" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-slate-900 p-2 text-[10px] border border-white/10">
                      <div className="text-slate-400">{tr('ئاو', 'ئاڤ')}</div>
                      <div className="font-bold text-cyan-300 font-mono-num">٢,١٠٠ مل</div>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2 text-[10px] border border-white/10">
                      <div className="text-slate-400">{tr('کیتۆن', 'کیتۆن')}</div>
                      <div className="font-bold text-amber-300 font-mono-num">١.٨ م.مۆل</div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2 flex items-center justify-between text-[10px]">
                    <span className="text-white font-bold">{tr('سکانەری بارکۆد و AI', 'سکانەرێ بارکۆدی و AI')}</span>
                    <Barcode className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  </div>
                  <div className="pt-1 border-t border-white/10 flex items-center justify-around text-[9px] text-slate-400">
                    <span className="text-lime-400 font-bold">{tr('داشبۆرد', 'داشبۆرد')}</span>
                    <span>{tr('پلان', 'پلان')}</span>
                    <span>AI</span>
                    <span>{tr('خواردن', 'خوارن')}</span>
                    <span>{tr('جیم', 'جیم')}</span>
                  </div>
                </div>
              </motion.div>
            )}

            {(deviceTab === 'all' || deviceTab === 'tablet') && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className={`luxury-card rounded-3xl p-6 flex flex-col justify-between gap-5 ${
                  deviceTab === 'tablet' ? 'lg:col-span-3 max-w-3xl mx-auto w-full' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                    <Tablet className="w-5 h-5" aria-hidden="true" />
                    {tr('لەسەر تابلێت (دوو ستوونی هاوتەریب بۆ چێشتخانە و جیم)', 'ل سەر تابلێتی (دوو ستوینێن هەڤتەریب بۆ متبەخێ و جیمێ)')}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr('لەسەر ئایپاد و تابلێت دەتوانیت لە لایەک ڕەچەتەی کیتۆ و ڤیدیۆی ڕاهێنان ببینیت و لە لایەکەی تر کاتژمێری ڕۆژوو، نەخشەی ماسولکەی سێ ڕەهەندی، و خشتەی سێتەکان تۆمار بکەیت.')}
                  </p>
                </div>

                <div className="mx-auto w-full max-w-xs rounded-2xl border-4 border-slate-700 bg-[#070B13] p-3 shadow-2xl space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] border-b border-white/10 pb-1.5">
                    <span className="font-bold text-amber-300">{tr('ستۆدیۆی تابلێتی کوردفیت', 'ستۆدیۆیا تابلێتا کوردفیت')}</span>
                    <span className="text-lime-400 font-mono-num">{tr('١٦:٨ ڕۆژوو', '١٦:٨ ڕۆژی')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-slate-900 p-2.5 border border-cyan-400/25 space-y-1">
                      <div className="text-[10px] font-bold text-cyan-300">{tr('پلانی خواردن', 'پلانا خوارنێ')}</div>
                      <div className="text-[9px] text-slate-300">{tr('کەباب + ئاڤۆکادۆ', 'کەباب + ئاڤۆکادۆ')}</div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full w-3/4 bg-lime-400" />
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-900 p-2.5 border border-amber-400/25 space-y-1">
                      <div className="text-[10px] font-bold text-amber-300">{tr('نەخشەی ماسولکە', 'نەخشێ ماسولکان')}</div>
                      <div className="text-[9px] text-slate-300">{tr('سنگ و سەرشان · 4K', 'سینگ و مل · 4K')}</div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full w-4/5 bg-amber-400" />
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950 p-2 border border-white/10 flex items-center justify-between text-[10px]">
                    <span className="text-slate-300">{tr('چاتی ڕاستەوخۆی زیرەکی دەستکرد', 'چاتێ ڕاستەوخۆ یێ ژیریا دەستکرد')}</span>
                    <Sparkles className="w-3.5 h-3.5 text-lime-400" aria-hidden="true" />
                  </div>
                </div>
              </motion.div>
            )}

            {(deviceTab === 'all' || deviceTab === 'desktop') && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className={`luxury-card rounded-3xl p-6 flex flex-col justify-between gap-5 ${
                  deviceTab === 'desktop' ? 'lg:col-span-3 max-w-4xl mx-auto w-full' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                    <Monitor className="w-5 h-5" aria-hidden="true" />
                    {tr('لەسەر کۆمپیوتەر (پانێڵی تەواوی پرۆفیشناڵ و شیکاری)', 'ل سەر کۆمپیوتەری (پانێلا تەماما پرۆفیشناڵ و شیکاری)')}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr('لەسەر لاپتۆپ و شاشەی گەورەدا هەموو ١٠ بەشە شاهانەکە، گرافیکی شیکاریی هەفتانە، بازنەی ماکرۆکان، پلاندانەری هەفتانە، و پانێڵی ٤٠ تایبەتمەندیی VIP بە یەک نیگا دەبینیت.')}
                  </p>
                </div>

                <div className="mx-auto w-full rounded-xl border-2 border-slate-700 bg-[#070B13] p-3 shadow-2xl space-y-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-rose-400" />
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span className="w-2 h-2 rounded-full bg-lime-400" />
                    </div>
                    <span className="text-[10px] text-slate-300 font-bold">{tr('پانێڵی جێبەجێکاری کوردفیت 4K', 'پانێلا جێبەجێکارا کوردفیت 4K')}</span>
                  </div>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-4 rounded-lg bg-slate-900 p-2 border border-white/10 space-y-1 text-[9px]">
                      <div className="text-lime-400 font-bold">{tr('داشبۆرد', 'داشبۆرد')}</div>
                      <div className="text-slate-400">{tr('پلاندانەر', 'پلاندانەر')}</div>
                      <div className="text-slate-400">{tr('شیکاری و ڕاپۆرت', 'شیکاری و ڕاپۆرت')}</div>
                      <div className="text-slate-400">{tr('ستۆدیۆی VIP', 'ستۆدیۆیا VIP')}</div>
                    </div>
                    <div className="col-span-8 space-y-1.5">
                      <div className="grid grid-cols-3 gap-1.5 text-[9px] font-mono-num">
                        <div className="rounded bg-lime-400/15 p-1.5 text-lime-300 font-bold">١,٨٥٠ {tr('کالۆری', 'کالۆری')}</div>
                        <div className="rounded bg-cyan-400/15 p-1.5 text-cyan-300 font-bold">١٤٠گ {tr('پڕۆتین', 'پرۆتین')}</div>
                        <div className="rounded bg-amber-400/15 p-1.5 text-amber-300 font-bold">{tr('VIP چالاکە', 'VIP چالاکە')}</div>
                      </div>
                      <div className="rounded-lg bg-slate-900/90 p-2 border border-white/10 flex items-center justify-between text-[9px]">
                        <span className="text-slate-300">{tr('ڕاپۆرتی کێش و کیتۆسیس', 'ڕاپۆرتا سەنگی و کیتۆسیسێ')}</span>
                        <Activity className="w-4 h-4 text-lime-400" aria-hidden="true" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </section>

        {/* SECTION 3: STEP-BY-STEP HOW IT WORKS */}
        <section id="how-it-works" className="space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-lime-400">{tr('ڕێنمایی هەنگاو بە هەنگاو', 'ڕێنیشاندەرێ پێنگاڤ ب پێنگاڤ')}</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              {tr('کوردفیت چۆن کار دەکات و چیت لەگەڵە؟', 'کوردفیت چاوا کار دکەت و چ دگەل تەیە؟')}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                step: '١',
                icon: ShieldCheck,
                color: 'text-lime-400',
                title: tr('چوونەژوورەوە و پاراستنی هەژمار'),
                desc: tr('بە هەژماری گۆگڵ دەچیتە ژوورەوە و هەموو زانیاری و پلانەکانت ڕاستەوخۆ لە داتابەیسی هاوبەشدا بە پارێزراوی پاشەکەوت دەبن.'),
              },
              {
                step: '٢',
                icon: Activity,
                color: 'text-cyan-300',
                title: tr('پێوانە و دیاریکردنی ئامانج'),
                desc: tr('کێش، باڵا، تەمەن و ئامانج (دابەزینی چەوری بە کیتۆ یان زیادکردنی ماسولکە) دیاری دەکەیت و ئەپەکە کالۆری و ماکرۆت بۆ هەژمار دەکات.'),
              },
              {
                step: '٣',
                icon: Utensils,
                color: 'text-amber-300',
                title: tr('٢٨٠+ خواردنی کوردی و بارکۆد'),
                desc: tr('لە دۆڵمە و کەبابەوە تا قیمە و ترخێنە — بزانە کام خواردنە کیتۆیە و بە یەک کلیک بیخەرە ناو ڕۆژنامەی خواردنەکەت.'),
              },
              {
                step: '٤',
                icon: Sparkles,
                color: 'text-fuchsia-300',
                title: tr('یارمەتیدەری زیرەکی دەستکرد'),
                desc: tr('وێنەی قاپەکەت بگرە، یان بە سۆرانی و بادینی پرسیار بکە بۆ ئەوەی پلان و وەرزشی تایبەت بە خۆتت بۆ دروست بکات.'),
              },
              {
                step: '٥',
                icon: Timer,
                color: 'text-orange-300',
                title: tr('ڕۆژووی ١٦:٨، جیم و ئەلیکترۆلایت'),
                desc: tr('تایمەری ڕۆژووی پچڕپچڕ، حیسابکەری 1RM بۆ ئاسن، نەخشەی ٣ ڕەهەندیی ماسولکە و ئاگادارکەرەوەی ئاو و مەگنیسیۆم.'),
              },
              {
                step: '٦',
                icon: Trophy,
                color: 'text-emerald-300',
                title: tr('هاوڕێی پاندا و کێبڕکێی XP'),
                desc: tr('لەگەڵ پاندای ئەنیمەیشن یاری و سکوات بکە، خاڵی XP کۆبکەرەوە، لەگەڵ ئەندامانی تر لە خشتەی پاڵەواناندا پێشبڕکێ بکە!'),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="luxury-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-xl bg-slate-900 border border-white/15 flex items-center justify-center font-mono-num font-extrabold text-sm text-white">
                      {item.step}
                    </span>
                    <Icon className={`w-5 h-5 ${item.color}`} aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: HOW TO USE AI INTERACTIVE SHOWCASE */}
        <section id="ai-guide" className="luxury-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-fuchsia-300">{tr('هێزی زیرەکی دەستکرد بە زمانی کوردی', 'هێزا ژیریا دەستکرد ب زمانێ کوردی')}</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {tr('چۆن زیرەکی دەستکرد (AI) لە ناو ئەپەکەدا بەکاربهێنیت؟', 'چاوا ژیریا دەستکرد (AI) د ناڤ ئەپێ دا بکاربینی؟')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs hover:bg-lime-300 transition-colors"
            >
              {tr('تاقیکردنەوە لە ناو ئەپ', 'جەرباندن د ناڤ ئەپێ دا')}
            </button>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 grid grid-cols-1 gap-2.5">
              {(Object.keys(aiDemos) as AiDemoTab[]).map((key) => {
                const demo = aiDemos[key];
                const active = aiDemoTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAiDemoTab(key)}
                    className={`text-right rounded-2xl p-4 border transition-all flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-gradient-to-r from-lime-400/20 to-cyan-400/15 border-lime-400 text-white'
                        : 'bg-slate-950/75 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{demo.titleKu}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{demo.badgeKu}</div>
                    </div>
                    <ArrowLeft className="w-4 h-4 shrink-0 text-lime-300" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-slate-950/90 border border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  {aiDemoTab === 'photo' && <Camera className="w-4 h-4" aria-hidden="true" />}
                  {aiDemoTab === 'fridge' && <ChefHat className="w-4 h-4" aria-hidden="true" />}
                  {aiDemoTab === 'coach' && <Sparkles className="w-4 h-4" aria-hidden="true" />}
                  {aiDemoTab === 'form' && <Dumbbell className="w-4 h-4" aria-hidden="true" />}
                  <span>{tr('چۆنیەتی کارکردن:', 'چاوانیا کارکرنێ:')}</span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{aiDemos[aiDemoTab].howToKu}</p>
              </div>

              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="rounded-xl bg-slate-900 border border-white/10 p-3 text-xs text-slate-300">
                  <span className="text-amber-300 font-bold">{tr('پرسیار یان کرداری تۆ: ', 'پسیار یان کریارا تە: ')}</span>
                  {aiDemos[aiDemoTab].promptKu}
                </div>
                <div className="rounded-xl bg-lime-400/10 border border-lime-400/35 p-3.5 text-xs text-lime-100 leading-relaxed font-medium">
                  <span className="text-lime-400 font-bold">{tr('وەڵامی یارمەتیدەرەکەت: ', 'بەرسڤا هاریکارێ تە: ')}</span>
                  {aiDemos[aiDemoTab].replyKu}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: HOW TO BUILD A DAILY PLAN */}
        <section id="daily-plan-guide" className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 luxury-card rounded-3xl p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <CalendarClock className="w-4 h-4" aria-hidden="true" />
                {tr('پلاندانەری زیرەکی ڕۆژانە و هەفتانە', 'پلاندانەرێ زیرەکێ ڕۆژانە و حەفتیانە')}
              </div>
              <h2 className="text-2xl font-extrabold text-white">
                {tr('چۆن پلانی ڕۆژانەت بە چەند چرکەیەک دادەنێیت؟', 'چاوا پلانا ڕۆژانە ب چەند چرکەیان دادەنێی؟')}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {tr('لە ناو بەشی «پلاندانەری ڕۆژانە» و «ستۆدیۆی VIP»دا، تەنها کێش و ئامانجت دەستکاری دەکەیت؛ سیستەمەکە بە شێوەیەکی ئۆتۆماتیکی کالۆری، پڕۆتین، چەوری، ئاو و کاتەکانی ڕۆژوو و ڕاهێنانت بۆ ڕێکدەخات و بە خاڵی XP پاداشتت دەکات.')}
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                tr('١. کێش و باڵا و ئامانجت بنووسە (کیتۆ / ماسولکە)'),
                tr('٢. سیستەمەکە ڕێژەی ڕۆژانەت (بۆ نموونە ١,٨٥٠ کالۆری و ٢٥گ کارب) دەردەهێنێت'),
                tr('٣. خشتەی کاتژمێر بە کاتژمێری ئەمڕۆت بە نیشانەی تەواوکردن (✓) چاودێری بکە'),
                tr('٤. لیستی کڕینی مارکێت بە شێوەی ئۆتۆماتیکی لە پلانی هەفتانەکەت دروست بکە!'),
              ].map((line) => (
                <div key={line} className="flex items-start gap-2 text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 luxury-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{tr('نموونەی پلانی ڕۆژانەی ناو کوردفیت', 'نموونەیا پلانا ڕۆژانە یا ناڤ کوردفیت')}</h3>
              <span className="text-xs font-mono-num text-cyan-300 font-bold">{tr('سیستەمی ١٦:٨ کیتۆ', 'سیستەمێ ١٦:٨ کیتۆ')}</span>
            </div>

            <div className="space-y-2.5">
              {[
                { time: tr('٠٧:٣٠ بەیانی'), title: tr('پەرداخێک ئاو + خوێی هیمالایا و لیمۆ'), meta: tr('ڕێگری لە کیتۆ فلو · ٠ کالۆری'), accent: 'border-cyan-400/35' },
                { time: tr('١٢:٠٠ نیوەڕۆ'), title: tr('ژەمی یەکەم: ٣ هێلکەی کوردی + پەنیر + ئاڤۆکادۆ'), meta: tr('٥١٠ کالۆری · ٣گ کاربی سافی'), accent: 'border-lime-400/35' },
                { time: tr('٠٥:٠٠ ئێوارە'), title: tr('ڕاهێنانی هێز لە جیم + فێرکاریی 4K و تایمەر'), meta: tr('سووتاندنی ٤٢٠ کالۆری · +٢٥ XP'), accent: 'border-amber-400/35' },
                { time: tr('٠٧:٣٠ ئێوارە'), title: tr('ژەمی سەرەکی: کەبابی بەرخ بێ نان + سەوزە'), meta: tr('٦٢٠ کالۆری · ٤گ کاربی سافی'), accent: 'border-emerald-400/35' },
                { time: tr('١٠:٣٠ شەو'), title: tr('مەگنیسیۆم + تۆمارکردنی خەو و کیتۆن و ئاو'), meta: tr('ئامادەکاری بۆ خەوی قووڵ'), accent: 'border-fuchsia-400/35' },
              ].map((slot) => (
                <div
                  key={slot.time}
                  className={`rounded-2xl bg-slate-950/80 border ${slot.accent} p-3.5 flex flex-wrap items-center justify-between gap-2`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-xs font-bold text-amber-300 min-w-[85px]">{slot.time}</span>
                    <span className="text-xs sm:text-sm font-bold text-white">{slot.title}</span>
                  </div>
                  <span className="text-[11px] text-slate-400">{slot.meta}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: EVERYTHING INSIDE THE APP + PAYMENT + FINAL CTA */}
        <section id="everything-inside" className="space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-amber-300">{tr('دەیان بەش و تایبەتمەندیی شاهانە لە ناوەوە', 'دەهان پشک و تایبەتمەندیێن شاهانە ژ ناڤدا')}</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              {tr('هەموو ئەو بەشە پڕۆفیشناڵانەی دوای چوونەژوورەوە بۆت دەکرێنەوە', 'هەمی ئەو پشکێن پڕۆفیشناڵ یێن پشتی چوونا ژوور بۆ تە دهێنە ڤەکرن')}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: CalendarClock, title: tr('پلاندانەری ڕۆژانە و BMR'), desc: tr('حیسابکردنی ووردی پێداویستی و چێکلیستی کاتژمێری') },
              { icon: Activity, title: tr('شیکاری و ڕاپۆرتی گرافیکی'), desc: tr('بازنەی ماکرۆ و کێشی هەفتانە و ڕاپۆرتی پرینت') },
              { icon: Crown, title: tr('٤٠ تایبەتمەندیی VIP'), desc: tr('سکانەری بارکۆد، نەخشەی ماسولکە، مۆسیقای جیم و شیرینی کیتۆ') },
              { icon: Palette, title: tr('٤ ڕووکاری شاهانە'), desc: tr('سایبەری سەوز، زێڕینی شاهانە، ئەڵماسی مۆر و یاقووتی سوور') },
              { icon: Droplets, title: tr('ئاو، کیتۆن و ئەلیکترۆلایت'), desc: tr('ئاگادارکردنەوەی زیرەک بۆ کیتۆسیس و خوێ و مەگنیسیۆم') },
              { icon: Timer, title: tr('تایمەری ڕۆژوو و پشووی جیم'), desc: tr('دۆخی ڕەمەزان، 1RM، و زەنگی دەنگیی نێوان سێتەکان') },
              { icon: Wallet, title: tr('پارەدانی ناوخۆیی FIB'), desc: tr('چالاککردن بە FIB (07517674074) و بەمزوانە هەموو ڕێگاکانی تر') },
              { icon: Sparkles, title: tr('١٠٠ تایبەتمەندیی گشتی'), desc: tr('دۆسیەی تەواوی تەندروستی، بەدەستهێنانی نیشانە و یانەی پاڵەوانان') },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="luxury-card rounded-2xl p-4 space-y-2">
                  <Icon className="w-5 h-5 text-lime-400" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-white">{card.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="luxury-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-lime-400">{tr('ڕوونکردنەوەی تەواو پێش چوونەژوورەوە', 'ڕۆهنکرنا تەمام بەری چوونا ژوور')}</div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                  {tr('٣٠ تایبەتمەندیی پڕۆ و بێبەرامبەر لە ٤ بەشی سەرەکیدا', '٣٠ تایبەتمەندیێن پرۆ و بێ بەرامبەر د ٤ پشکێن سەرەکی دا')}
                </h3>
              </div>
              <span className="text-xs font-bold text-amber-300">{tr('١٨ ئامراز خۆڕایی · ١٢ ئامراز VIP پڕۆ', '١٨ ئامراز بێ بەرامبەر · ١٢ ئامراز VIP پرۆ')}</span>
            </div>

            <div className="grid lg:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-slate-950/85 border border-lime-400/35 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-lime-400">{tr('١. بەبێ بەرامبەر (بۆ هەموو ئەندامێک خۆڕاییە)')}</span>
                  <span className="text-xs font-mono-num text-emerald-300 font-bold">{tr('١٨ ئامراز')}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed">
                  <li>{tr('• ژمێرەری وردی نێت-کارب (کارب − ڕیشاڵ − ئەلکوحولی شەکر) و سکانکردنی بارکۆد بە داتابەیس بێ AI.')}</li>
                  <li>{tr('• خشتەی ڕۆژووی پچڕپچڕ (16:8، 18:6، 20:4)، چاودێریکردنی ئاو و ئەلیکترۆلایت (سۆدیۆم، پۆتاسیۆم، مەگنیسیۆم).')}</li>
                  <li>{tr('• فلتەری خێرای خۆراکەکان و خشتەی بەراوردی ٢ بۆ ٣ خواردن لە تەنیشت یەک.')}</li>
                  <li>{tr('• تۆمارکردنی سێت و دووبارەبوونەوە و کێش لەگەڵ گەڕانەوە (Undo) و نیشاندانی تۆماری پێشوو.')}</li>
                  <li>{tr('• ژمێرەری 1RM (فۆرمولای Epley و Brzycki)، تایمەری پشووی سەرەکی/لاوەکی و گەرمکردنەوە بە کات.')}</li>
                  <li>{tr('• نەخشەی ماسولکە، خشتەی جێگرەوەی ئامێر، ژمێرەری باربێڵ، ڕێژەی چەوری بە پێوانە (بێ AI) و دۆخی بێ تەرازوو.')}</li>
                  <li>{tr('• گۆڕینی خێرای یەکەکان (kg/lb · cm/in · ml/oz)، هەردوو دۆخی ڕووناک و تاریک و ئاگادارکردنەوەی ناوخۆیی.')}</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-slate-950/85 border border-amber-400/45 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
                    <Crown className="w-4 h-4" aria-hidden="true" />
                    {tr('٢. بەشی تایبەتی VIP پڕۆ (زۆر تایبەت و پێشکەوتوو)')}
                  </span>
                  <span className="text-xs font-mono-num text-amber-300 font-bold">{tr('١٢ ئامراز')}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed">
                  <li>{tr('• تۆماری مێژوویی کیتۆن و شەکری خوێن (خوێن، میز، هەناسە) لەسەر هێڵی کات.')}</li>
                  <li>{tr('• دروستکردنی لیستی کڕینی مارکێتی پۆلێنکراو بەپێی پلان (گۆشت، سەوزە، لبنیات، چەورییەکان).')}</li>
                  <li>{tr('• بەڕێوەبردنی سووڕی ڕاهێنان (Deload & Split Cycles — PPL / Upper-Lower) و کۆی کێشی هەڵگیراو (Total Volume).')}</li>
                  <li>{tr('• تۆمارکردنی پێوانە گرافیکییەکانی جەستە (کەمەر، سنگ، قۆڵ، ڕان) و هێڵی دابەشکردنی وێنەی پێش و پاش (Split View).')}</li>
                  <li>{tr('• هەناردەکردنی ڕاپۆرتی ڕێکخراو بە فۆرماتی CSV و PDF بۆ ڕاهێنەر و پزیشک.')}</li>
                  <li>{tr('• سیستەمی پاراستنی زنجیرەی پابەندبوون (Streak Shield) و مێژووی تەواوی گۆڕانکاریی سێتەکان.')}</li>
                  <li>{tr('• کارکردنی تەواو بێ ئینتەرنێت لەگەڵ هاوکاتکردن (Offline Sync)، پلانی خێزانی و کۆنترۆڵی تەواوی هەژمار و دەنگ.')}</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="luxury-card royal-shimmer rounded-3xl p-8 sm:p-10 text-center space-y-5 bg-gradient-to-br from-lime-500/10 via-slate-900/95 to-cyan-500/10 border-lime-400/35">
            <Sparkles className="w-10 h-10 text-lime-400 mx-auto" aria-hidden="true" />
            <h2 className="text-2xl sm:text-4xl font-extrabold luxury-gradient-text">
              {tr('ئامادەیت بۆ گۆڕانکاریی ڕاستەقینە؟', 'بەرهەڤی بۆ گوهۆرینا ڕاستەقینە؟')}
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
              {tr(
                'تەنها بە یەک کلیک بە گۆگڵ بچۆ ژوورەوە، ٧ ڕۆژ VIP بە خۆڕایی تاقیبکەرەوە، و با پێکەوە لەگەڵ پاندای زیرەک ژیانێکی تەندروست و پڕ ماسولکە دروست بکەین!',
                'بتنێ ب ئێک کلیک ب گۆگڵی بچۆ ژوور، ٧ ڕۆژان VIP بێ بەرامبەر بجەربینە، و بلا پێکڤە دگەل پاندایێ زیرەک ژیانەکا ساخلەم و پڕ ماسولکە دروست بکەین!'
              )}
            </p>
            <button
              type="button"
              onClick={onSignIn}
              disabled={loadingAuth}
              className="mx-auto py-4 px-10 rounded-2xl bg-gradient-to-r from-lime-400 via-cyan-300 to-emerald-400 text-slate-950 font-extrabold text-base shadow-2xl shadow-lime-400/25 hover:brightness-105 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-3 disabled:opacity-60"
            >
              <Lock className="w-5 h-5" aria-hidden="true" />
              {loadingAuth
                ? tr('چاوەڕوانی بەستنەوە بە گۆگڵ...', 'چاڤەڕێیا گرێدانێ ب گۆگڵی...')
                : tr('چوونەژوورەوە لە ڕێگەی گۆگڵ و کردنەوەی ئەپ', 'چوونا ژوور ب ڕێیا گۆگڵی و ڤەکرنا ئەپێ')}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
