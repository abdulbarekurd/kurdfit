import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  Barcode,
  BellRing,
  Camera,
  CheckCircle2,
  ChefHat,
  Crown,
  Droplets,
  Dumbbell,
  FileText,
  Flame,
  Headphones,
  HeartHandshake,
  Lock,
  MessageSquare,
  Moon,
  Palette,
  Play,
  Plus,
  Ruler,
  Shield,
  ShoppingCart,
  Sparkles,
  Square,
  Timer,
  Users,
  Video,
  Volume2,
  Watch,
  WifiOff,
  X,
} from 'lucide-react';
import {
  DailyLog,
  LuxuryTheme,
  NavTab,
  PaymentMethodId,
  PaymentRequest,
  UserProfile,
  VipPlanId,
} from '../types/zindoofit';
import { VipPaymentsView } from './VipPaymentsView';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface VipLuxuryHubViewProps {
  profile: UserProfile | null;
  todayLog: DailyLog;
  isVipEffective: boolean;
  trialDaysLeft: number;
  trialUsed: boolean;
  activeTheme: LuxuryTheme;
  onChangeTheme: (theme: LuxuryTheme) => Promise<void>;
  onStartFreeTrial: () => Promise<void>;
  onUpdateLog: (patch: Partial<DailyLog>) => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
  myRequests: PaymentRequest[];
  onSubmitPayment: (payload: {
    planId: VipPlanId;
    originalAmountIqd: number;
    discountCode?: string;
    discountAmountIqd?: number;
    amountIqd: number;
    paymentMethod: PaymentMethodId;
    transactionRef: string;
    note: string;
    receiptImageData?: string;
  }) => Promise<void>;
  onSignIn: () => void;
  onPrintReport?: () => void;
}

type VipCategory = 'keto' | 'gym' | 'ai_track' | 'general';

