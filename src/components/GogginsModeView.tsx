import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Camera,
  CheckCircle2,
  Compass,
  Crown,
  Download,
  Dumbbell,
  Eye,
  Flame,
  HeartHandshake,
  ImagePlus,
  Lock,
  Play,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  Square,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  DailyLog,
  Goggins100Feature,
  GogginsCategoryId,
  GogginsFitnessLevel,
  GogginsGoal,
  GogginsPhotoEntry,
  GogginsProfileState,
  GogginsWorkoutSession,
  NavTab,
  UserProfile,
} from '../types/zindoofit';
import {
  getAgeCalibration,
  getDisciplineRankInfo,
  GOGGINS_100_FEATURES,
  GOGGINS_CATEGORIES,
} from '../data/goggins100Features';
import { GogginsOnboardingModal } from './GogginsOnboardingModal';
import {
  CAMERA_EXERCISES,
  FREE_CAMERA_EXERCISE_IDS,
  GogginsCameraWorkoutModal,
} from './GogginsCameraWorkoutModal';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';
import { ProBadge } from './ProfileAndMemberModal';
import { MotivationSupportAiCard } from './MotivationSupportAiCard';
import { TacticalStudioView } from './TacticalStudioView';
import { APP_MEDIA } from '../assets/media';

export type GogginsHubSection = 'overview' | 'camera' | 'tactical' | 'transformation' | 'catalog';

const FREE_GOGGINS_TOOL_KEYS = new Set<string>([
  'cam_body_pose',
  'cam_framing',
  'cam_pushups',
  'cam_squats',
  'cam_cues',
  'cam_summary',
  'mind_briefing',
  'mind_mirror',
  'mind_cookie_jar',
  'mind_anti_excuse',
  'mind_breathing',
  'keto_macros',
  'keto_water',
  'cond_100_pushups',
  'cond_100_squats',
  'cond_running',
  'trans_baseline_photo',
  'trans_privacy',
  'trans_trial_banner',
  'trans_checkout',
  'trans_price_breakdown',
  'trans_code_validation',
  'trans_offline_cache',
]);

interface GogginsModeViewProps {
  userUid: string;
  displayName: string;
  profile: UserProfile | null;
  todayLog: DailyLog;
  isVipEffective: boolean;
  trialDaysLeft: number;
  pushupProDaysLeft?: number;
  trialUsed: boolean;
  initialSection?: GogginsHubSection;
  gogginsState: GogginsProfileState | null;
  photos: GogginsPhotoEntry[];
  workouts: GogginsWorkoutSession[];
  onCompleteOnboarding: (payload: {
    age: number;
    fitnessLevel: GogginsFitnessLevel;
    goal: GogginsGoal;
    baselineImageData: string;
    weightKg?: number;
    noteKu?: string;
  }) => Promise<void>;
  onSaveStatePatch: (patch: Partial<GogginsProfileState>) => Promise<void>;
  onAddPhoto: (payload: { imageData: string; weightKg?: number; noteKu?: string }) => Promise<void>;
  onLogWorkout: (payload: {
    exerciseId: string;
    exerciseTitleKu: string;
    reps: number;
    durationSec: number;
    accuracyPct: number;
    strictMode: boolean;
    cameraUsed: boolean;
    unbrokenPushups?: number;
    distanceKm?: number;
    notesKu?: string;
  }) => Promise<void>;
  onClaim100PushupProReward?: (payload: {
    reps: number;
    durationSec: number;
    accuracyPct: number;
    strictMode: boolean;
    unbrokenPushups: number;
    notesKu?: string;
  }) => Promise<void>;
  onStartFreeTrial: () => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
  onPrintReport?: () => void;
}

const ANTI_EXCUSES_KU = [
  'هیچ کەس نایەت ڕزگارت بکات — ئێستا هەستە و دەست پێبکە!',
  'کاتێک مێشکت دەڵێت «بەسە»، تۆ تەنها ٤٠٪ی توانات بەکارهێناوە. ٦٠٪ت ماوە!',
  'ئەو ڕۆژانەی حەزت لێ نییە، هەر ئەو ڕۆژانەن کە جەنگاوەر دروست دەکەن.',
  'نموونە بۆ خۆت دروست مەکە — سەرکەوتن لە دەرەوەی ناوچەی ئارامییە.',
  'کێ بەلەمەکان هەڵدەگرێت؟ تۆ! تەنها ١٠ خولەک دەست پێبکە.',
];

const CALLOUS_MISSIONS_KU = [
  '٥٠ شناو + ٥٠ سکوات بەبێ سەیرکردنی مۆبایل.',
  'خۆشۆردن بە ئاوی سارد بۆ ٩٠ چرکە و کۆنترۆڵی هەناسە.',
  '١٥ خولەک پیاسەکردن یان ڕاکردن بێ مۆسیقا، تەنها بیرکردنەوە لە ئامانج.',
  '٣ کاتژمێر دوورکەوتنەوە لە تۆڕە کۆمەڵایەتییەکان.',
  'تەواوکردنی ٢ خولەک پلانک بێ وەستان لە کۆتایی ڕۆژدا.',
];