interface VipModuleDef {
  id: string;
  cat: VipCategory;
  titleKu: string;
  descKu: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const VIP_MODULES: VipModuleDef[] = [
  // 1. Keto (12)
  { id: 'macro_calc', cat: 'keto', titleKu: 'ژمێرەری وردی ماکرۆکان', descKu: 'چەوری، پڕۆتین و کارب بەپێی کێش و باڵا و ئامانج', accent: 'from-lime-400/20 to-emerald-500/10 border-lime-400/40', icon: Flame },
  { id: 'barcode_scan', cat: 'keto', titleKu: 'سکانکردنی بارکۆدی خۆراک', descKu: 'پشکنینی خێرای بەرهەمەکان بۆ گونجاوی کیتۆ', accent: 'from-cyan-400/20 to-sky-500/10 border-cyan-400/40', icon: Barcode },
  { id: 'ketone_track', cat: 'keto', titleKu: 'پێوانەکردنی ڕێژەی کیتۆنەکان', descKu: 'تۆمارکردنی پشکنینی خوێن و میز بۆ کیتۆسیس', accent: 'from-amber-400/20 to-orange-500/10 border-amber-400/40', icon: Activity },
  { id: 'allowed_forbidden', cat: 'keto', titleKu: 'لیستی خۆراکە ڕێگەپێدراو و قەدەغەکان', descKu: 'گەڕانی خێرا بۆ میوە، سەوزە و خواردنەکان', accent: 'from-emerald-400/20 to-teal-500/10 border-emerald-400/40', icon: CheckCircle2 },
  { id: 'fridge_keto', cat: 'keto', titleKu: 'پێشنیاری ژەم لە بەفرگرەکەت', descKu: 'ئەوەی لە ماڵەوە هەتە ببێتە خواردنی کیتۆ', accent: 'from-fuchsia-400/20 to-purple-500/10 border-fuchsia-400/40', icon: ChefHat },
  { id: 'water_electro', cat: 'keto', titleKu: 'ئاو و ئەلیکترۆلایت (دژی کیتۆ فلو)', descKu: 'خوێ، پۆتاسیۆم و مەگنیسیۆم بۆ ڕێگری لە سەرئێشە', accent: 'from-sky-400/20 to-cyan-500/10 border-sky-400/40', icon: Droplets },
  { id: 'fasting_vip', cat: 'keto', titleKu: 'تایمەری ڕۆژووی پچڕپچڕ', descKu: 'سیستەمی ١٦:٨ و ٢٠:٤ هاوتای کیتۆ', accent: 'from-lime-400/20 to-yellow-500/10 border-lime-400/40', icon: Timer },
  { id: 'keto_bakery', cat: 'keto', titleKu: 'شیرینی و نانە کیتۆییەکان', descKu: 'ڕەچەتەی بێ شەکر و بێ ئاردی گەنم بە هەنگاو', accent: 'from-rose-400/20 to-pink-500/10 border-rose-400/40', icon: Sparkles },
  { id: 'weekly_planner', cat: 'keto', titleKu: 'پلانی خۆراکی هەفتانە', descKu: 'خشتەی ئۆتۆماتیکیی بەیانی و نیوەڕۆ و ئێوارە', accent: 'from-amber-400/20 to-yellow-500/10 border-amber-400/40', icon: FileText },
  { id: 'smart_shopping', cat: 'keto', titleKu: 'لیستی کڕینی زیرەکی مارکێت', descKu: 'گۆڕینی پلانی هەفتانە بۆ لیستی بازاڕکردن', accent: 'from-teal-400/20 to-emerald-500/10 border-teal-400/40', icon: ShoppingCart },
  { id: 'restaurant_guide', cat: 'keto', titleKu: 'ڕێنمایی خواردنی دەرەوە', descKu: 'هەڵبژاردنی کیتۆ لە ڕێستۆرانتە بەناوبانگەکان', accent: 'from-orange-400/20 to-red-500/10 border-orange-400/40', icon: Sparkles },
  { id: 'nutritionist_qa', cat: 'keto', titleKu: 'پرسیار و وەڵام لەگەڵ پسپۆڕ', descKu: 'ناردنی نامە کاتێک کێشت وەستاوە یان کێشەت هەیە', accent: 'from-indigo-400/20 to-blue-500/10 border-indigo-400/40', icon: MessageSquare },

  // 2. Gym & Workout (12)
  { id: 'ai_workout', cat: 'gym', titleKu: 'پلانی ڕاهێنانی کەسی (AI)', descKu: 'خشتەی وەرزش بۆ ماسولکە، چەوری سووتاندن یان هێز', accent: 'from-cyan-400/20 to-blue-500/10 border-cyan-400/40', icon: Dumbbell },
  { id: 'video_4k', cat: 'gym', titleKu: 'فێرکاریی ڕاهێنان بە کوالێتی 4K', descKu: 'شێوازی دروستی جووڵە لە چەند گۆشەیەکەوە', accent: 'from-purple-400/20 to-fuchsia-500/10 border-purple-400/40', icon: Video },
  { id: 'muscle_3d', cat: 'gym', titleKu: 'نەخشەی سێ ڕەهەندیی ماسولکەکان', descKu: 'بینینی ماسولکە کارپێکراوەکان لە کاتی ڕاهێناندا', accent: 'from-rose-400/20 to-orange-500/10 border-rose-400/40', icon: Activity },
  { id: 'workout_log', cat: 'gym', titleKu: 'تۆمارکردنی کێش و سێتەکان', descKu: 'نووسینی کێش و دووبارەبوونەوە بۆ بینینی پێشکەوتن', accent: 'from-lime-400/20 to-green-500/10 border-lime-400/40', icon: FileText },
  { id: 'home_no_gear', cat: 'gym', titleKu: 'ڕاهێنانی ماڵەوە بێ ئامێر', descKu: 'خشتەی تەواو بۆ ڕۆژانی بێ هۆڵی وەرزش', accent: 'from-amber-400/20 to-orange-500/10 border-amber-400/40', icon: Flame },
  { id: 'warmup_stretch', cat: 'gym', titleKu: 'گەرمکردن و ساردکردنەوە', descKu: 'ڕاهێنانی پێش و دوای جیم دژی پێکان', accent: 'from-teal-400/20 to-cyan-500/10 border-teal-400/40', icon: Shield },
  { id: 'alt_exercises', cat: 'gym', titleKu: 'ڕاهێنانی جێگرەوەی ئامێرەکان', descKu: 'جێگرەوەی خێرا کاتێک ئامێر لە جیم قەرەباڵغە', accent: 'from-sky-400/20 to-indigo-500/10 border-sky-400/40', icon: Sparkles },
  { id: 'rest_audio', cat: 'gym', titleKu: 'تایمەری پشووی نێوان سێتەکان (بە دەنگ)', descKu: 'ئاگادارکردنەوەی دەنگی کاتێک پشوو تەواو دەبێت', accent: 'from-lime-400/20 to-cyan-500/10 border-lime-400/40', icon: Volume2 },
  { id: 'calc_1rm', cat: 'gym', titleKu: 'ژمێرەری بەرزترین کێش (1RM)', descKu: 'زۆرترین کێش بۆ یەک دووبارەکردنەوە', accent: 'from-orange-400/20 to-amber-500/10 border-orange-400/40', icon: Dumbbell },
  { id: 'watch_sync', cat: 'gym', titleKu: 'بەستنەوە بە Apple Watch و Garmin', descKu: 'خوێندنەوەی لێدانی دڵ و کالۆری سووتاو', accent: 'from-emerald-400/20 to-cyan-500/10 border-emerald-400/40', icon: Watch },
  { id: 'workout_music', cat: 'gym', titleKu: 'مۆسیقای تایبەتی وەرزش بێ ڕیکلام', descKu: 'ڕیتم و مۆسیقای بەجۆشی جیم لەناو ئەپەکەدا', accent: 'from-fuchsia-400/20 to-rose-500/10 border-fuchsia-400/40', icon: Headphones },
  { id: 'supplements_guide', cat: 'gym', titleKu: 'ڕێنمایی تەواوکەرە خۆراکییەکان', descKu: 'کاتی خواردن و بڕی پرۆتین، کریاتین و ئۆمێگا-٣', accent: 'from-yellow-400/20 to-amber-500/10 border-yellow-400/40', icon: Sparkles },

  // 3. AI & Tracking (7)
  { id: 'ai_coach_24', cat: 'ai_track', titleKu: 'ڕاهێنەری زیرەکی ٢٤ کاتژمێری', descKu: 'وەڵامی خێرا بۆ هەموو پرسیارێکی وەرزشی و خۆراکی', accent: 'from-lime-400/20 to-cyan-500/10 border-lime-400/40', icon: Sparkles },
  { id: 'snap_track', cat: 'ai_track', titleKu: 'خەمڵاندنی کالۆری بە وێنە (Snap & Track)', descKu: 'وێنەگرتنی قاپ بۆ زانینی کالۆری و ماکرۆ', accent: 'from-cyan-400/20 to-blue-500/10 border-cyan-400/40', icon: Camera },
  { id: 'ai_form_cam', cat: 'ai_track', titleKu: 'پشکنینی شێوازی وەرزش بە کامێرا', descKu: 'ئاگادارکردنەوە ئەگەر جووڵەی جیم بە هەڵە بکەیت', accent: 'from-amber-400/20 to-red-500/10 border-amber-400/40', icon: Video },
  { id: 'progress_photos', cat: 'ai_track', titleKu: 'وێنەی گۆڕانکاریی جەستە (نهێنی)', descKu: 'بەراوردکردنی پێش و دوای وەرزش بە پارێزراوی', accent: 'from-purple-400/20 to-pink-500/10 border-purple-400/40', icon: Camera },
  { id: 'body_measure', cat: 'ai_track', titleKu: 'پێوانەکردنی قەبارەکانی جەستە', descKu: 'کەمەر، قۆڵ، سنگ و ڕان بە سانتیمەتر', accent: 'from-emerald-400/20 to-teal-500/10 border-emerald-400/40', icon: Ruler },
  { id: 'sleep_recovery', cat: 'ai_track', titleKu: 'شیکردنەوەی خەو و پشوودان', descKu: 'پێشنیاری ڕۆژی پشوو کاتێک جەستەت ماندووە', accent: 'from-indigo-400/20 to-sky-500/10 border-indigo-400/40', icon: Moon },
  { id: 'pdf_monthly', cat: 'ai_track', titleKu: 'ڕاپۆرتی مانگانەی پێشکەوتن (PDF)', descKu: 'دابەزاندنی ڕاپۆرتی وردی دابەزینی کێش و هێز', accent: 'from-rose-400/20 to-orange-500/10 border-rose-400/40', icon: FileText },

  // 4. Engagement & General (9)
  { id: 'offline_vip', cat: 'general', titleKu: 'بەکارهێنان بێ ئینتەرنێت (Offline)', descKu: 'پاشەکەوتی خۆراکی و ڕاهێنانەکان لە مۆبایلدا', accent: 'from-slate-400/20 to-cyan-500/10 border-cyan-400/40', icon: WifiOff },
  { id: 'ad_free', cat: 'general', titleKu: 'سفر ڕیکلام (Ad-Free)', descKu: 'ئەزموونێکی شاهانە و خێرا بێ هیچ پچڕانێک', accent: 'from-lime-400/20 to-emerald-500/10 border-lime-400/40', icon: Shield },
  { id: 'monthly_challenge', cat: 'general', titleKu: 'پێشبڕکێی مانگانە و باجەکان', descKu: 'پێشبڕکێی ٣٠ ڕۆژەی کیتۆ و جیم بۆ خەڵات', accent: 'from-amber-400/20 to-yellow-500/10 border-amber-400/40', icon: Award },
  { id: 'vip_community', cat: 'general', titleKu: 'کۆمەڵگای تایبەتی بەشداربووانی VIP', descKu: 'گرووپی هاندان و ئاڵوگۆڕی ئەزموون', accent: 'from-cyan-400/20 to-teal-500/10 border-cyan-400/40', icon: Users },
  { id: 'smart_remind', cat: 'general', titleKu: 'ئاگادارکردنەوەی زیرەک', descKu: 'بیرخستنەوەی کاتی وەرزش، خواردن و ئاو', accent: 'from-fuchsia-400/20 to-purple-500/10 border-fuchsia-400/40', icon: BellRing },
  { id: 'free_trial_7', cat: 'general', titleKu: 'تاقیکردنەوەی خۆڕایی ٧ ڕۆژە', descKu: 'کردنەوەی هەموو تایبەتمەندییەکان بۆ هەفتەیەک', accent: 'from-amber-300/25 to-lime-400/15 border-amber-300/60', icon: Crown },
  { id: 'family_plan', cat: 'general', titleKu: 'پلانی خێزانی (٢ بۆ ٣ ئەندام)', descKu: 'بەکارهێنانی هەمان ئەندامێتی لەلایەن خێزانەوە', accent: 'from-rose-400/20 to-pink-500/10 border-rose-400/40', icon: HeartHandshake },
  { id: 'custom_themes', cat: 'general', titleKu: 'گۆڕینی ڕووکار و ڕەنگی ئەپەکە', descKu: '٤ تێمی شاهانە و ڕەنگاوڕەنگ بۆ دۆخی تاریک', accent: 'from-violet-400/20 to-cyan-500/10 border-violet-400/40', icon: Palette },
  { id: 'priority_support', cat: 'general', titleKu: 'پشتگیری تەکنیکی خێرا (VIP)', descKu: 'وەڵامدانەوەی ڕاستەوخۆ بۆ هەر کێشەیەک', accent: 'from-emerald-400/20 to-lime-500/10 border-emerald-400/40', icon: MessageSquare },
];

const KETO_SWEETS_RECIPES = [
  { name: 'کێکی شۆکۆلاتەی تاڵ بە ئاردی بادەم', time: '٢٥ خولەک', carbs: '٣ گرام', steps: '٣ هێلکە + ١٠٠ گ ئاردی بادەم + ٢ کەوچک کاکاو + ستیڤیا + کەرە تێکەڵ بکە و بۆ ١٨ خولەک لە فڕنی ١٨٠ پلەدا بیبرژێنە.' },
  { name: 'نانی پەنیری مۆزەرێلا (کیتۆ سەموون)', time: '١٥ خولەک', carbs: '٢ گرام', steps: '١٥٠ گ مۆزەرێلا بتوێنەرەوە + ١ هێلکە + ٨٠ گ ئاردی بادەم بشێلە و لەسەر کاغەزی فڕن بیبرژێنە.' },
  { name: 'چیزکێکی لیمۆ و تووی ڕەش بێ شەکر', time: '٣٠ خولەک', carbs: '٤ گرام', steps: 'پەنیری کرێم + کرێمی شەلاق + ئاوی لیمۆ + ئەریثریتۆڵ تێکەڵ بکە و لە بەفرگردا ساردی بکەرەوە.' },
];

const EXERCISE_4K_DEMOS = [
  { name: 'باربێل سکوات (Barbell Squat)', target: 'قاچ و سمت', angle: 'گۆشەی تەنیشت و پێشەوە', tip: 'پشتت ڕێک بگرە، قورسایی بخە سەر پاژنەی پێ و ئەژنۆکان مەبە ناوەوە.' },
  { name: 'ئینکڵاین دەمبڵ پرێس (Incline Press)', target: 'سنگی سەرەوە و شان', angle: 'گۆشەی ٤٥ پلە', tip: 'شانەکانت بۆ دواوە بچەقێنە و بە هێواشی دایبگرە بۆ ئەوپەڕی کشان.' },
  { name: 'لات پولداون (Lat Pulldown)', target: 'پشت و باسک', angle: 'گۆشەی پشتەوە', tip: 'بە ئەنیشکەکان ڕابکێشە بۆ خوارەوە، نەک بە تەنها مەچەک.' },
];

export const VipLuxuryHubView: React.FC<VipLuxuryHubViewProps> = ({
  profile,
  todayLog,
  isVipEffective,
  trialDaysLeft,
  trialUsed,
  activeTheme,
  onChangeTheme,
  onStartFreeTrial,
  onUpdateLog,
  onNavigateTab,
  myRequests,
  onSubmitPayment,
  onSignIn,
  onPrintReport,
}) => {
  const { tr } = useTr();
  const [subPage, setSubPage] = useState<'studio' | 'payments'>('studio');
  const [activeCat, setActiveCat] = useState<'all' | VipCategory>('all');
  const [openModule, setOpenModule] = useState<VipModuleDef | null>(null);

  // Macro Calc state
  const [calcWeight, setCalcWeight] = useState(profile?.weightKg || 78);
  const [calcHeight, setCalcHeight] = useState(profile?.heightCm || 175);
  const [calcAge, setCalcAge] = useState(profile?.age || 26);
  const [calcGoal, setCalcGoal] = useState<'cut' | 'maintain' | 'bulk'>('cut');

  // Ketone logger
  const [ketoneInput, setKetoneInput] = useState(todayLog.ketonesMmol || 0);

  // Workout Log (purely user-entered)
  const [workoutSets, setWorkoutSets] = useState<Array<{ ex: string; kg: number; reps: number }>>([]);
  const [newEx, setNewEx] = useState('');
  const [newKg, setNewKg] = useState(60);
  const [newReps, setNewReps] = useState(10);

  // Body Measurements
  const [waistCm, setWaistCm] = useState(84);
  const [armCm, setArmCm] = useState(38);
  const [chestCm, setChestCm] = useState(102);
  const [thighCm, setThighCm] = useState(58);

  // Weekly Meal Planner + Shopping list
  const [weeklyDays] = useState([
    { day: 'شەممە', b: 'هێلکە و ڕۆن + پەنیری کوردی', l: 'کەبابی بەرخ بێ نان + جاجیک', d: 'سنگی مریشک و برۆکلی' },
    { day: 'یەکشەممە', b: 'ئۆملێتی سپێناغ و ئەڤۆکادۆ', l: 'یاپراخی کەلەم بە قەرنابیت (کیتۆ)', d: 'ماسی برژاوی دوکان' },
    { day: 'دووشەممە', b: 'قاوەی چەوری کیتۆ + گوێز', l: 'قەلی بەرخ + سەلاتەی شوان', d: 'شۆربای مریشک و قارچک' },
  ]);

  // 3D Muscle Map selection
  const [selectedMuscle3D, setSelectedMuscle3D] = useState<'chest' | 'shoulders' | 'abs' | 'legs' | 'arms'>('chest');

  // Rest Timer with Web Audio Chime
  const [restSec, setRestSec] = useState(60);
  const [restActive, setRestActive] = useState(false);

  // Workout Music Beat Engine (Web Audio API — zero external audio broken links!)
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const beatTimerRef = useRef<number | null>(null);

  // Family Sharing (starts empty until user adds members)
  const [familyMembers, setFamilyMembers] = useState<string[]>([]);
  const [newFamilyEmail, setNewFamilyEmail] = useState('');

  // Nutritionist / Priority Support
  const [supportMsg, setSupportMsg] = useState('');
  const [supportReplies, setSupportReplies] = useState<string[]>([
    'سڵاو بەڕێز! ئێمە ئامادەین بۆ یارمەتیدانت لە هەر کێشەیەکی کیتۆ یان تەکنیکی.',
  ]);

  // AI Form Checker camera preview
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camActive, setCamActive] = useState(false);

  const playChime = () => {
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtor();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      // ignore audio restrictions
    }
  };

  useEffect(() => {
    if (!restActive) return;
    const t = window.setInterval(() => {
      setRestSec((s) => {
        if (s <= 1) {
          setRestActive(false);
          playChime();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [restActive]);

  const toggleWorkoutBeat = () => {
    if (musicPlaying) {
      if (beatTimerRef.current) window.clearInterval(beatTimerRef.current);
      setMusicPlaying(false);
      return;
    }
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new AudioCtor();
      audioCtxRef.current = ctx;
      const bpm = selectedTrack === 0 ? 132 : selectedTrack === 1 ? 145 : 120;
      const intervalMs = Math.round((60 / bpm) * 1000);
      let step = 0;
      beatTimerRef.current = window.setInterval(() => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = step % 4 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(step % 4 === 0 ? 110 : 220, ctx.currentTime);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
        step += 1;
      }, intervalMs);
      setMusicPlaying(true);
    } catch {
      setMusicPlaying(false);
    }
  };

  useEffect(() => {
    return () => {
      if (beatTimerRef.current) window.clearInterval(beatTimerRef.current);
    };
  }, []);

  const macros = useMemo(() => {
    const bmr = 10 * calcWeight + 6.25 * calcHeight - 5 * calcAge + 5;
    const tdee = bmr * 1.45;
    const targetCal = Math.round(
      calcGoal === 'cut' ? tdee - 450 : calcGoal === 'bulk' ? tdee + 300 : tdee
    );
    const proteinG = Math.round(calcWeight * 1.8);
    const carbsG = 22;
    const fatG = Math.max(40, Math.round((targetCal - proteinG * 4 - carbsG * 4) / 9));
    return { targetCal, proteinG, carbsG, fatG };
  }, [calcWeight, calcHeight, calcAge, calcGoal]);

  const filteredModules = VIP_MODULES.filter((m) => activeCat === 'all' || m.cat === activeCat);

  const handleOpenVipModule = (m: VipModuleDef) => {
    if (!isVipEffective && m.id !== 'free_trial_7' && m.id !== 'custom_themes') {
      setOpenModule(m);
      return;
    }
    if (m.id === 'ai_coach_24' || m.id === 'snap_track') {
      onNavigateTab('ai');
      return;
    }
    if (m.id === 'fasting_vip') {
      onNavigateTab('fasting_gym');
      return;
    }
    if (m.id === 'vip_community') {
      onNavigateTab('community');
      return;
    }
    setOpenModule(m);
  };

  return (
    <div className="space-y-6">
      {/* Ultra-Luxury VIP Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="luxury-card rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
            <KurdFitLogoBadge size="sm" />
            <span className="text-amber-300 flex items-center gap-1.5">
              <Crown className="w-4 h-4" />{' '}
              {tr('ستۆدیۆی شاهانەی VIP — ٤٠ تایبەتمەندیی تایبەت', 'ستۆدیۆیا شاهانە یا VIP — ٤٠ تایبەتمەندیێن تایبەت')}
            </span>
            <span className="text-slate-500">·</span>
            <span className={isVipEffective ? 'text-lime-400' : 'text-orange-300'}>
              {profile?.vipStatus === 'active'
                ? tr('ئەندامێتی VIP چالاکە', 'ئەندامبوونا VIP چالاکە')
                : trialDaysLeft > 0
                ? tr(`تاقیکردنەوەی خۆڕایی چالاکە (${trialDaysLeft} ڕۆژ ماوە)`, `جەرباندنا بێ بەرامبەر چالاکە (${trialDaysLeft} ڕۆژ ماینە)`)
                : tr('چالاک نەکراوە — ٧ ڕۆژی خۆڕایی بەدەستبهێنە', 'نەهاتیە چالاککرن — ٧ ڕۆژێن بێ بەرامبەر بدەستڤەبینە')}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold luxury-gradient-text">
            {tr(
              'پانێڵی تەواوی کیتۆ، جیمی 4K، زیرەکی دەستکرد و کۆمەڵگای VIP',
              'پانێلێ تەمامێ کیتۆ، جیمێ 4K، ژیریا دەستکرد و جڤاکێ VIP'
            )}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            {tr(
              'هەموو ئامرازە پێشکەوتووەکانی کیتۆ، نەخشەی سێ ڕەهەندیی ماسولکە، مۆسیقای بێ ڕیکلام، پشکنینی کامێرا، پلانی خێزانی و گۆڕینی تێمە ڕەنگاوڕەنگەکان.',
              'هەمی ئامرازێن پێشکەفتی یێن کیتۆ، نەخشێ سێ ڕەهەندی یێ ماسولکان، موزیکا بێ ڕێکلام، پشکنینا کامێرایێ، پلانا خێزانی و گوهۆڕینا تێمێن ڕەنگاوڕەنگ.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isVipEffective && !trialUsed && (
            <button
              type="button"
              onClick={onStartFreeTrial}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-300 via-lime-300 to-cyan-300 text-slate-950 font-extrabold text-sm shadow-lg hover:brightness-105 transition-all whitespace-nowrap"
            >
              {tr('دەستپێکردنی ٧ ڕۆژی خۆڕایی (یەک جار)', 'دەستپێکرنا ٧ ڕۆژێن بێ بەرامبەر (ئێک جار)')}
            </button>
          )}
          {trialUsed && !isVipEffective && (
            <span className="px-3.5 py-2 rounded-xl bg-slate-950/90 border border-white/15 text-xs font-bold text-amber-300 whitespace-nowrap">
              {tr('تاقیکردنەوەی ٧ ڕۆژە بەکارهێنراوە (١ جار)', 'جەرباندنا ٧ ڕۆژی هاتیە بکارئینان (١ جار)')}
            </span>
          )}
          <div className="flex p-1 rounded-xl bg-slate-950/90 border border-white/10">
            <button
              type="button"
              onClick={() => setSubPage('studio')}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${
                subPage === 'studio' ? 'bg-lime-400 text-slate-950' : 'text-slate-300'
              }`}
            >
              {tr('ستۆدیۆی VIP (٤٠)', 'ستۆدیۆیا VIP (٤٠)')}
            </button>
            <button
              type="button"
              onClick={() => setSubPage('payments')}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${
                subPage === 'payments' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
              }`}
            >
              {tr('پارەدان و پاکێجەکان', 'پارەدان و پاکێج')}
            </button>
          </div>
        </div>
      </motion.div>

      {subPage === 'payments' ? (
        <VipPaymentsView
          profile={profile}
          myRequests={myRequests}
          trialUsed={trialUsed}
          trialDaysLeft={trialDaysLeft}
          onStartFreeTrial={onStartFreeTrial}
          onSubmitPayment={onSubmitPayment}
          onSignIn={onSignIn}
        />
      ) : (
        <>
          {/* Live Luxury Theme Switcher Bar (locked to Royal Gold & Black once VIP/Trial is active) */}
          {isVipEffective ? (
            <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 border-amber-400/50">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                <Crown className="w-4 h-4" aria-hidden="true" />
                {tr(
                  'ستایلی شاهانەی زێڕین و ڕەش (VIP 24K) بە تەواوی لەسەر هەموو وێبسایت چالاک کراوە',
                  'ستایلێ شاهانە یێ زێڕین و ڕەش (VIP 24K) ب تەمامی ل سەر هەمی وێبسایتی هاتیە چالاککرن'
                )}
              </div>
              <span className="text-[11px] font-bold text-amber-200/80">
                {tr('ڕووکاری پڕۆ بە تەواوی گۆڕاوە', 'ڕووکارێ پرۆ ب تەمامی هاتیە گوهۆڕین')}
              </span>
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Palette className="w-4 h-4 text-amber-300" />
                {tr('گۆڕینی ڕووکاری شاهانەی ئەپەکە (Custom Themes):', 'گوهۆڕینا ڕووکارێ شاهانە یێ ئەپی (Custom Themes):')}
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'cyber', label: tr('ئەلماسی نیۆن (سەوز و شین)', 'ئەلماسێ نیۆن (کەسک و شین)'), dot: 'bg-lime-400' },
                    { id: 'amethyst', label: tr('شەوی ئەرخەوانی (Royal)', 'شەڤا ئەرخەوانی (Royal)'), dot: 'bg-purple-400' },
                    { id: 'crimson', label: tr('ئاگری ئیمپراتۆری (Ember)', 'ئاگرێ ئیمپراتۆری (Ember)'), dot: 'bg-rose-400' },
                  ] as const
                ).map((tItem) => (
                  <button
                    key={tItem.id}
                    type="button"
                    onClick={() => onChangeTheme(tItem.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                      activeTheme === tItem.id
                        ? 'bg-white text-slate-950 shadow-md'
                        : 'bg-slate-900 border border-white/10 text-slate-200 hover:border-white/30'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${tItem.dot}`} />
                    {tItem.label}
                  </button>
                ))}
                <span className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-slate-950 border border-amber-400/35 text-amber-300/80">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  {tr('زێڕین و ڕەش (تەنها لە کاتی کڕینی پڕۆ)', 'زێڕین و ڕەش (بتنێ دەمێ کڕینا پرۆ)')}
                </span>
              </div>
            </div>
          )}

          {/* Dedicated VIP Pro Suite Callout */}
          <div className="luxury-card rounded-2xl p-5 border-amber-400/40 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-amber-500/10 via-slate-900/90 to-cyan-500/10">
            <div className="space-y-1">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Crown className="w-4 h-4" aria-hidden="true" />
                {tr(
                  'تایبەتمەندییەکانی VIP پڕۆ (١٢ ئامرازی زۆر تایبەت و پێشکەوتوو)',
                  'تایبەتمەندیێن VIP پرۆ (١٢ ئامرازێن گەلەک تایبەت و پێشکەفتی)'
                )}
              </div>
              <p className="text-xs text-slate-300">
                {tr(
                  'تۆماری مێژوویی کیتۆن و شەکر، لیستی کڕینی مارکێتی پۆلێنکراو، سووڕی Deload و Total Volume، هێڵی دابەشکردنی پێش/پاش، Streak Shield، هەناردەی CSV/PDF، ئۆفلاین و پلانی خێزانی.',
                  'تۆمارا مێژوویی یا کیتۆن و شەکری، لیستا کڕینا مارکێتێ یا پۆلینکری، سووڕێ Deload و Total Volume، هێلا دابەشکرنا بەری/پشتی، Streak Shield، دەرخستنا CSV/PDF، ئۆفلاین و پلانا خێزانی.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('pro_tools')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-lime-300 text-slate-950 font-extrabold text-xs hover:brightness-105 whitespace-nowrap"
            >
              {tr('کردنەوەی ستۆدیۆی ٣٠ ئامراز ←', 'ڤەکرنا ستۆدیۆیا ٣٠ ئامرازان ←')}
            </button>
          </div>

          {/* 4 Category Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: tr('هەموو تایبەتمەندییەکانی VIP (٤٠)', 'هەمی تایبەتمەندیێن VIP (٤٠)') },
              { id: 'keto', label: tr('١. سیستەمی کیتۆ (١٢)', '١. سیستەمێ کیتۆ (١٢)') },
              { id: 'gym', label: tr('٢. هۆڵی وەرزش و جیم (١٢)', '٢. هۆلا وەرزش و جیمێ (١٢)') },
              { id: 'ai_track', label: tr('٣. زیرەکی دەستکرد و چاودێری (٧)', '٣. ژیریا دەستکرد و چاڤدێری (٧)') },
              { id: 'general', label: tr('٤. هاندان، کۆمەڵایەتی و خێزانی (٩)', '٤. هاندان، جڤاکی و خێزانی (٩)') },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCat(tab.id as typeof activeCat)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  activeCat === tab.id
                    ? 'bg-gradient-to-r from-lime-400 to-cyan-400 text-slate-950'
                    : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Colorful Animated Grid of all 40 VIP Modules */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredModules.map((mod, idx) => {
              const Icon = mod.icon;
              const locked = !isVipEffective && mod.id !== 'free_trial_7' && mod.id !== 'custom_themes';
              return (
                <motion.button
                  key={mod.id}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(0.3, idx * 0.012), duration: 0.28 }}
                  onClick={() => handleOpenVipModule(mod)}
                  className={`text-right rounded-2xl p-4 border bg-gradient-to-br ${mod.accent} hover:scale-[1.015] transition-all flex flex-col justify-between gap-3`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-slate-950/75 border border-white/10 flex items-center justify-center text-white">
                        <Icon className="w-4 h-4" />
                      </div>
                      {locked ? (
                        <Lock className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      ) : (
                        <span className="text-[11px] font-bold text-lime-300">
                          {tr('کراوەیە', 'ڤەکریایە')}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug">{tr(mod.titleKu)}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{tr(mod.descKu)}</p>
                  </div>
                  <div className="text-[11px] font-bold text-cyan-200 pt-1">
                    {locked
                      ? tr('کردنەوە بە ٧ ڕۆژی خۆڕایی / VIP ←', 'ڤەکرن ب ٧ ڕۆژێن بێ بەرامبەر / VIP ←')
                      : tr('کارپێکردنی تایبەتمەندی ←', 'کارپێکرنا تایبەتمەندیێ ←')}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </>
      )}

      {/* Interactive Luxury VIP Module Workbench Modal */}
      {openModule && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-2xl w-full luxury-card rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <KurdFitLogoBadge size="xs" />
                <div>
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Crown className="w-4 h-4" /> {tr('تایبەتمەندیی شاهانەی VIP', 'تایبەتمەندیا شاهانە یا VIP')}
                  </div>
                  <h3 className="text-xl font-extrabold text-white mt-1">{tr(openModule.titleKu)}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpenModule(null);
                  setCamActive(false);
                }}
                className="p-2 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isVipEffective && openModule.id !== 'free_trial_7' && openModule.id !== 'custom_themes' ? (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/40 p-5 space-y-4">
                <p className="text-sm text-amber-100 leading-relaxed">
                  {tr(
                    'ئەم پانێڵە تایبەتە بە ئەندامانی VIP. دەتوانیت ئێستا ٧ ڕۆژ تاقیکردنەوەی خۆڕایی چالاک بکەیت یان لە ڕێگەی FIB بۆ ژمارەی 07517674074 VIP بکڕیت (بەمزوانە هەموو ڕێگاکانی پارەدان لە کوردفیت بەردەست دەبێت).',
                    'ئەڤ پانێلە تایبەتە ب ئەندامێن VIP. تو دشێی نوکە ٧ ڕۆژێن جەرباندنا بێ بەرامبەر چالاک بکەی یان ب ڕێیا FIB بۆ ژمارە 07517674074 VIP بکڕی (ب نێزیکی هەمی ڕێکێن پارەدانێ د کوردفیت دا دێ بەردەست بن).'
                  )}
                </p>
                <div className="flex flex-wrap gap-3">
                  {!trialUsed && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onStartFreeTrial();
                      }}
                      className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs"
                    >
                      {tr('کردنەوەی ٧ ڕۆژی خۆڕایی ئێستا', 'ڤەکرنا ٧ ڕۆژێن بێ بەرامبەر نوکە')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setOpenModule(null);
                      setSubPage('payments');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs"
                  >
                    {tr('چوون بۆ پارەدان (FIB: 07517674074)', 'چوون بۆ پارەدانێ (FIB: 07517674074)')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* 1. Macro Calculator */}
                {openModule.id === 'macro_calc' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="text-slate-400">{tr('کێش (کگم)', 'سەنگ (کگم)')}</label>
                        <input type="number" value={calcWeight} onChange={(e) => setCalcWeight(Number(e.target.value) || 70)} className="w-full mt-1 rounded-xl bg-slate-900 border border-white/10 p-2 text-white font-mono-num" />
                      </div>
                      <div>
                        <label className="text-slate-400">{tr('باڵا (سم)', 'بەژن (سم)')}</label>
                        <input type="number" value={calcHeight} onChange={(e) => setCalcHeight(Number(e.target.value) || 170)} className="w-full mt-1 rounded-xl bg-slate-900 border border-white/10 p-2 text-white font-mono-num" />
                      </div>
                      <div>
                        <label className="text-slate-400">{tr('تەمەن', 'ژیی')}</label>
                        <input type="number" value={calcAge} onChange={(e) => setCalcAge(Number(e.target.value) || 25)} className="w-full mt-1 rounded-xl bg-slate-900 border border-white/10 p-2 text-white font-mono-num" />
                      </div>
                      <div>
                        <label className="text-slate-400">{tr('ئامانج', 'ئارمانج')}</label>
                        <select value={calcGoal} onChange={(e) => setCalcGoal(e.target.value as typeof calcGoal)} className="w-full mt-1 rounded-xl bg-slate-900 border border-white/10 p-2 text-white">
                          <option value="cut">{tr('دابەزاندنی چەوری', 'کێمکرنا ڕوینێ لەشی')}</option>
                          <option value="maintain">{tr('پاراستنی کێش', 'پاراستنا سەنگی')}</option>
                          <option value="bulk">{tr('زیادکردنی ماسولکە', 'زێدەکرنا ماسولکان')}</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center font-mono-num">
                      <div className="rounded-xl bg-slate-900 p-3"><div className="text-[11px] text-slate-400">{tr('کالۆری', 'کالۆری')}</div><div className="text-lg font-bold text-white">{macros.targetCal}</div></div>
                      <div className="rounded-xl bg-slate-900 p-3"><div className="text-[11px] text-slate-400">{tr('چەوری', 'چەوری')}</div><div className="text-lg font-bold text-amber-300">{macros.fatG}{tr('گ', 'گ')}</div></div>
                      <div className="rounded-xl bg-slate-900 p-3"><div className="text-[11px] text-slate-400">{tr('پڕۆتین', 'پرۆتین')}</div><div className="text-lg font-bold text-cyan-300">{macros.proteinG}{tr('گ', 'گ')}</div></div>
                      <div className="rounded-xl bg-slate-900 p-3"><div className="text-[11px] text-slate-400">{tr('کارب', 'کارب')}</div><div className="text-lg font-bold text-lime-300">{macros.carbsG}{tr('گ', 'گ')}</div></div>
                    </div>
                  </div>
                )}

                {/* 2. Ketone Tracker */}
                {openModule.id === 'ketone_track' && (
                  <div className="space-y-3">
                    <label className="text-xs text-slate-300 block">
                      {tr('ڕێژەی کیتۆن لە خوێن یان میزدا (mmol/L):', 'ڕێژەیا کیتۆنی د خوینێ یان میزێ دا (mmol/L):')}
                    </label>
                    <div className="flex items-center gap-3">
                      <input type="number" step="0.1" value={ketoneInput} onChange={(e) => setKetoneInput(Number(e.target.value) || 0)} className="w-32 rounded-xl bg-slate-900 border border-white/10 p-2.5 text-white font-mono-num" />
                      <button type="button" onClick={() => onUpdateLog({ ketonesMmol: ketoneInput })} className="px-4 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-bold text-xs">
                        {tr('تۆمارکردن لە داتابەیس', 'تۆمارکرن د داتابەیسێ دا')}
                      </button>
                    </div>
                    <div className="rounded-xl bg-slate-900 p-3 text-xs text-lime-300">
                      {ketoneInput >= 1.5
                        ? tr('کیتۆسیسی نموونەیی (Optimal Ketosis) — سووتاندنی چەوری لە لوتکەدایە!', 'کیتۆسزا نموونەیی (Optimal Ketosis) — سۆتنا چەوریێ ل گۆپیتکێ یە!')
                        : ketoneInput >= 0.5
                        ? tr('چوویتەتە ناو حاڵەتی کیتۆسیس.', 'تو چوویە د ناڤ ڕەوشا کیتۆسزێ دا.')
                        : tr('هێشتا نەچوویتەتە ناو کیتۆسیس، کارب کەم بکەرەوە.', 'هێشتا نەچوویە د کیتۆسزێ دا، کاربێ کێم بکە.')}
                    </div>
                  </div>
                )}

                {/* 3. Keto Bakery & Sweets */}
                {openModule.id === 'keto_bakery' && (
                  <div className="space-y-3">
                    {KETO_SWEETS_RECIPES.map((r) => (
                      <div key={r.name} className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-rose-300">{tr(r.name)}</span>
                          <span className="font-mono-num text-lime-300">{tr(r.time)} · {tr(r.carbs)} {tr('کارب', 'کارب')}</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{tr(r.steps)}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. Weekly Meal Planner & Shopping List */}
                {(openModule.id === 'weekly_planner' || openModule.id === 'smart_shopping') && (
                  <div className="space-y-3">
                    {weeklyDays.map((d) => (
                      <div key={d.day} className="rounded-xl bg-slate-900/90 border border-white/10 p-3 text-xs space-y-1">
                        <div className="font-bold text-amber-300">{tr(d.day)}</div>
                        <div className="text-slate-300">{tr('بەیانی:', 'تێشت:')} {tr(d.b)}</div>
                        <div className="text-slate-300">{tr('نیوەڕۆ:', 'فراڤین:')} {tr(d.l)}</div>
                        <div className="text-slate-300">{tr('ئێوارە:', 'شیڤ:')} {tr(d.d)}</div>
                      </div>
                    ))}
                    <div className="rounded-xl bg-lime-400/10 border border-lime-400/30 p-3 text-xs text-lime-200">
                      {tr(
                        'لیستی ئۆتۆماتیکیی مارکێت: ١٢ هێلکە، ٥٠٠گ گۆشتی بەرخ، ٣٠٠گ سنگی مریشک، ماسی دوکان، سپێناغ، ئەڤۆکادۆ، کەلەم، گوێز و پەنیری کوردی.',
                        'لیستا ئۆتۆماتیک یا مارکێتێ: ١٢ هێک، ٥٠٠گ گۆشتێ بەرخی، ٣٠٠گ سینگێ مریشکێ، ماسیا دوکان، سپێناخ، ئەڤۆکادۆ، کەلەم، گویز و پەنیرێ کوردی.'
                      )}
                    </div>
                  </div>
                )}

                {/* 5. 3D Muscle Map */}
                {openModule.id === 'muscle_3d' && (
                  <div className="grid sm:grid-cols-2 gap-4 items-center">
                    <svg viewBox="0 0 160 220" className="w-44 h-60 mx-auto bg-slate-950 rounded-2xl border border-white/10 p-2">
                      <circle cx="80" cy="24" r="14" fill="#334155" />
                      <ellipse cx="48" cy="52" rx="14" ry="10" onClick={() => setSelectedMuscle3D('shoulders')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'shoulders' ? '#A3E635' : '#475569'} />
                      <ellipse cx="112" cy="52" rx="14" ry="10" onClick={() => setSelectedMuscle3D('shoulders')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'shoulders' ? '#A3E635' : '#475569'} />
                      <rect x="56" y="46" width="48" height="26" rx="8" onClick={() => setSelectedMuscle3D('chest')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'chest' ? '#22D3EE' : '#475569'} />
                      <rect x="62" y="76" width="36" height="44" rx="8" onClick={() => setSelectedMuscle3D('abs')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'abs' ? '#FB923C' : '#334155'} />
                      <rect x="34" y="64" width="14" height="48" rx="6" onClick={() => setSelectedMuscle3D('arms')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'arms' ? '#F472B6' : '#475569'} />
                      <rect x="112" y="64" width="14" height="48" rx="6" onClick={() => setSelectedMuscle3D('arms')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'arms' ? '#F472B6' : '#475569'} />
                      <rect x="54" y="126" width="22" height="74" rx="8" onClick={() => setSelectedMuscle3D('legs')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'legs' ? '#FACC15' : '#475569'} />
                      <rect x="84" y="126" width="22" height="74" rx="8" onClick={() => setSelectedMuscle3D('legs')} className="cursor-pointer transition-colors" fill={selectedMuscle3D === 'legs' ? '#FACC15' : '#475569'} />
                    </svg>
                    <div className="space-y-2 text-xs">
                      <div className="text-slate-400">
                        {tr('کلیک لە هەر بەشێکی جەستە بکە:', 'کلیک ل سەر هەر پشکەکا لەشی بکە:')}
                      </div>
                      <div className="text-base font-bold text-lime-300">
                        {selectedMuscle3D === 'chest' && tr('ماسولکەی سنگ — بێنچ پرێس و دەمبڵ فلای', 'ماسولکا سینگی — بێنچ پرێس و دەمبل فلای')}
                        {selectedMuscle3D === 'shoulders' && tr('ماسولکەی شان — شۆڵدەر پرێس و لاتراڵ ڕەیز', 'ماسولکا ملان — شۆلدەر پرێس و لاترال ڕەیز')}
                        {selectedMuscle3D === 'abs' && tr('ورگ و ناوەڕاست — پڵانک و هەڵگرتنی قاچ', 'زک و ناڤەڕاست — پلانک و بلندکرنا پیان')}
                        {selectedMuscle3D === 'arms' && tr('باسک و سێسەر — باربێل کێرڵ و تریایسێپس', 'باسک و تریایسێپس — باربێل کێرل و تریایسێپس')}
                        {selectedMuscle3D === 'legs' && tr('قاچ و سمت — سکوات و لێگ پرێس', 'پێ و ڕان — سکوات و لێگ پرێس')}
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. 4K Exercise Demos */}
                {openModule.id === 'video_4k' && (
                  <div className="space-y-3">
                    {EXERCISE_4K_DEMOS.map((ex) => (
                      <div key={ex.name} className="rounded-xl bg-slate-900 border border-white/10 p-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-cyan-300">{ex.name}</span>
                          <span className="text-amber-300">{tr(ex.angle)}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {tr('ماسولکە:', 'ماسولکە:')} {tr(ex.target)}
                        </div>
                        <p className="text-xs text-slate-200">{tr(ex.tip)}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 7. Workout Log */}
                {openModule.id === 'workout_log' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <input type="text" value={newEx} onChange={(e) => setNewEx(e.target.value)} placeholder={tr('ناوی ڕاهێنان', 'ناڤێ ڕاهێنانێ')} className="rounded-xl bg-slate-900 border border-white/10 p-2 text-white" />
                      <input type="number" value={newKg} onChange={(e) => setNewKg(Number(e.target.value) || 0)} placeholder={tr('کێش', 'سەنگ')} className="rounded-xl bg-slate-900 border border-white/10 p-2 text-white font-mono-num" />
                      <div className="flex gap-1">
                        <input type="number" value={newReps} onChange={(e) => setNewReps(Number(e.target.value) || 1)} className="w-16 rounded-xl bg-slate-900 border border-white/10 p-2 text-white font-mono-num" />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newEx.trim()) return;
                            setWorkoutSets((p) => [{ ex: newEx.trim(), kg: newKg, reps: newReps }, ...p]);
                            setNewEx('');
                          }}
                          className="px-3 rounded-xl bg-lime-400 text-slate-950 font-bold"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {workoutSets.map((s, i) => (
                        <div key={i} className="rounded-xl bg-slate-900 p-2.5 flex justify-between text-xs">
                          <span className="font-bold text-white">{s.ex}</span>
                          <span className="font-mono-num text-lime-300">
                            {s.kg} {tr('کگم', 'کگم')} × {s.reps} {tr('دووبارەبوونەوە', 'دووبارەبوون')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 8. Rest Audio Timer */}
                {openModule.id === 'rest_audio' && (
                  <div className="rounded-2xl bg-slate-900 p-5 flex items-center justify-between">
                    <div className="text-3xl font-mono-num font-extrabold text-lime-400">
                      {restSec} {tr('چرکە', 'چرکە')}
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { setRestSec(60); setRestActive(true); }} className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-bold text-xs">
                        {tr('٦٠چ دەستپێک', '٦٠چ دەستپێک')}
                      </button>
                      <button type="button" onClick={() => setRestActive((v) => !v)} className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs">
                        {restActive ? tr('وەستان', 'ڕاگرتن') : tr('بەردەوامبوون', 'بەردەوامبوون')}
                      </button>
                    </div>
                  </div>
                )}

                {/* 9. Workout Music Playlists */}
                {openModule.id === 'workout_music' && (
                  <div className="space-y-3">
                    <div className="grid sm:grid-cols-3 gap-2">
                      {[
                        tr('ڕیتمی کاردیۆ (132 BPM)', 'ڕیتمێ کاردیۆ (132 BPM)'),
                        tr('هێزی قورسایی (145 BPM)', 'هێزا گرانیێ (145 BPM)'),
                        tr('ساردکردنەوە (120 BPM)', 'سارکرنەڤە (120 BPM)'),
                      ].map((trackLabel, i) => (
                        <button
                          key={trackLabel}
                          type="button"
                          onClick={() => setSelectedTrack(i)}
                          className={`p-3 rounded-xl text-xs font-bold border ${
                            selectedTrack === i ? 'bg-fuchsia-500/20 border-fuchsia-400 text-white' : 'bg-slate-900 border-white/10 text-slate-300'
                          }`}
                        >
                          {trackLabel}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={toggleWorkoutBeat}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-400 to-cyan-400 text-slate-950 font-extrabold text-xs flex items-center gap-2"
                    >
                      {musicPlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {musicPlaying
                        ? tr('وەستاندنی مۆسیقای جیم', 'ڕاگرتنا موزیکا جیمێ')
                        : tr('پەخشکردنی ڕیتمی وەرزش بێ ڕیکلام', 'لێدانا ڕیتمێ وەرزشێ بێ ڕێکلام')}
                    </button>
                  </div>
                )}

                {/* 10. Body Measurements */}
                {openModule.id === 'body_measure' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {[
                      { label: tr('کەمەر (سم)', 'کەمەر (سم)'), val: waistCm, set: setWaistCm },
                      { label: tr('قۆڵ (سم)', 'باسک (سم)'), val: armCm, set: setArmCm },
                      { label: tr('سنگ (سم)', 'سینگ (سم)'), val: chestCm, set: setChestCm },
                      { label: tr('ڕان (سم)', 'ڕان (سم)'), val: thighCm, set: setThighCm },
                    ].map((b) => (
                      <div key={b.label} className="rounded-xl bg-slate-900 p-3">
                        <div className="text-slate-400">{b.label}</div>
                        <input type="number" value={b.val} onChange={(e) => b.set(Number(e.target.value) || 0)} className="w-full mt-1 rounded-lg bg-slate-800 p-1.5 text-white font-mono-num font-bold" />
                      </div>
                    ))}
                  </div>
                )}

                {/* 11. AI Form Checker Camera */}
                {openModule.id === 'ai_form_cam' && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                          if (videoRef.current) videoRef.current.srcObject = stream;
                          setCamActive(true);
                        } catch {
                          setCamActive(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs"
                    >
                      {tr('کردنەوەی کامێرای پشکنینی فۆرم', 'ڤەکرنا کامێرایا پشکنینا فۆرمی')}
                    </button>
                    {camActive ? (
                      <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-60 rounded-xl border border-cyan-400/40 object-cover" />
                    ) : (
                      <p className="text-xs text-slate-400">
                        {tr(
                          'مۆڵەتی کامێرا بدە بۆ ئەوەی لە کاتی سکوات و دێدلیفتدا گۆشەی پشت و ئەژنۆت بپشکنێت.',
                          'دەستویریا کامێرایێ بدە دا کو د دەمێ سکوات و دێدلیفتێ دا گۆشەیا پشت و چۆکێ تە بپشکنیت.'
                        )}
                      </p>
                    )}
                  </div>
                )}

                {/* 12. Family Sharing */}
                {openModule.id === 'family_plan' && (
                  <div className="space-y-3 text-xs">
                    <div className="flex gap-2">
                      <input type="email" value={newFamilyEmail} onChange={(e) => setNewFamilyEmail(e.target.value)} placeholder={tr('ئیمێڵی ئەندامی خێزان...', 'ئیمێلێ ئەندامێ خێزانێ...')} className="flex-1 rounded-xl bg-slate-900 border border-white/10 p-2.5 text-white" />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newFamilyEmail.trim() || familyMembers.length >= 3) return;
                          setFamilyMembers((p) => [...p, newFamilyEmail.trim()]);
                          setNewFamilyEmail('');
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-400 text-slate-950 font-bold"
                      >
                        {tr('زیادکردن (تا ٣ کەس)', 'زێدەکرن (هەتا ٣ کەسان)')}
                      </button>
                    </div>
                    {familyMembers.map((fm) => (
                      <div key={fm} className="rounded-xl bg-slate-900 p-2.5 text-slate-200">{tr(fm)}</div>
                    ))}
                  </div>
                )}

                {/* 13. Nutritionist & Priority Support */}
                {(openModule.id === 'nutritionist_qa' || openModule.id === 'priority_support') && (
                  <div className="space-y-3">
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {supportReplies.map((r, i) => (
                        <div key={i} className="rounded-xl bg-slate-900 p-3 text-xs text-slate-200">{tr(r)}</div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input type="text" value={supportMsg} onChange={(e) => setSupportMsg(e.target.value)} placeholder={tr('پەیامەکەت بنووسە...', 'پەیاما خۆ بنڤیسە...')} className="flex-1 rounded-xl bg-slate-900 border border-white/10 p-2.5 text-xs text-white" />
                      <button
                        type="button"
                        onClick={() => {
                          if (!supportMsg.trim()) return;
                          setSupportReplies((p) => [
                            ...p,
                            `${tr('تۆ:', 'تو:')} ${supportMsg.trim()}`,
                            tr(
                              'پەیامەکەت گەیشت بە پسپۆڕ و بە زووترین کات وەڵامت دەدرێتەوە.',
                              'پەیاما تە گەهشتە پسپۆڕی و د زووترین دەمدا بەرسڤا تە دێ هێتە دان.'
                            ),
                          ]);
                          setSupportMsg('');
                        }}
                        className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-bold text-xs"
                      >
                        {tr('ناردن', 'هنارتن')}
                      </button>
                    </div>
                  </div>
                )}

                {/* 14. Monthly PDF Progress Report */}
                {openModule.id === 'pdf_monthly' && (
                  <div className="rounded-2xl bg-slate-900/90 border border-amber-400/35 p-4 space-y-3 text-xs text-slate-200">
                    <div className="font-bold text-amber-300">
                      {tr('ڕاپۆڕتی فەرمی و وردی پێشکەوتنی کوردفیت (KurdFit)', 'ڕاپۆڕتا فەرمی و هویر یا پێشکەفتنا کوردفیت (KurdFit)')}
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {tr(
                        'هەموو داتای کێش، کالۆری، کاربی سافی، ئاو، کیتۆن، ژەمە خۆراکییەکان و مێژووی ڕۆژانت بە لۆگۆی فەرمی چاپ بکە یان وەک PDF پاشەکەوتی بکە.',
                        'هەمی داتایێن سەنگی، کالۆری، کاربا سافی، ئاڤ، کیتۆن، دانێن خوارنێ و مێژووا ڕۆژێن خۆ ب لۆگۆیێ فەرمی چاپ بکە یان وەک PDF هەلگرە.'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenModule(null);
                        if (onPrintReport) onPrintReport();
                        else window.print();
                      }}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold text-xs flex items-center gap-2"
                    >
                      <FileText className="w-4 h-4" aria-hidden="true" />
                      {tr('کردنەوەی ڕاپۆڕت و چاپکردن (PDF)', 'ڤەکرنا ڕاپۆڕتێ و چاپکرن (PDF)')}
                    </button>
                  </div>
                )}

                {/* Generic detailed confirmation for remaining specialized modules */}
                {![
                  'macro_calc',
                  'ketone_track',
                  'keto_bakery',
                  'weekly_planner',
                  'smart_shopping',
                  'muscle_3d',
                  'video_4k',
                  'workout_log',
                  'rest_audio',
                  'workout_music',
                  'body_measure',
                  'ai_form_cam',
                  'family_plan',
                  'nutritionist_qa',
                  'priority_support',
                  'pdf_monthly',
                ].includes(openModule.id) && (
                  <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 space-y-2 text-xs text-slate-200 leading-relaxed">
                    <div className="font-bold text-lime-300">
                      {tr('چالاککراوە لە هەژماری VIPـدا', 'هاتیە چالاککرن د هەژمارا VIP دا')}
                    </div>
                    <p>{tr(openModule.descKu)}</p>
                    <p className="text-slate-400">
                      {tr(
                        'هەموو زانیاری و پاشەکەوتەکانی ئەم بەشە بە شێوەی ئۆتۆماتیکی بە هەژماری گۆگڵەکەتەوە بەستراونەتەوە.',
                        'هەمی پێزانین و هەلگرتنێن ڤێ پشکێ ب شێوەیەکێ ئۆتۆماتیک ب هەژمارا گۆگڵا تەڤە گرێداینە.'
                      )}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