async function compressProgressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        const maxDim = 760;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas_failed'));
          return;
        }
        ctx.fillStyle = '#070A0F';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let q = 0.76;
        let url = canvas.toDataURL('image/jpeg', q);
        while (url.length > 185000 && q > 0.25) {
          q -= 0.1;
          url = canvas.toDataURL('image/jpeg', q);
        }
        if (url.length > 205000) {
          reject(new Error('too_large'));
          return;
        }
        resolve(url);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const GogginsModeView: React.FC<GogginsModeViewProps> = ({
  userUid,
  displayName,
  profile,
  todayLog,
  isVipEffective,
  trialDaysLeft,
  pushupProDaysLeft = 0,
  trialUsed,
  initialSection,
  gogginsState,
  photos,
  workouts,
  onCompleteOnboarding,
  onSaveStatePatch,
  onAddPhoto,
  onLogWorkout,
  onClaim100PushupProReward,
  onStartFreeTrial,
  onNavigateTab,
  onPrintReport,
}) => {
  const [hubTab, setHubTab] = useState<GogginsHubSection>(initialSection || 'overview');
  const [lockedPreviewTactical, setLockedPreviewTactical] = useState(initialSection === 'tactical');
  const [proGateFeature, setProGateFeature] = useState<Goggins100Feature | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [savingOnboarding, setSavingOnboarding] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraExerciseId, setCameraExerciseId] = useState('pushups');

  const [activeCategory, setActiveCategory] = useState<GogginsCategoryId | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFeature, setActiveFeature] = useState<Goggins100Feature | null>(null);
  const [antiExcuseBanner, setAntiExcuseBanner] = useState<string | null>(null);

  useEffect(() => {
    if (initialSection) {
      setHubTab(initialSection);
      if (initialSection === 'tactical') {
        setLockedPreviewTactical(true);
      }
    }
  }, [initialSection]);

  // Interactive Transformation Slider & Measurements
  const [compareSlider, setCompareSlider] = useState(50);
  const [selectedAfterIdx, setSelectedAfterIdx] = useState(0);
  const [progressNoteKu, setProgressNoteKu] = useState('');
  const [progressWeightKg, setProgressWeightKg] = useState<number>(profile?.weightKg || 78);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);

  // Interactive Mindset & Condition State inside Modals
  const [mirrorText, setMirrorText] = useState(gogginsState?.accountabilityMirrorNote || '');
  const [newCookieNote, setNewCookieNote] = useState('');
  const [pulledCookie, setPulledCookie] = useState<string | null>(null);
  const [contractText, setContractText] = useState(
    gogginsState?.selfContractText ||
      'بەڵێن بە خۆم دەدەم ئەم هەفتەیە هیچ ڕاهێنانێک بە ناتەواوی جێنەهێڵم و ڕێجیمی کیتۆ تێکنەدەم.'
  );
  const [weaknessText, setWeaknessText] = useState(gogginsState?.weaknessTrackerText || '');
  const [newFearText, setNewFearText] = useState('');
  const [callousMission, setCallousMission] = useState(CALLOUS_MISSIONS_KU[0]);
  const [morningChecks, setMorningChecks] = useState<boolean[]>([false, false, false, false, false]);
  const [nightlyAuditScore, setNightlyAuditScore] = useState<number>(8);
  const [auditSavedMsg, setAuditSavedMsg] = useState<string | null>(null);

  // Timers (Cold shower, Breathing, 40% rule, Focus Boats, EMOM/Tabata/AMRAP)
  const [timerSec, setTimerSec] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLabelKu, setTimerLabelKu] = useState('تایمەری تەرکیز');
  const [runDistKm, setRunDistKm] = useState(4);
  const [runMin, setRunMin] = useState(28);

  // Measurements
  const [waistCm, setWaistCm] = useState<number>(gogginsState?.waistCm || 88);
  const [chestCm, setChestCm] = useState<number>(gogginsState?.chestCm || 102);
  const [armCm, setArmCm] = useState<number>(gogginsState?.armCm || 36);
  const [measureWeight, setMeasureWeight] = useState<number>(gogginsState?.weightKg || profile?.weightKg || 80);
  const [measureSaved, setMeasureSaved] = useState(false);

  // Custom Workout Builder (Feature 79)
  const [customIds, setCustomIds] = useState<string[]>(['pushups', 'squats', 'plank', 'burpees']);

  // Track if onboarding auto-opened on first entry
  const autoOpenedRef = useRef(false);

  const baselinePhoto = useMemo(
    () => photos.find((p) => p.kind === 'baseline') || photos[photos.length - 1] || null,
    [photos]
  );
  const progressPhotos = useMemo(
    () => photos.filter((p) => p.id !== baselinePhoto?.id),
    [photos, baselinePhoto?.id]
  );
  const activeAfterPhoto = progressPhotos[selectedAfterIdx] || baselinePhoto;

  const isUnlocked = Boolean(gogginsState?.onboardingCompleted && baselinePhoto);

  useEffect(() => {
    if (!isUnlocked && !autoOpenedRef.current && initialSection !== 'tactical') {
      autoOpenedRef.current = true;
      setOnboardingOpen(true);
    }
  }, [isUnlocked, initialSection]);

  useEffect(() => {
    if (gogginsState) {
      if (gogginsState.accountabilityMirrorNote) setMirrorText(gogginsState.accountabilityMirrorNote);
      if (gogginsState.selfContractText) setContractText(gogginsState.selfContractText);
      if (gogginsState.weaknessTrackerText) setWeaknessText(gogginsState.weaknessTrackerText);
      if (gogginsState.waistCm) setWaistCm(gogginsState.waistCm);
      if (gogginsState.chestCm) setChestCm(gogginsState.chestCm);
      if (gogginsState.armCm) setArmCm(gogginsState.armCm);
      if (gogginsState.weightKg) setMeasureWeight(gogginsState.weightKg);
    }
  }, [gogginsState]);

  // Countdown Timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Offline localStorage cache sync (Feature 100)
  useEffect(() => {
    try {
      localStorage.setItem(
        `kurdfit_goggins_cache_${userUid}`,
        JSON.stringify({
          cachedAt: Date.now(),
          gogginsState,
          workoutsCount: workouts.length,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [userUid, gogginsState, workouts.length]);

  const age = gogginsState?.age || profile?.age || 26;
  const fitnessLevel: GogginsFitnessLevel = gogginsState?.fitnessLevel || 'intermediate';
  const goal: GogginsGoal = gogginsState?.goal || 'mental_strength';
  const calibration = useMemo(() => getAgeCalibration(age, fitnessLevel, goal), [age, fitnessLevel, goal]);

  const totalReps = gogginsState?.totalVerifiedReps || workouts.reduce((s, w) => s + (w.reps || 0), 0);
  const totalMinutes = gogginsState?.totalWorkoutMinutes || Math.round(workouts.reduce((s, w) => s + (w.durationSec || 0), 0) / 60);
  const totalDistKm = gogginsState?.totalDistanceKm || workouts.reduce((s, w) => s + (w.distanceKm || 0), 0);
  const streakDays = gogginsState?.streakDays || profile?.streakDays || 0;
  const rankInfo = useMemo(() => getDisciplineRankInfo(totalReps, streakDays), [totalReps, streakDays]);

  const completedFeatureIds = gogginsState?.completedFeatureIds || [];

  const markFeatureCompleted = async (featureId: number) => {
    if (!isUnlocked) return;
    if (completedFeatureIds.includes(featureId)) return;
    const next = [...completedFeatureIds, featureId].slice(-100);
    await onSaveStatePatch({ completedFeatureIds: next });
  };

  const filteredFeatures = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return GOGGINS_100_FEATURES.filter((f) => {
      const catMatch = activeCategory === 'ALL' || f.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        String(f.id).includes(q) ||
        f.titleKu.toLowerCase().includes(q) ||
        f.descKu.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchTerm]);

  const openFeatureTool = (feat: Goggins100Feature) => {
    if (!isVipEffective && !FREE_GOGGINS_TOOL_KEYS.has(feat.toolKey)) {
      setProGateFeature(feat);
      return;
    }
    void markFeatureCompleted(feat.id);
    if (feat.category === 'A') {
      const idMap: Record<string, string> = {
        cam_pushups: 'pushups',
        cam_squats: 'squats',
        cam_plank: 'plank',
        cam_burpees: 'burpees',
        cam_lunges: 'lunges',
        cam_situps: 'situps',
        cam_mountain_climbers: 'mountain_climbers',
        cam_jumping_jacks: 'jumping_jacks',
        cam_wall_sit: 'wall_sit',
        cam_pullups: 'pullups',
        cam_pike_pushups: 'pike_pushups',
        cam_high_knees: 'high_knees',
        cam_glute_bridge: 'glute_bridge',
      };
      setCameraExerciseId(idMap[feat.toolKey] || 'pushups');
      setCameraModalOpen(true);
      return;
    }
    if (feat.toolKey === 'cond_100_pushups') {
      setCameraExerciseId('pushups');
      setCameraModalOpen(true);
      return;
    }
    if (feat.toolKey === 'cond_100_squats') {
      setCameraExerciseId('squats');
      setCameraModalOpen(true);
      return;
    }
    setActiveFeature(feat);
  };

  const handleUploadProgressPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoFeedback(null);
    try {
      const imageData = await compressProgressPhoto(file);
      await onAddPhoto({
        imageData,
        weightKg: progressWeightKg,
        noteKu: progressNoteKu.trim() || 'وێنەی بەرەوپێشچوونی نوێ',
      });
      setProgressNoteKu('');
      setPhotoFeedback('وێنەی نوێ بە پاراستنی تەواو پاشەکەوت کرا!');
    } catch {
      setPhotoFeedback('نەتوانرا وێنەکە پەسەند بکرێت؛ وێنەیەکی تر هەڵبژێرە.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleExportTransformationCard = () => {
    if (!baselinePhoto) return;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 520;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#070A0F';
    ctx.fillRect(0, 0, 900, 520);
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 872, 492);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 26px Vazirmatn, sans-serif';
    ctx.fillText(`KurdFit — دۆخی دەیڤد گۆگینز | ${displayName}`, 40, 58);
    ctx.fillStyle = '#A3E635';
    ctx.font = 'bold 19px JetBrains Mono, monospace';
    ctx.fillText(`Verified Reps: ${totalReps}   |   Streak: ${streakDays} Days   |   Rank: ${rankInfo.rankKu}`, 40, 96);

    const drawLogoAndDownload = () => {
      const logoImg = new Image();
      const finishDownload = () => {
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `kurdfit-goggins-${new Date().toISOString().slice(0, 10)}.png`;
        a.click();
      };
      logoImg.onload = () => {
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(796, 26, 68, 68, 14);
        } else {
          ctx.rect(796, 26, 68, 68);
        }
        ctx.fill();
        ctx.drawImage(logoImg, 800, 30, 60, 60);
        ctx.restore();
        finishDownload();
      };
      logoImg.onerror = finishDownload;
      logoImg.src = APP_MEDIA.kurdfitLogo;
    };

    const img1 = new Image();
    img1.onload = () => {
      ctx.drawImage(img1, 40, 130, 380, 340);
      if (activeAfterPhoto && activeAfterPhoto.imageData !== baselinePhoto.imageData) {
        const img2 = new Image();
        img2.onload = () => {
          ctx.drawImage(img2, 480, 130, 380, 340);
          drawLogoAndDownload();
        };
        img2.onerror = drawLogoAndDownload;
        img2.src = activeAfterPhoto.imageData;
      } else {
        drawLogoAndDownload();
      }
    };
    img1.src = baselinePhoto.imageData;
  };

  // Show locked onboarding gate until baseline photo & age onboarding are completed,
  // while keeping Motivation AI & Free Tactical GPS available right below
  if (!isUnlocked) {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-orange-500/45 bg-gradient-to-br from-[#120C0A] via-slate-950 to-[#080B12] p-6 sm:p-10 text-center space-y-5 shadow-2xl">
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-2">
              <KurdFitLogoBadge size="md" />
              {isVipEffective && <ProBadge />}
            </div>
            <div className="mx-auto w-14 h-14 rounded-2xl bg-orange-500/20 border border-orange-400/50 flex items-center justify-center text-orange-400">
              <Lock className="w-7 h-7" aria-hidden="true" />
            </div>
          </div>
          <div className="space-y-2 max-w-2xl mx-auto">
            <div className="text-xs font-extrabold text-orange-400">ناوەندی یەکگرتووی گۆگێنز و تاکتیکی</div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              بەخێربێیت، {displayName} — سەرەتا ئامادەکاریی دەستپێک تەواو بکە
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              پێش کردنەوەی تەواوی ١٠٠ تایبەتمەندییەکە و کامێرای ١٠٠ شناو، پێویستە تەمەن، ئاست، ئامانج و{' '}
              <strong className="text-amber-300">وێنەی تەواوی جەستەی ڕۆژی یەکەم</strong> تۆمار بکەیت. زیرەکی دەستکردی هاندان و نەخشەی GPS بە خۆڕایی لە خوارەوە کراوەن!
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="px-7 py-4 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-400 to-lime-400 text-slate-950 font-extrabold text-sm sm:text-base hover:brightness-105 transition-all shadow-xl shadow-orange-500/25 inline-flex items-center gap-2"
            >
              <Flame className="w-5 h-5" />
              <span>دەستپێکردنی خێرا: پێشوازی، تەمەن و وێنەی سەرەتا</span>
            </button>
            <button
              type="button"
              onClick={() => setLockedPreviewTactical((v) => !v)}
              className="px-6 py-4 rounded-2xl bg-red-500/15 border border-red-400/45 text-red-200 font-extrabold text-sm hover:bg-red-500/25 transition-colors flex items-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>{lockedPreviewTactical ? 'داخستنی ستۆدیۆی تاکتیکی (١٠٧)' : 'کردنەوەی نەخشەی GPS و تاکتیکی (١٠٧)'}</span>
            </button>
          </div>
        </div>

        <MotivationSupportAiCard
          displayName={displayName}
          age={profile?.age}
          streakDays={profile?.streakDays}
          userUid={userUid}
          isProActive={isVipEffective}
          trialUsed={trialUsed}
          onStartFreeTrial={onStartFreeTrial}
          onOpenProUpgrade={() => onNavigateTab('vip')}
        />

        {lockedPreviewTactical && (
          <TacticalStudioView
            userUid={userUid}
            displayName={displayName}
            profile={profile}
            todayLog={todayLog}
            gogginsState={gogginsState}
            isProActive={isVipEffective}
            embeddedInHub
            trialUsed={trialUsed}
            onStartFreeTrial={onStartFreeTrial}
            onOpenProUpgrade={() => onNavigateTab('vip')}
            onLogWorkout={onLogWorkout}
            onNavigateTab={onNavigateTab}
            onOpenGogginsCamera={() => {
              setOnboardingOpen(true);
            }}
          />
        )}

        <GogginsOnboardingModal
          open={onboardingOpen}
          displayName={displayName}
          initialAge={profile?.age}
          initialWeightKg={profile?.weightKg}
          saving={savingOnboarding}
          onClose={() => setOnboardingOpen(false)}
          onComplete={async (payload) => {
            setSavingOnboarding(true);
            try {
              await onCompleteOnboarding(payload);
              setOnboardingOpen(false);
            } finally {
              setSavingOnboarding(false);
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Trial / PRO Subscription & 100-Pushup Challenge Status Banner */}
      <div
        className={`rounded-2xl p-4 sm:p-5 border flex flex-wrap items-center justify-between gap-4 ${
          isVipEffective
            ? 'bg-gradient-to-r from-amber-500/15 via-slate-900 to-emerald-500/10 border-amber-400/45'
            : 'bg-gradient-to-r from-rose-500/15 via-slate-900 to-orange-500/15 border-rose-400/45'
        }`}
      >
        <div className="flex items-center gap-3">
          <KurdFitLogoBadge size="xs" />
          <span className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
            <Crown className="w-5 h-5" />
          </span>
          <div className="text-xs space-y-1">
            <div className="font-extrabold text-white flex flex-wrap items-center gap-2">
              {isVipEffective && <ProBadge compact />}
              <span>
                {pushupProDaysLeft > 0
                  ? `پاداشتیی ١٠٠ شناوی PRO چالاکە — ${pushupProDaysLeft} ڕۆژت ماوە`
                  : trialDaysLeft > 0
                  ? `تاقیکردنەوەی خۆڕایی ٧ ڕۆژە چالاکە — ${trialDaysLeft} ڕۆژت ماوە`
                  : isVipEffective
                  ? 'ئەندامێتی PRO و VIP و دۆخی تەواوی گۆگینز و تاکتیکی چالاکە'
                  : trialUsed
                  ? 'ماوەی تاقیکردنەوەی ٧ ڕۆژە تەواو بووە — دەتوانیت بە ١٠٠ شناوی بەردەوام +٧ ڕۆژ PRO وەربگریت!'
                  : '٧ ڕۆژی بێبەرامبەری PRO + پاداشتی +٧ ڕۆژ بۆ ١٠٠ شناوی بەردەوام!'}
              </span>
            </div>
            <div className="text-slate-300">
              {isVipEffective
                ? 'هەموو ١٠٠ تایبەتمەندیی گۆگێنز، ١٠٧ تایبەتمەندیی تاکتیکی، ١٣ ڕاهێنانی کامێرا و ٣٠ پرسیاری AI لە ڕۆژێکدا کراوەن.'
                : 'بەشە بنەڕەتییەکان (شناو، سکوات، نەخشەی GPS و ٥ پرسیاری AI بۆ هەتاهەتایە) بێبەرامبەرن؛ لە PRO دەبێتە ٣٠ پرسیار لە ڕۆژێکدا.'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCameraExerciseId('pushups');
              setCameraModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-cyan-400/20 border border-cyan-400/45 text-cyan-200 font-extrabold text-xs whitespace-nowrap hover:bg-cyan-400/30 flex items-center gap-1.5"
          >
            <Award className="w-3.5 h-3.5" /> تەحەدای ١٠٠ شناو (+٧ ڕۆژ PRO)
          </button>
          {!isVipEffective && !trialUsed && (
            <button
              type="button"
              onClick={onStartFreeTrial}
              className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs whitespace-nowrap"
            >
              چالاککردنی ٧ ڕۆژی بێبەرامبەر
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('vip')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-extrabold text-xs whitespace-nowrap"
          >
            {isVipEffective ? 'بەڕێوەبردنی PRO / VIP و داشکاندن' : 'چوون بۆ PRO + کۆدی داشکاندن'}
          </button>
        </div>
      </div>

      {/* Unified Goggins + Tactical 5-Tab Workspace Navigation */}
      <nav
        aria-label="بەشەکانی گۆگێنز و تاکتیکی"
        className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-slate-950/90 border border-white/10"
      >
        {(
          [
            { id: 'overview', label: 'سەرەتا و AI هاندان', icon: HeartHandshake, badge: isVipEffective ? 'PRO ٣٠/ڕۆژ' : '٥ بێبەرامبەر' },
            { id: 'camera', label: 'کامێرا و ١٠٠ شناو', icon: Camera, badge: '١٣ جووڵە' },
            { id: 'tactical', label: 'نەخشە و تاکتیکی (١٠٧)', icon: Compass, badge: 'GPS' },
            { id: 'transformation', label: 'گۆڕانکاری پێش/پاش', icon: Eye, badge: 'PRO' },
            { id: 'catalog', label: '١٠٠ تایبەتمەندیی گۆگێنز', icon: Zap, badge: 'پێڕست' },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = hubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHubTab(tab.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all whitespace-nowrap ${
                active
                  ? tab.id === 'tactical'
                    ? 'bg-red-500 text-white shadow-lg shadow-red-500/25'
                    : 'bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 shadow-lg shadow-orange-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  active
                    ? 'bg-black/20 text-current'
                    : tab.badge === 'PRO' && !isVipEffective
                    ? 'bg-amber-400/20 text-amber-300'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: Overview, Age-Calibrated Briefing & Dedicated Motivation & Support AI */}
      {hubTab === 'overview' && (
        <div className="space-y-6">
          <section className="grid lg:grid-cols-12 gap-6 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-8 rounded-3xl border border-orange-500/40 bg-gradient-to-br from-[#120B09] via-[#0B0F17] to-[#070A0F] p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-2xl"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-orange-400 flex items-center gap-2">
                    <KurdFitLogoBadge size="xs" />
                    <Flame className="w-4 h-4" /> گۆگێنز و تاکتیکی (کوردفیت) · تەمەن: {age} ساڵ
                    {isVipEffective && <ProBadge compact />}
                  </span>
                  <span className="font-mono-num font-bold text-amber-300">
                    پلە: {rankInfo.rankKu}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                  بەخێربێیتەوە، <span className="text-orange-400">{displayName}</span> — ئامادەیت سنوور بشکێنیت؟
                </h1>

                <p className="text-sm text-slate-300 leading-relaxed">{calibration.briefingKu}</p>
                <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5">
                  سەلامەتیی تەمەن ({calibration.bracketLabelKu}): {calibration.safetyNoteKu}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCameraExerciseId('pushups');
                    setCameraModalOpen(true);
                  }}
                  className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-lime-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-cyan-400/20"
                >
                  <Camera className="w-4 h-4" />
                  <span>دەستپێکردنی شناو بە کامێرا (١٠٠ شناو = +٧ ڕۆژ PRO)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHubTab('tactical')}
                  className="px-4 py-3.5 rounded-2xl bg-red-500/20 border border-red-400/50 text-red-200 font-extrabold text-xs sm:text-sm hover:bg-red-500/30 flex items-center gap-2"
                >
                  <Compass className="w-4 h-4 text-red-400" />
                  <span>نەخشەی GPS و تاکتیکی (١٠٧)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const currIdx = antiExcuseBanner ? ANTI_EXCUSES_KU.indexOf(antiExcuseBanner) : -1;
                    const msg = ANTI_EXCUSES_KU[(currIdx + 1) % ANTI_EXCUSES_KU.length];
                    setAntiExcuseBanner(msg);
                  }}
                  className="px-4 py-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-200 font-extrabold text-xs hover:bg-rose-500/25 flex items-center gap-2"
                >
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  <span>دژی بیانوو</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnboardingOpen(true)}
                  className="px-4 py-3.5 rounded-2xl bg-slate-900 border border-white/15 text-slate-200 font-bold text-xs hover:border-orange-400/50"
                >
                  تەمەن و ئاست
                </button>
              </div>

              {antiExcuseBanner && (
                <div className="rounded-2xl bg-rose-500/20 border border-rose-400 p-4 text-sm font-extrabold text-white flex items-center justify-between gap-3">
                  <span>{antiExcuseBanner}</span>
                  <button
                    type="button"
                    onClick={() => setAntiExcuseBanner(null)}
                    className="text-xs text-rose-200 underline shrink-0"
                  >
                    بەڵێ، ئێستا دەیکەم
                  </button>
                </div>
              )}
            </motion.div>

            {/* Right KPI & Rank Card */}
            <div className="lg:col-span-4 rounded-3xl border border-white/10 bg-slate-950/90 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" /> پلەی دیسیپلین و پێشکەوتن
                  </span>
                  <span className="font-mono-num text-lime-300 font-bold">{rankInfo.progressPct}%</span>
                </div>
                <div className="text-base font-extrabold text-white">{rankInfo.rankKu}</div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-lime-400 transition-all duration-500"
                    style={{ width: `${rankInfo.progressPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-400">پلەی داهاتوو: {rankInfo.nextRankKu}</div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono-num">
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">زنجیرەی ڕۆژان</div>
                  <div className="text-2xl font-extrabold text-orange-400">{streakDays} ڕۆژ</div>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">جووڵەی کامێرا</div>
                  <div className="text-2xl font-extrabold text-lime-400">{totalReps}</div>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">کاتژمێر / خولەک</div>
                  <div className="text-xl font-extrabold text-cyan-300">{totalMinutes} خولەک</div>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">تایبەتمەندیی کراوە</div>
                  <div className="text-xl font-extrabold text-fuchsia-300">{completedFeatureIds.length} / ١٠٠</div>
                </div>
              </div>
            </div>
          </section>

          {/* Dedicated Motivation & Support AI Card (5 free forever, 30/day for PRO) */}
          <MotivationSupportAiCard
            displayName={displayName}
            age={age}
            streakDays={streakDays}
            userUid={userUid}
            isProActive={isVipEffective}
            trialUsed={trialUsed}
            onStartFreeTrial={onStartFreeTrial}
            onOpenProUpgrade={() => onNavigateTab('vip')}
          />
        </div>
      )}

      {/* TAB 2: Camera Exercises & 100 Consecutive Pushups +7d PRO Challenge */}
      {hubTab === 'camera' && (
        <section className="space-y-5">
          <div className="rounded-3xl border border-emerald-400/40 bg-gradient-to-r from-emerald-500/15 via-slate-950 to-cyan-500/15 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                <Award className="w-4 h-4" /> تەحەدای پاڵەوانان (خۆڕایی بۆ هەمووان)
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                ١٠٠ شناوی بەردەوام بەبێ وەستان بە کامێرا = +٧ ڕۆژ PRO بێبەرامبەر!
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                ئەگەر لە دانیشتنێکدا بێ وەستان، بێ پشوو و تەنها بە دۆزینەوەی ڕاستەقینەی کامێرا ١٠٠ شناو لەسەریەک لێبدەیت، هەژمارەکەت خۆکارانە ٧ ڕۆژی تر ئەندامێتی PRO بە بێبەرامبەر وەردەگرێت!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCameraExerciseId('pushups');
                setCameraModalOpen(true);
              }}
              className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Camera className="w-5 h-5" /> دەستپێکردنی تەحەدای ١٠٠ شناو
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {CAMERA_EXERCISES.map((ex) => {
              const isFreeEx = FREE_CAMERA_EXERCISE_IDS.has(ex.id);
              const lockedEx = !isVipEffective && !isFreeEx;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setCameraExerciseId(ex.id);
                    setCameraModalOpen(true);
                  }}
                  className={`text-right rounded-2xl p-4 border transition-all space-y-2 ${
                    lockedEx
                      ? 'bg-slate-950/80 border-amber-400/30 hover:border-amber-400/60'
                      : 'bg-slate-900/90 border-white/10 hover:border-cyan-400/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-cyan-300 flex items-center gap-1">
                      <Dumbbell className="w-3.5 h-3.5" /> {ex.isHold ? 'تایمەری کامێرا' : 'ژماردنی کامێرا'}
                    </span>
                    {isFreeEx ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold">
                        بێبەرامبەر
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-black flex items-center gap-1">
                        {lockedEx && <Lock className="w-2.5 h-2.5" />} PRO
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-extrabold text-white">{ex.titleKu}</div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{ex.formTipKu}</p>
                </button>
              );
            })}
          </div>

          {workouts.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-slate-950/90 p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-white">دوایین ڕاهێنانە تۆمارکراوەکان ({workouts.length})</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {workouts.slice(0, 6).map((w, idx) => (
                  <div key={w.id || idx} className="p-3 rounded-xl bg-slate-900 border border-white/10 space-y-1">
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>{w.exerciseTitleKu}</span>
                      <span className="font-mono-num text-lime-400">{w.reps}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      {w.dateKey} · وردی {w.accuracyPct}%{w.unbrokenPushups ? ` · بەردەوام: ${w.unbrokenPushups}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Merged Tactical Studio (107 Features + Live GPS Map) */}
      {hubTab === 'tactical' && (
        <TacticalStudioView
          userUid={userUid}
          displayName={displayName}
          profile={profile}
          todayLog={todayLog}
          gogginsState={gogginsState}
          isProActive={isVipEffective}
          embeddedInHub
          trialUsed={trialUsed}
          onStartFreeTrial={onStartFreeTrial}
          onOpenProUpgrade={() => onNavigateTab('vip')}
          onLogWorkout={onLogWorkout}
          onNavigateTab={onNavigateTab}
          onOpenGogginsCamera={() => {
            setCameraExerciseId('pushups');
            setCameraModalOpen(true);
          }}
        />
      )}

      {/* TAB 4: Private Before & After Transformation Comparison Slider & Measurements [PRO] */}
      {hubTab === 'transformation' && (
        !isVipEffective ? (
          <section className="rounded-3xl border border-amber-400/40 bg-slate-950/90 p-6 sm:p-10 text-center space-y-4">
            <div className="flex items-center justify-center gap-2">
              <span className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Lock className="w-6 h-6" />
              </span>
              <ProBadge />
            </div>
            <h2 className="text-xl font-extrabold text-white">
              ستۆدیۆی گۆڕانکاری (پێش/پاش و داونلۆدی کارت) تایبەتە بە PRO
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              وێنەی ڕۆژی یەکەمت بە تەواوی پارێزراوە. بۆ کردنەوەی سلایدەری بەراوردی پێش/پاش، تۆمارکردنی پێوانە سانتیمەترییەکان و داونلۆدی کارتی گۆڕانکاری، ٧ ڕۆژی بێبەرامبەر چالاک بکە یان ١٠٠ شناو لە کامێرادا تەواو بکە!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {!trialUsed && (
                <button
                  type="button"
                  onClick={onStartFreeTrial}
                  className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs"
                >
                  چالاککردنی ٧ ڕۆژی بێبەرامبەر
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCameraExerciseId('pushups');
                  setCameraModalOpen(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-cyan-400/20 border border-cyan-400/45 text-cyan-200 font-extrabold text-xs"
              >
                ١٠٠ شناو = +٧ ڕۆژ PRO
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('vip')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-extrabold text-xs"
              >
                کردنەوەی PRO / VIP
              </button>
            </div>
          </section>
        ) : (
      <section className="rounded-3xl border border-white/10 bg-slate-950/90 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <Eye className="w-5 h-5 text-lime-400" />
              بەراوردکردنی وێنەی پێش و پاش و پێوانەکانی جەستە (تەنها تایبەت بۆ خۆت)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              پاراستنی ١٠٠٪ نهێنی: وێنەکان تەنها لە هەژمارەکەی خۆتدا دەکرێنەوە و کەس ناتوانێت بیبینێت.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportTransformationCard}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/15 hover:border-amber-400/50 text-xs font-bold text-amber-200 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> داونلۆدی کارتی پێش و پاش
            </button>
            {onPrintReport && (
              <button
                type="button"
                onClick={onPrintReport}
                className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/15 hover:border-cyan-400/50 text-xs font-bold text-cyan-200 flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> چاپکردنی ڕاپۆڕت
              </button>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Slider Comparison */}
          <div className="lg:col-span-6 space-y-3">
            <div className="relative h-72 sm:h-80 rounded-2xl overflow-hidden border border-white/15 bg-black select-none">
              {/* After Photo (Full Background) */}
              {activeAfterPhoto && (
                <img
                  src={activeAfterPhoto.imageData}
                  alt="وێنەی ئێستا"
                  className="absolute inset-0 w-full h-full object-contain bg-black"
                />
              )}
              {/* Before Baseline Photo (Clipped by Slider %) */}
              {baselinePhoto && (
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - compareSlider}% 0 0)` }}
                >
                  <img
                    src={baselinePhoto.imageData}
                    alt="وێنەی ڕۆژی یەکەم"
                    className="w-full h-full object-contain bg-black"
                  />
                </div>
              )}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-lime-400 shadow-[0_0_10px_rgba(163,230,53,0.9)] pointer-events-none"
                style={{ right: `${compareSlider}%` }}
              />
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/80 text-[11px] font-bold text-orange-300 border border-orange-400/40">
                پێش (ڕۆژی یەکەم · {baselinePhoto?.dateKey})
              </span>
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/80 text-[11px] font-bold text-lime-300 border border-lime-400/40">
                پاش ({activeAfterPhoto?.dateKey || 'ئەمڕۆ'})
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-400 whitespace-nowrap">سلایدەری بەراورد:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={compareSlider}
                onChange={(e) => setCompareSlider(Number(e.target.value))}
                className="flex-1 accent-lime-400"
              />
              <span className="font-mono-num font-bold text-lime-300">{compareSlider}%</span>
            </div>

            {progressPhotos.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {progressPhotos.map((p, idx) => (
                  <button
                    key={p.id || idx}
                    type="button"
                    onClick={() => setSelectedAfterIdx(idx)}
                    className={`shrink-0 rounded-xl overflow-hidden border-2 p-0.5 ${
                      selectedAfterIdx === idx ? 'border-lime-400' : 'border-white/10 opacity-70'
                    }`}
                  >
                    <img src={p.imageData} alt={p.dateKey} className="w-14 h-14 object-cover rounded-lg" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Add Progress Photo + Body Measurements */}
          <div className="lg:col-span-6 space-y-4 text-xs">
            <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 space-y-3">
              <div className="font-extrabold text-cyan-300 flex items-center gap-1.5">
                <Camera className="w-4 h-4" /> زیادکردنی وێنەی پێشکەوتنی نوێ (Feature 82)
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min={25}
                  max={350}
                  value={progressWeightKg}
                  onChange={(e) => setProgressWeightKg(Number(e.target.value) || 75)}
                  placeholder="کێش (کگم)"
                  className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono-num"
                />
                <input
                  type="text"
                  value={progressNoteKu}
                  onChange={(e) => setProgressNoteKu(e.target.value)}
                  placeholder="تێبینی (بۆ نموونە: ڕۆژی ٣٠)"
                  className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
                />
              </div>
              <label className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-cyan-400/20 border border-cyan-400/45 hover:bg-cyan-400/30 text-cyan-200 font-extrabold flex items-center justify-center gap-2">
                <ImagePlus className="w-4 h-4" />
                <span>{uploadingPhoto ? 'پاشەکەوت دەکرێت...' : 'هەڵبژاردنی وێنەی پێشکەوتن'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={handleUploadProgressPhoto}
                  className="sr-only"
                />
              </label>
              {photoFeedback && <div className="text-lime-300 font-bold">{photoFeedback}</div>}
            </div>

            <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 space-y-3">
              <div className="font-extrabold text-amber-300">پێوانەکانی جەستە (Feature 85)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">کێش (کگم)</label>
                  <input type="number" value={measureWeight} onChange={(e) => setMeasureWeight(Number(e.target.value) || 0)} className="w-full rounded-lg bg-slate-950 border border-white/10 p-2 text-white" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">کەمەر (سم)</label>
                  <input type="number" value={waistCm} onChange={(e) => setWaistCm(Number(e.target.value) || 0)} className="w-full rounded-lg bg-slate-950 border border-white/10 p-2 text-white" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">سنگ (سم)</label>
                  <input type="number" value={chestCm} onChange={(e) => setChestCm(Number(e.target.value) || 0)} className="w-full rounded-lg bg-slate-950 border border-white/10 p-2 text-white" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">قۆڵ (سم)</label>
                  <input type="number" value={armCm} onChange={(e) => setArmCm(Number(e.target.value) || 0)} className="w-full rounded-lg bg-slate-950 border border-white/10 p-2 text-white" />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveStatePatch({ weightKg: measureWeight, waistCm, chestCm, armCm });
                    setMeasureSaved(true);
                    window.setTimeout(() => setMeasureSaved(false), 2500);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs"
                >
                  پاشەکەوتکردنی پێوانەکان
                </button>
                {measureSaved && <span className="text-lime-300 font-bold">پاشەکەوتکرا ✓</span>}
              </div>
            </div>
          </div>
        </div>
      </section>
        )
      )}

      {/* TAB 5: Complete 100 Features Browser with Clear Free vs PRO Tiers */}
      {hubTab === 'catalog' && (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
              <Zap className="w-6 h-6 text-orange-400" />
              هەموو ١٠٠ تایبەتمەندییەکەی دۆخی دەیڤد گۆگینز (١–١٠٠)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              کلیک لە هەر تایبەتمەندییەک بکە بۆ کارپێکردنی ڕاستەوخۆ لەناو ئەپەکەدا
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="گەڕان بە ناو یان ژمارە (١–١٠٠)..."
              className="w-full rounded-xl bg-slate-900 border border-white/15 pr-9 pl-3 py-2.5 text-xs text-white"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('ALL')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border whitespace-nowrap ${
              activeCategory === 'ALL'
                ? 'bg-orange-400 text-slate-950 border-orange-300'
                : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            هەموویان (١٠٠)
          </button>
          {GOGGINS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border whitespace-nowrap ${
                activeCategory === cat.id
                  ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-extrabold'
                  : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {cat.id}: {cat.badgeTextKu}
            </button>
          ))}
        </div>

        {/* Feature Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {filteredFeatures.map((feat) => {
            const done = completedFeatureIds.includes(feat.id);
            const isFreeFeat = FREE_GOGGINS_TOOL_KEYS.has(feat.toolKey);
            const lockedFeat = !isVipEffective && !isFreeFeat;
            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => openFeatureTool(feat)}
                className={`text-right rounded-2xl p-4 border transition-all flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 ${
                  done
                    ? 'bg-slate-900/95 border-lime-400/40'
                    : lockedFeat
                    ? 'bg-slate-950/85 border-amber-400/20 hover:border-amber-400/50'
                    : 'bg-slate-900/80 border-white/10 hover:border-orange-400/50'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-num font-extrabold text-orange-400">#{feat.id} · بەشی {feat.category}</span>
                    <div className="flex items-center gap-1.5">
                      {isFreeFeat ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold text-[10px]">
                          بێبەرامبەر
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300 font-black text-[10px] inline-flex items-center gap-1">
                          {lockedFeat && <Lock className="w-2.5 h-2.5" />} PRO
                        </span>
                      )}
                      {done && <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0" />}
                    </div>
                  </div>
                  <h3 className="text-sm font-extrabold text-white leading-snug">{feat.titleKu}</h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{feat.descKu}</p>
                </div>
                <div className={`text-[11px] font-bold ${lockedFeat ? 'text-amber-300' : 'text-cyan-300'}`}>
                  {lockedFeat
                    ? 'کردنەوە بە PRO ←'
                    : feat.category === 'A'
                    ? 'کردنەوە بە کامێرا ←'
                    : 'کردنەوەی ئامراز ←'}
                </div>
              </button>
            );
          })}
        </div>
      </section>
      )}

      {/* PRO Upgrade Prompt Modal when non-PRO clicks a PRO catalog item */}
      {proGateFeature && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setProGateFeature(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-amber-400/45 bg-[#080C14] p-6 space-y-4 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center gap-2">
              <span className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                <Lock className="w-6 h-6" />
              </span>
              <ProBadge />
            </div>
            <h3 className="text-lg font-extrabold text-white">
              «{proGateFeature.titleKu}» تایبەتە بە ئەندامانی PRO
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {proGateFeature.descKu} — دەتوانیت تاقیکردنەوەی ٧ ڕۆژی بێبەرامبەر چالاک بکەیت، یان لە کامێرادا ١٠٠ شناوی بەردەوام لێبدەیت بۆ +٧ ڕۆژ PRO!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {!trialUsed && (
                <button
                  type="button"
                  onClick={() => {
                    setProGateFeature(null);
                    void onStartFreeTrial();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs"
                >
                  ٧ ڕۆژ بێبەرامبەر چالاک بکە
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setProGateFeature(null);
                  setCameraExerciseId('pushups');
                  setCameraModalOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-cyan-400/20 border border-cyan-400/45 text-cyan-200 font-extrabold text-xs"
              >
                ١٠٠ شناو = +٧ ڕۆژ PRO
              </button>
              <button
                type="button"
                onClick={() => {
                  setProGateFeature(null);
                  onNavigateTab('vip');
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-extrabold text-xs"
              >
                چوون بۆ PRO / VIP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Feature Workbench Modal for Categories B, C, D, E */}
      {activeFeature && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActiveFeature(null)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl border border-orange-400/45 bg-[#080C14] p-6 space-y-5 shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="text-xs font-mono-num font-extrabold text-orange-400">
                  تایبەتمەندیی #{activeFeature.id} · بەشی {activeFeature.category}
                </div>
                <h3 className="text-xl font-extrabold text-white mt-0.5">{activeFeature.titleKu}</h3>
                <p className="text-xs text-slate-400 mt-1">{activeFeature.descKu}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveFeature(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-slate-300 hover:text-white"
              >
                داخستن
              </button>
            </div>

            {/* Category B: Mindset & Discipline Interactive Tools */}
            {activeFeature.toolKey === 'mind_mirror' && (
              <div className="space-y-3 text-xs">
                <textarea
                  rows={4}
                  value={mirrorText}
                  onChange={(e) => setMirrorText(e.target.value)}
                  placeholder="ڕاستیی بێ فێڵ بۆ خۆت بنووسە: کام بیانووەت هەبوو و چۆن ئەمڕۆ تێکیدەشکێنیت؟"
                  className="w-full rounded-xl bg-slate-900 border border-white/15 p-3 text-white"
                />
                <button
                  type="button"
                  onClick={() => onSaveStatePatch({ accountabilityMirrorNote: mirrorText })}
                  className="px-5 py-2.5 rounded-xl bg-orange-400 text-slate-950 font-extrabold"
                >
                  پاشەکەوتکردن لە ئاوێنەی لێپرسینەوەدا
                </button>
              </div>
            )}

            {activeFeature.toolKey === 'mind_cookie_jar' && (
              <div className="space-y-3 text-xs">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCookieNote}
                    onChange={(e) => setNewCookieNote(e.target.value)}
                    placeholder="سەرکەوتنێکی سەختی خۆت تۆمار بکە..."
                    className="flex-1 rounded-xl bg-slate-900 border border-white/15 px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCookieNote.trim()) return;
                      const list = [newCookieNote.trim(), ...(gogginsState?.cookieJarNotes || [])].slice(0, 50);
                      void onSaveStatePatch({ cookieJarNotes: list });
                      setNewCookieNote('');
                    }}
                    className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
                  >
                    زیادکردن
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const list = gogginsState?.cookieJarNotes || [];
                    if (list.length === 0) {
                      setPulledCookie('هێشتا هیچ سەرکەوتنێک لە کۆکی جاردا نییە — سەرەتا دەستکەوتێکی خۆت زیاد بکە.');
                      return;
                    }
                    const currentIdx = pulledCookie ? list.indexOf(pulledCookie) : -1;
                    setPulledCookie(list[(currentIdx + 1) % list.length]);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-200 font-bold"
                >
                  دەرهێنانی یەک سەرکەوتن لە کۆکی جار 🍪
                </button>
                {pulledCookie && (
                  <div className="rounded-xl bg-amber-400/15 border border-amber-400 p-3 text-amber-100 font-bold">
                    {pulledCookie}
                  </div>
                )}
              </div>
            )}

            {activeFeature.toolKey === 'mind_callous' && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-slate-900 border border-orange-400/40 p-4 text-sm font-bold text-orange-200">
                  {callousMission}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (CALLOUS_MISSIONS_KU.indexOf(callousMission) + 1) % CALLOUS_MISSIONS_KU.length;
                    setCallousMission(CALLOUS_MISSIONS_KU[nextIdx]);
                  }}
                  className="px-4 py-2 rounded-xl bg-orange-400 text-slate-950 font-extrabold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> ئەرکی ناخۆشی نوێ پیشان بدە
                </button>
              </div>
            )}

            {['mind_rule40', 'mind_boats', 'mind_cold_shower', 'mind_breathing', 'cond_emom', 'cond_amrap', 'cond_tabata', 'cond_grip', 'cond_nasal'].includes(activeFeature.toolKey) && (
              <div className="space-y-4 text-center">
                <div className="text-xs font-bold text-cyan-300">{timerLabelKu}</div>
                <div className="text-5xl font-mono-num font-extrabold text-lime-400">
                  {Math.floor(timerSec / 60)}:{String(timerSec % 60).padStart(2, '0')}
                </div>
                <div className="flex flex-wrap justify-center gap-2 text-xs">
                  {[
                    { sec: 60, lbl: '٦٠چ (هەناسە/سارد)' },
                    { sec: 120, lbl: '٢ خولەک (ئاو سارد/ڕاگرتن)' },
                    { sec: 240, lbl: '٤ خولەک (Tabata 20/10)' },
                    { sec: 600, lbl: '١٠ خولەک (EMOM / AMRAP)' },
                    { sec: 1500, lbl: '٢٥ خولەک (تەرکیزی تەواو)' },
                  ].map((p) => (
                    <button
                      key={p.sec}
                      type="button"
                      onClick={() => {
                        setTimerSec(p.sec);
                        setTimerLabelKu(p.lbl);
                        setTimerRunning(false);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-slate-200 font-bold"
                    >
                      {p.lbl}
                    </button>
                  ))}
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((v) => !v)}
                    className="px-6 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5"
                  >
                    {timerRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {timerRunning ? 'وەستان' : 'دەستپێکردنی تایمەر'}
                  </button>
                </div>
              </div>
            )}

            {activeFeature.toolKey === 'mind_morning' && (
              <div className="space-y-2 text-xs">
                {[
                  'کاتژمێر ٥:٠٠–٦:٠٠ هەستان بەبێ دواخستنی ئەلارم',
                  '٥٠٠ مل ئاو + کەمێک خوێی سروشتی',
                  'ڕێکخستنی جێگا و ژوور دەستبەجێ',
                  '٦٠ چرکە هەناسەی قووڵ و بینینی ئامانج',
                  'جووڵەی خێرا یان ڕاهێنانی کامێرا',
                ].map((item, idx) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setMorningChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                    className={`w-full text-right p-3 rounded-xl border flex items-center justify-between ${
                      morningChecks[idx]
                        ? 'bg-lime-400/15 border-lime-400 text-lime-200 font-bold'
                        : 'bg-slate-900 border-white/10 text-slate-300'
                    }`}
                  >
                    <span>{item}</span>
                    <span>{morningChecks[idx] ? '✓' : '○'}</span>
                  </button>
                ))}
              </div>
            )}

            {activeFeature.toolKey === 'mind_audit' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">نمرەی ڕاستگۆیی ئەمڕۆت (١ بۆ ١٠):</span>
                  <span className="text-2xl font-mono-num font-extrabold text-orange-400">{nightlyAuditScore} / 10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={nightlyAuditScore}
                  onChange={(e) => setNightlyAuditScore(Number(e.target.value))}
                  className="w-full accent-orange-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    void onSaveStatePatch({ streakDays: nightlyAuditScore >= 7 ? streakDays + 1 : 0 });
                    setAuditSavedMsg(
                      nightlyAuditScore >= 7
                        ? 'پێوانەی شەوانە پەسەندکرا — زنجیرەکەت بەردەوامە!'
                        : 'ڕاستگۆیت جێگای ڕێزە — سبەینێ لە سفرەوە بەهێزتر دەست پێبکەرەوە!'
                    );
                  }}
                  className="px-4 py-2 rounded-xl bg-orange-400 text-slate-950 font-extrabold"
                >
                  تۆمارکردنی پشکنینی شەوانە
                </button>
                {auditSavedMsg && <div className="text-lime-300 font-bold">{auditSavedMsg}</div>}
              </div>
            )}

            {activeFeature.toolKey === 'mind_fear' && (
              <div className="space-y-3 text-xs">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFearText}
                    onChange={(e) => setNewFearText(e.target.value)}
                    placeholder="لە چی دەترسیت؟ بینووسە تا ڕووبەڕووی ببیتەوە..."
                    className="flex-1 rounded-xl bg-slate-900 border border-white/15 px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFearText.trim()) return;
                      const list = [newFearText.trim(), ...(gogginsState?.fearJournalEntries || [])].slice(0, 50);
                      void onSaveStatePatch({ fearJournalEntries: list });
                      setNewFearText('');
                    }}
                    className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-extrabold"
                  >
                    تۆمارکردن
                  </button>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {(gogginsState?.fearJournalEntries || []).map((f, i) => (
                    <div key={i} className="rounded-xl bg-slate-900 p-2.5 text-slate-200">{f}</div>
                  ))}
                </div>
              </div>
            )}

            {activeFeature.toolKey === 'mind_contract' && (
              <div className="space-y-3 text-xs">
                <textarea
                  rows={3}
                  value={contractText}
                  onChange={(e) => setContractText(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-white/15 p-3 text-white"
                />
                <button
                  type="button"
                  onClick={() => onSaveStatePatch({ selfContractText: contractText })}
                  className="px-4 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
                >
                  واژووکردنی گرێبەستی هەفتانە ✍️
                </button>
              </div>
            )}

            {activeFeature.toolKey === 'mind_weakness' && (
              <div className="space-y-3 text-xs">
                <textarea
                  rows={3}
                  value={weaknessText}
                  onChange={(e) => setWeaknessText(e.target.value)}
                  placeholder="لاوازییەکانت بنووسە (بۆ نموونە: ڕاکردنی بەیانیان، وازهێنان لە شەکر)..."
                  className="w-full rounded-xl bg-slate-900 border border-white/15 p-3 text-white"
                />
                <button
                  type="button"
                  onClick={() => onSaveStatePatch({ weaknessTrackerText: weaknessText })}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold"
                >
                  پاشەکەوتکردنی پلانی زاڵبوون
                </button>
              </div>
            )}

            {/* Category C & D & E Specific Builders */}
            {activeFeature.toolKey === 'cond_30day' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-6 gap-2 font-mono-num">
                  {Array.from({ length: 30 }, (_, idx) => idx + 1).map((day) => {
                    const currentDay = gogginsState?.bootcampDay || 1;
                    const active = day === currentDay;
                    const passed = day < currentDay;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => onSaveStatePatch({ bootcampDay: day })}
                        className={`py-2 rounded-xl border font-bold ${
                          active
                            ? 'bg-orange-400 text-slate-950 border-orange-300'
                            : passed
                            ? 'bg-lime-400/20 border-lime-400/40 text-lime-300'
                            : 'bg-slate-900 border-white/10 text-slate-300'
                        }`}
                      >
                        ڕۆژی {day}
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-xl bg-slate-900 p-3 text-slate-200">
                  ئەرکی ڕۆژی {gogginsState?.bootcampDay || 1}:{' '}
                  {calibration.dailyPushupLadderTarget} شناو/سکوات بە کامێرا + ٤ کم ڕاکردن یان پیاسە + کیتۆی پاک (&lt; ٢٠گ کارب).
                </div>
              </div>
            )}

            {(activeFeature.toolKey === 'cond_running' || activeFeature.toolKey === 'cond_stairs') && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3 font-mono-num">
                  <div>
                    <label className="text-slate-400 block mb-1">دووری (کیلۆمەتر):</label>
                    <input type="number" step="0.5" value={runDistKm} onChange={(e) => setRunDistKm(Number(e.target.value) || 0)} className="w-full rounded-xl bg-slate-900 border border-white/10 p-2.5 text-white" />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">کات (خولەک):</label>
                    <input type="number" value={runMin} onChange={(e) => setRunMin(Number(e.target.value) || 1)} className="w-full rounded-xl bg-slate-900 border border-white/10 p-2.5 text-white" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onLogWorkout({
                      exerciseId: activeFeature.toolKey,
                      exerciseTitleKu: activeFeature.titleKu,
                      reps: Math.round(runDistKm * 100),
                      durationSec: runMin * 60,
                      accuracyPct: 100,
                      strictMode: true,
                      cameraUsed: false,
                      distanceKm: runDistKm,
                    });
                    setActiveFeature(null);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
                >
                  تۆمارکردنی ڕاکردن ({runDistKm} کم لە {runMin} خولەکدا)
                </button>
              </div>
            )}

            {activeFeature.toolKey === 'cond_custom' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CAMERA_EXERCISES.map((ex) => {
                    const checked = customIds.includes(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() =>
                          setCustomIds((prev) =>
                            checked ? prev.filter((x) => x !== ex.id) : [...prev, ex.id]
                          )
                        }
                        className={`p-2.5 rounded-xl border text-right ${
                          checked ? 'bg-cyan-400/20 border-cyan-400 text-white font-bold' : 'bg-slate-900 border-white/10 text-slate-300'
                        }`}
                      >
                        {ex.titleKu}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void onSaveStatePatch({ customWorkoutPlanJson: JSON.stringify(customIds) });
                    if (customIds[0]) {
                      setCameraExerciseId(customIds[0]);
                      setActiveFeature(null);
                      setCameraModalOpen(true);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-extrabold"
                >
                  پاشەکەوت و دەستپێکردن بە کامێرا ({customIds.length} جووڵە)
                </button>
              </div>
            )}

            {activeFeature.toolKey === 'trans_heatmap' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-10 gap-1.5 font-mono-num">
                  {Array.from({ length: 30 }, (_, idx) => {
                    const active = (streakDays > 0 && idx < streakDays) || idx < workouts.length;
                    return (
                      <div
                        key={idx}
                        className={`h-8 rounded-lg flex items-center justify-center font-bold border ${
                          active
                            ? 'bg-lime-400/25 border-lime-400 text-lime-200'
                            : 'bg-slate-900 border-white/10 text-slate-500'
                        }`}
                      >
                        {idx + 1}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dynamic Age-Calibrated Keto / Conditioning / Analytics Details for all remaining specialized tools */}
            {![
              'mind_mirror',
              'mind_cookie_jar',
              'mind_callous',
              'mind_rule40',
              'mind_boats',
              'mind_cold_shower',
              'mind_breathing',
              'mind_morning',
              'mind_audit',
              'mind_fear',
              'mind_contract',
              'mind_weakness',
              'cond_30day',
              'cond_running',
              'cond_stairs',
              'cond_custom',
              'cond_emom',
              'cond_amrap',
              'cond_tabata',
              'cond_grip',
              'cond_nasal',
              'trans_heatmap',
            ].includes(activeFeature.toolKey) && (
              <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 space-y-3 text-xs leading-relaxed text-slate-200">
                <div className="font-extrabold text-lime-300">
                  زانیاری و جێبەجێکردن — گونجێنراو بۆ تەمەنی {age} ساڵ
                </div>
                <p>{activeFeature.descKu}</p>
                {activeFeature.category === 'C' && (
                  <div className="grid grid-cols-3 gap-2 font-mono-num pt-1">
                    <div className="rounded-xl bg-slate-950 p-2.5 text-center">
                      <div className="text-slate-400">کالۆری گونجاو</div>
                      <div className="text-base font-extrabold text-lime-400">
                        {Math.round((profile?.dailyCalorieGoal || 1950) * calibration.intensityMultiplier)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-950 p-2.5 text-center">
                      <div className="text-slate-400">کاربی سافی</div>
                      <div className="text-base font-extrabold text-orange-300">≤ ٢٠ گرام</div>
                    </div>
                    <div className="rounded-xl bg-slate-950 p-2.5 text-center">
                      <div className="text-slate-400">ئاوی پێویست</div>
                      <div className="text-base font-extrabold text-cyan-300">
                        {Math.round((measureWeight || 75) * 40)} مل
                      </div>
                    </div>
                  </div>
                )}
                {activeFeature.category === 'D' && (
                  <div className="rounded-xl bg-slate-950 p-3 font-mono-num text-amber-200">
                    ئاستی گونجاوی گۆگینز بۆ تەمەنت: {calibration.dailyPushupLadderTarget} شناو / سکوات · پشووی نێوان سێت: {calibration.recommendedRestSec} چرکە · هەفتەی Deload: هەر {calibration.deloadEveryWeeks} هەفتە جارێک.
                  </div>
                )}
                {activeFeature.category === 'E' && (
                  <div className="rounded-xl bg-slate-950 p-3 text-cyan-200">
                    کۆی وێنە تایبەتەکان: {photos.length} · کۆی ڕاهێنانە تۆمارکراوەکان: {workouts.length} · کۆی کیلۆمەتر: {totalDistKm.toFixed(1)} کم.
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeFeature.toolKey.includes('checkout') || activeFeature.toolKey.includes('trial') || activeFeature.toolKey.includes('price') || activeFeature.toolKey.includes('code')) {
                        setActiveFeature(null);
                        onNavigateTab('vip');
                      } else if (activeFeature.toolKey.includes('admin')) {
                        setActiveFeature(null);
                        onNavigateTab('admin');
                      } else {
                        setActiveFeature(null);
                        setCameraModalOpen(true);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-lime-400 text-slate-950 font-extrabold"
                  >
                    جێبەجێکردنی ڕاستەوخۆ ←
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Onboarding / Update Modal */}
      <GogginsOnboardingModal
        open={onboardingOpen}
        displayName={displayName}
        initialAge={age}
        initialWeightKg={measureWeight}
        saving={savingOnboarding}
        onClose={() => setOnboardingOpen(false)}
        onComplete={async (payload) => {
          setSavingOnboarding(true);
          try {
            await onCompleteOnboarding(payload);
            setOnboardingOpen(false);
          } finally {
            setSavingOnboarding(false);
          }
        }}
      />

      {/* Real-Time AI Camera Pose Tracking Modal */}
      <GogginsCameraWorkoutModal
        open={cameraModalOpen}
        initialExerciseId={cameraExerciseId}
        age={age}
        fitnessLevel={fitnessLevel}
        goal={goal}
        noHalfRepsDefault={gogginsState?.noHalfReps ?? true}
        isProActive={isVipEffective}
        pushupProBonusCount={profile?.pushupProBonusCount || 0}
        onOpenProUpgrade={() => {
          setCameraModalOpen(false);
          onNavigateTab('vip');
        }}
        onClaim100PushupProReward={onClaim100PushupProReward}
        onClose={() => setCameraModalOpen(false)}
        onSaveSession={onLogWorkout}
      />
    </div>
  );
};
