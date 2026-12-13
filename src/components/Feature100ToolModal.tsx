import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Camera,
  Check,
  Clock,
  Droplets,
  Flame,
  Heart,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  Volume2,
  X,
} from 'lucide-react';
import { FEATURE_PARTS } from '../data/features100';
import { KURDISH_FOODS } from '../data/kurdishFoods';
import { analyzeFoodKurdish, askGeminiKurdish } from '../services/geminiService';
import {
  CommunityPost,
  DailyLog,
  Dialect,
  FeatureItem,
  LeaderboardEntry,
  MealEntry,
  NavTab,
  UserProfile,
} from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';
import {
  FREE_LIFETIME_AI_LIMIT,
  PRO_DAILY_AI_LIMIT,
  getActiveQuotaUserUid,
  getLifetimeFreeAiUsed,
  getUsedAiQuota,
  subscribeAiQuotaUsage,
  subscribeLifetimeFreeAiUsage,
} from '../utils/aiQuota';

interface Feature100ToolModalProps {
  feature: FeatureItem;
  profile: UserProfile | null;
  todayLog: DailyLog;
  ramadanMode: boolean;
  isVipEffective?: boolean;
  posts: CommunityPost[];
  leaderboard: LeaderboardEntry[];
  onClose: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onVoiceLogMeal: (spokenText: string) => void;
  onUpdateLog?: (patch: Partial<DailyLog>) => Promise<void>;
  onLogMeal?: (meal: Omit<MealEntry, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  onChangeDialect?: (dialect: Dialect) => void;
  onToggleRamadan?: () => void;
  onPrintReport?: () => void;
}

const AI_DIRECT_KEYS = new Set([
  'ai_chat',
  'ai_keto_convert',
  'ai_fridge',
  'ai_workout',
  'restaurant_decoder',
  'additive_checker',
  'budget_planner',
  'season_meals',
  'craving_cracker',
  'vegan_keto',
  'equipment_swap',
  'quick_home_workout',
  'injury_safe',
  'healthy_places',
  'events_guide',
  'travel_mode',
  'family_meal',
  'pre_post_workout',
]);

const FOOD_EXPLORER_KEYS = new Set([
  'food_db',
  'barcode_scanner',
  'local_brands',
  'affordable_local',
  'one_tap_favs',
  'healthy_drinks',
]);

function safeTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function safeReadLocal(key: string): string {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function safeWriteLocal(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore storage quota or privacy mode errors
  }
}

async function compressToolPhoto(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('empty_read'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        const maxSide = 1024;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) {
          reject(new Error('invalid_dimensions'));
          return;
        }
        if (w > maxSide || h > maxSide) {
          const ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const fb = rawUrl.split(',')[1] || '';
          if (fb.length < 16) {
            reject(new Error('canvas_unavailable'));
            return;
          }
          resolve({ base64: fb, mimeType: file.type || 'image/jpeg', dataUrl: rawUrl });
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let q = 0.8;
        let dataUrl = canvas.toDataURL('image/jpeg', q);
        while (dataUrl.length > 1_300_000 && q > 0.42) {
          q -= 0.14;
          dataUrl = canvas.toDataURL('image/jpeg', q);
        }
        const base64 = dataUrl.split(',')[1] || '';
        if (base64.length < 16) {
          reject(new Error('encode_failed'));
          return;
        }
        resolve({ base64, mimeType: 'image/jpeg', dataUrl });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const Feature100ToolModal: React.FC<Feature100ToolModalProps> = ({
  feature,
  profile,
  todayLog,
  ramadanMode,
  isVipEffective = false,
  posts,
  leaderboard,
  onClose,
  onNavigateTab,
  onVoiceLogMeal,
  onUpdateLog,
  onLogMeal,
  onChangeDialect,
  onToggleRamadan,
  onPrintReport,
}) => {
  const { dialect, tr } = useTr();
  const key = feature.toolKey;
  const effectiveUid = profile?.uid || getActiveQuotaUserUid();
  const activeFeatureQuotaKey = key === 'ai_lens' ? 'food_analyze' : 'ai_assistant';
  const [dailyAiUsed, setDailyAiUsed] = useState<number>(() =>
    getUsedAiQuota(effectiveUid, activeFeatureQuotaKey)
  );
  const [lifetimeFreeUsed, setLifetimeFreeUsed] = useState<number>(() =>
    Math.max(profile?.freeAiChatsUsed || 0, getLifetimeFreeAiUsed(effectiveUid))
  );

  useEffect(() => {
    setDailyAiUsed(getUsedAiQuota(effectiveUid, activeFeatureQuotaKey));
    setLifetimeFreeUsed(Math.max(profile?.freeAiChatsUsed || 0, getLifetimeFreeAiUsed(effectiveUid)));
    const unsubDaily = subscribeAiQuotaUsage((qKey, used) => {
      if (qKey === activeFeatureQuotaKey) setDailyAiUsed(used);
    });
    const unsubLifetime = subscribeLifetimeFreeAiUsage((used) => {
      setLifetimeFreeUsed((prev) => Math.max(prev, used));
    });
    return () => {
      unsubDaily();
      unsubLifetime();
    };
  }, [effectiveUid, activeFeatureQuotaKey, profile?.freeAiChatsUsed]);

  const aiQuotaLocked = isVipEffective
    ? dailyAiUsed >= PRO_DAILY_AI_LIMIT
    : lifetimeFreeUsed >= FREE_LIFETIME_AI_LIMIT;
  const aiRemaining = isVipEffective
    ? Math.max(0, PRO_DAILY_AI_LIMIT - dailyAiUsed)
    : Math.max(0, FREE_LIFETIME_AI_LIMIT - lifetimeFreeUsed);

  // Shared Feedback Banner
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // AI Tool / Food Lens state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [lensPreview, setLensPreview] = useState<string | null>(null);
  const [lensBase64, setLensBase64] = useState('');
  const [lensMime, setLensMime] = useState('image/jpeg');
  const [lensPreparing, setLensPreparing] = useState(false);
  const lensInputRef = useRef<HTMLInputElement | null>(null);

  // Food DB / Search state
  const [dishQuery, setDishQuery] = useState('');
  const [onlyKetoDishes, setOnlyKetoDishes] = useState(false);

  // Numeric & Calculator states
  const [weightKg, setWeightKg] = useState(profile?.weightKg || 78);
  const [heightCm, setHeightCm] = useState(profile?.heightCm || 175);
  const [waistCm, setWaistCm] = useState(86);
  const [neckCm, setNeckCm] = useState(38);
  const [age, setAge] = useState(profile?.age || 26);

  // Net Carbs / Sugar / Compare / Omega
  const [totalCarbs, setTotalCarbs] = useState(24);
  const [fiberG, setFiberG] = useState(7);
  const [alcoholCarbs, setAlcoholCarbs] = useState(4);
  const [sugarGrams, setSugarGrams] = useState(36);
  const [prodA, setProdA] = useState({ name: tr('پەنیری کوردی', 'پەنیرێ کوردی'), kcal: 260, carb: 2 });
  const [prodB, setProdB] = useState({ name: tr('ماستی پڕچەوری', 'ماستێ پڕچەوری'), kcal: 150, carb: 6 });
  const [omega3, setOmega3] = useState(2.2);
  const [omega6, setOmega6] = useState(6.6);

  // Gym / Fasting / Biohacking Calculators & Timers
  const [liftWeight, setLiftWeight] = useState(80);
  const [liftReps, setLiftReps] = useState(6);
  const [glucoseVal, setGlucoseVal] = useState(todayLog.glucoseMgDl || 0);
  const [ketoneVal, setKetoneVal] = useState(todayLog.ketonesMmol || 0);
  const [sleepHrs, setSleepHrs] = useState(todayLog.sleepHours || 0);
  const [stressLevel, setStressLevel] = useState(0);
  const [sorenessLevel, setSorenessLevel] = useState(0);
  const [caffeineMg, setCaffeineMg] = useState(0);
  const [fastingGoalHrs, setFastingGoalHrs] = useState(16);
  const [fastRunning, setFastRunning] = useState(false);
  const [fastSeconds, setFastSeconds] = useState(Math.round((todayLog.fastingHours || 0) * 3600));

  // Rest Timer & HIIT & Box Breathing
  const [restPreset, setRestPreset] = useState(90);
  const [restLeft, setRestLeft] = useState(90);
  const [restActive, setRestActive] = useState(false);
  const [hiitRound, setHiitRound] = useState(1);
  const [hiitPhase, setHiitPhase] = useState<'work' | 'rest'>('work');
  const [hiitLeft, setHiitLeft] = useState(30);
  const [hiitActive, setHiitActive] = useState(false);
  const [breathStep, setBreathStep] = useState(0);
  const [breathActive, setBreathActive] = useState(false);

  // Interactive counters & checklists
  const [repCount, setRepCount] = useState(0);
  const [setCount, setSetCount] = useState(1);
  const [pulseTaps, setPulseTaps] = useState<number[]>([]);
  const [rainbowColors, setRainbowColors] = useState<string[]>([]);
  const [ketoFluChecks, setKetoFluChecks] = useState<string[]>([]);
  const [groceryChecks, setGroceryChecks] = useState<string[]>(() => {
    try {
      const raw = safeReadLocal('zindoofit_100_grocery');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [supplementChecks, setSupplementChecks] = useState<string[]>([]);
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [muscleFocus, setMuscleFocus] = useState<string[]>([]);
  const [journalText, setJournalText] = useState(() => safeReadLocal(`zindoofit_100_note_${key}`));
  const [importPreview, setImportPreview] = useState<string | null>(null);

  // Voice Log
  const [voiceStatus, setVoiceStatus] = useState('');
  const [voiceResult, setVoiceResult] = useState('');

  // Timers
  useEffect(() => {
    if (!fastRunning) return;
    const id = window.setInterval(() => {
      setFastSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [fastRunning]);

  useEffect(() => {
    if (!restActive) return;
    const id = window.setInterval(() => {
      setRestLeft((s) => {
        if (s <= 1) {
          setRestActive(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restActive]);

  useEffect(() => {
    if (!hiitActive) return;
    const id = window.setInterval(() => {
      setHiitLeft((s) => {
        if (s <= 1) {
          if (hiitPhase === 'work') {
            setHiitPhase('rest');
            return 15;
          }
          setHiitPhase('work');
          setHiitRound((r) => (r >= 8 ? 1 : r + 1));
          return 30;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [hiitActive, hiitPhase]);

  useEffect(() => {
    if (!breathActive) return;
    const id = window.setInterval(() => {
      setBreathStep((s) => (s + 1) % 4);
    }, 4000);
    return () => window.clearInterval(id);
  }, [breathActive]);

  useEffect(() => {
    return () => {
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore speech cancel errors
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const handleToggleGrocery = (item: string) => {
    const next = groceryChecks.includes(item)
      ? groceryChecks.filter((x) => x !== item)
      : [...groceryChecks, item];
    setGroceryChecks(next);
    try {
      safeWriteLocal('zindoofit_100_grocery', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleToggleGenericItem = (item: string) => {
    setCheckedItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const filteredDishes = useMemo(() => {
    const q = dishQuery.trim().toLowerCase();
    return KURDISH_FOODS.filter((d) => {
      if (onlyKetoDishes && !d.isKeto) return false;
      if (key === 'healthy_drinks' && d.category !== 'drink') return false;
      if (!q) return true;
      return (
        d.nameKu.toLowerCase().includes(q) ||
        (d.nameBadini && d.nameBadini.toLowerCase().includes(q)) ||
        d.ketoTipKu.toLowerCase().includes(q)
      );
    }).slice(0, 14);
  }, [dishQuery, onlyKetoDishes, key]);

  const handleSelectLensFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAiError(null);
    setAiResult(null);
    setLensPreparing(true);
    try {
      const prepared = await compressToolPhoto(file);
      setLensPreview(prepared.dataUrl);
      setLensBase64(prepared.base64);
      setLensMime(prepared.mimeType);
    } catch {
      setLensPreview(null);
      setLensBase64('');
      setAiError(
        tr(
          'نەتوانرا وێنەکە بخوێنرێتەوە؛ تکایە وێنەیەکی JPEG یان PNG هەڵبژێرە.',
          'نەشیا وێنە بهێتە خواندن؛ هیڤیە وێنەیەکێ JPEG یان PNG هەلبژێرە.'
        )
      );
    } finally {
      setLensPreparing(false);
    }
  };

  const handleRunLens = async () => {
    if (aiLoading || lensPreparing) return;
    if (!lensBase64 && !aiPrompt.trim()) {
      setAiError(
        tr(
          'تکایە وێنەی خواردن هەڵبژێرە یان وەسفی ژەمەکەت بنووسە.',
          'هیڤیە وێنێ خوارنێ هەلبژێرە یان پەسنا دانێ خۆ بنڤیسە.'
        )
      );
      return;
    }
    setAiError(null);
    setAiResult(null);
    setAiLoading(true);
    try {
      const res = await analyzeFoodKurdish({
        imageBase64: lensBase64 || undefined,
        mimeType: lensMime,
        description: aiPrompt.trim() || undefined,
        dialect,
      });
      if (res.ok && res.text) {
        setAiResult(res.text);
      } else {
        setAiError(
          res.text ||
            tr('شیکردنەوە سەرکەوتوو نەبوو، دووبارە هەوڵ بدەرەوە.', 'شیکارکرن سەرکەفتی نەبوو، دووبارە بزاڤێ بکە.')
        );
      }
    } catch {
      setAiError(
        tr('کێشەیەک لە شیکردنەوەی وێنەکەدا ڕوویدا.', 'ئاریشەیەک د شیکارکرنا وێنەی دا ڕویدا.')
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleRunAiTool = async (customQuery?: string) => {
    const q = (customQuery ?? aiPrompt).trim();
    if (!q || aiLoading) return;
    setAiError(null);
    setAiResult(null);
    setAiLoading(true);
    try {
      const fullPrompt = `[ئامراز: ${feature.titleKu}] ${q}`;
      const chatMode =
        key === 'ai_fridge' ? 'fridge' : key === 'ai_keto_convert' ? 'keto_convert' : 'chat';
      const res = await askGeminiKurdish(fullPrompt, dialect, { mode: chatMode });
      if (res.ok && res.text) {
        setAiResult(res.text);
      } else {
        setAiError(
          res.text ||
            tr('نەتوانرا وەڵام وەربگیرێت، دووبارە هەوڵ بدەرەوە.', 'نەشیا بەرسڤ بهێتە وەرگرتن، دووبارە بزاڤێ بکە.')
        );
      }
    } catch {
      setAiError(
        tr('کێشەی پەیوەندی ڕوویدا، تکایە دووبارە هەوڵ بدەرەوە.', 'ئاریشا پەیوەندیێ ڕویدا، هیڤیە دووبارە بزاڤێ بکە.')
      );
    } finally {
      setAiLoading(false);
    }
  };

  const startVoiceLogging = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatus(
        tr(
          'وێبگەڕەکەت پشتگیریی مایکرۆفۆن ناکات، دەتوانیت بە دەست بینووسیت.',
          'وێبگەڕێ تە پشتەڤانیا مایکرۆفۆنی ناکەت، دشێی ب دەست بنڤیسی.'
        )
      );
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = dialect === 'badini' ? 'kmr-IQ' : 'ckb-IQ';
      setVoiceStatus(tr('گوێم گرتووە، ناوی ژەمەکە بڵێ...', 'گوهێ من ل تەیە، ناڤێ دانی بێژە...'));
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setVoiceResult(transcript);
        setVoiceStatus(tr('تۆمارکرا!', 'هاتە تۆمارکرن!'));
        if (transcript) onVoiceLogMeal(transcript);
      };
      rec.onerror = () => {
        setVoiceStatus(
          tr(
            'نەتوانرا دەنگەکە وەربگیرێت، تکایە مۆڵەتی مایکرۆفۆن بدە.',
            'نەشیا دەنگ بهێتە وەرگرتن، هیڤیە دەستویریا مایکرۆفۆنی بدە.'
          )
        );
      };
      rec.start();
    } catch {
      setVoiceStatus(tr('ئامرازی دەنگ لەم ئامێرەدا بەردەست نییە.', 'ئامرازێ دەنگی د ڤێ ئامیرێ دا بەردەست نینە.'));
    }
  };

  const speakCue = (text: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        showToast(tr('خوێندنەوەی دەنگ لەم ئامێرەدا بەردەست نییە.', 'خواندنا دەنگی د ڤێ ئامیرێ دا بەردەست نینە.'));
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = dialect === 'badini' ? 'ku' : 'ckb-IQ';
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech errors
    }
  };

  // Calculations
  const bodyFatPct = useMemo(() => {
    const val =
      495 /
        (1.0324 -
          0.19077 * Math.log10(Math.max(20, waistCm - neckCm)) +
          0.15456 * Math.log10(Math.max(100, heightCm))) -
      450;
    return Math.max(5, Math.min(55, Number(val.toFixed(1))));
  }, [waistCm, neckCm, heightCm]);

  const gkiScore = useMemo(() => {
    if (ketoneVal <= 0) return 0;
    return Number((glucoseVal / 18 / ketoneVal).toFixed(2));
  }, [glucoseVal, ketoneVal]);

  const oneRm = useMemo(() => {
    return Math.round(liftWeight * (1 + liftReps / 30));
  }, [liftWeight, liftReps]);

  const maxHr = Math.max(120, 220 - age);
  const recoveryScore = Math.max(
    15,
    Math.min(100, Math.round(sleepHrs * 9.5 + (10 - stressLevel) * 2 + (10 - sorenessLevel) * 1.5))
  );
  const netCarbsVal = Math.max(0, totalCarbs - fiberG - Math.round(alcoholCarbs * 0.5));
  const teaspoons = Number((sugarGrams / 4).toFixed(1));
  const bpmMeasured = useMemo(() => {
    if (pulseTaps.length < 2) return 0;
    const span = pulseTaps[pulseTaps.length - 1] - pulseTaps[0];
    if (span <= 0) return 0;
    return Math.round(((pulseTaps.length - 1) * 60000) / span);
  }, [pulseTaps]);

  const secondaryTabForTool: NavTab | null = ['ai_lens', 'ai_keto_convert', 'ai_fridge', 'ai_workout', 'ai_chat'].includes(key)
    ? 'ai'
    : FOOD_EXPLORER_KEYS.has(key)
    ? 'foods'
    : ['fasting_timer', 'gki_calc', 'calc_1rm', 'muscle_heatmap', 'rest_timer', 'hydration_glass', 'hr_zones', 'recovery_score', 'pdf_report'].includes(key)
    ? 'fasting_gym'
    : ['xp_levels', 'challenges', 'badges_streaks', 'success_stories', 'qa_forum', 'leaderboard', 'virtual_plant'].includes(key)
    ? 'community'
    : null;

  const renderAiQuotaBar = () => (
    <div className="rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
      <span className="font-mono-num font-bold text-lime-300">
        {isVipEffective
          ? tr(`PRO: ${aiRemaining} / ${PRO_DAILY_AI_LIMIT} پرسیار بۆ ئەمڕۆ`, `PRO: ${aiRemaining} / ${PRO_DAILY_AI_LIMIT} پسیار بۆ ئەڤرۆ`)
          : tr(`بێبەرامبەر (هەتاهەتایی): ${aiRemaining} / ${FREE_LIFETIME_AI_LIMIT}`, `بێ بەرامبەر (هەتا هەتایە): ${aiRemaining} / ${FREE_LIFETIME_AI_LIMIT}`)}
      </span>
      {aiQuotaLocked && !isVipEffective && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigateTab('vip');
          }}
          className="px-2.5 py-1 rounded-lg bg-amber-300 text-slate-950 font-extrabold text-[11px]"
        >
          {tr('کڕینی PRO (٣٠/ڕۆژ)', 'کڕینا PRO (٣٠/ڕۆژ)')}
        </button>
      )}
    </div>
  );

  const renderToolBody = () => {
    // 1. Food Lens (Multimodal AI)
    if (key === 'ai_lens') {
      return (
        <div className="space-y-4">
          {renderAiQuotaBar()}
          <input
            ref={lensInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            onChange={handleSelectLensFile}
            className="hidden"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={aiLoading || lensPreparing || aiQuotaLocked}
              onClick={() => lensInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-45"
            >
              {lensPreparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
              {lensPreview ? tr('گۆڕینی وێنە', 'گوهۆڕینا وێنەی') : tr('هەڵبژاردنی وێنەی خواردن', 'هەلبژارتنا وێنێ خوارنێ')}
            </button>
            {lensPreview && (
              <button
                type="button"
                onClick={() => {
                  setLensPreview(null);
                  setLensBase64('');
                }}
                className="px-3 py-2 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {tr('لابردن', 'لادان')}
              </button>
            )}
          </div>
          {lensPreview && (
            <img src={lensPreview} alt={tr('وێنەی خواردن', 'وێنێ خوارنێ')} className="w-full max-h-48 object-cover rounded-xl border border-white/10" />
          )}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiPrompt}
              disabled={aiQuotaLocked}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder={tr('وەسفی ژەمەکە (یان بە تەنها وێنە)...', 'پەسنا دانی (یان بتنێ وێنە)...')}
              className="flex-1 rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-xs text-white"
            />
            <button
              type="button"
              disabled={aiLoading || lensPreparing || aiQuotaLocked || (!lensBase64 && !aiPrompt.trim())}
              onClick={() => void handleRunLens()}
              className="px-4 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {tr('شیکردنەوەی خواردن', 'شیکارکرنا خوارنێ')}
            </button>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3.5 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed min-h-[90px]">
            {aiLoading
              ? tr('خەریکی شیکردنەوەی خواردنەکەم...', 'مژوولێ شیکارکرنا خوارنێ مە...')
              : aiError
              ? <span className="text-rose-300 font-semibold">{aiError}</span>
              : aiResult || tr('ئەنجام لێرەدا دەردەکەوێت', 'ئەنجام ل ڤێرێ دێ دەرکەڤیت')}
          </div>
        </div>
      );
    }

    // 2. AI Prompt Coach Tools
    if (AI_DIRECT_KEYS.has(key)) {
      const quickExamples: Record<string, string> = {
        ai_keto_convert: tr('یاپراخ و بریانی چۆن بگۆڕم بۆ کیتۆ؟', 'یاپراخ و بریانی چاوا بگوهۆڕم بۆ کیتۆ؟'),
        ai_fridge: tr('لە سەلاجەدا هێلکە، سپێناغ و پەنیر هەیە', 'د سەلاجێ دا هێک، سپێناخ و پەنیر هەنە'),
        ai_workout: tr('پلانی جیمی ٤ ڕۆژە بۆ دابەزاندنی چەوری و ماسولکە', 'پلانا جیمێ یا ٤ ڕۆژی بۆ کێمکرنا چەوری و ماسولکان'),
        ai_chat: tr('ڕێنمایی خێرا بۆ بەردەوامبوون لە کیتۆ و جیم', 'ڕێنیشاندانا بلەز بۆ بەردەوامبوونێ د کیتۆ و جیمێ دا'),
        restaurant_decoder: tr('لە چێشتخانەی کوردی چ خواردنێک بۆ کیتۆ باشە؟', 'ل خوارنگەها کوردی چ خوارن بۆ کیتۆ باشە؟'),
        craving_cracker: tr('زۆر حەزم لە شیرینییە ئێستا، جێگرەوەی کیتۆ چییە؟', 'گەلەک حەزا من ل شریناهیان هەیە نوکە، جێگرێ کیتۆ چی یە؟'),
      };
      const defaultQ = quickExamples[key] || tr(`${feature.titleKu} — پێشنیارێکی کرداریم پێ بدە`, `${tr(feature.titleKu)} — پێشنیارەکا کریاری بدە من`);

      return (
        <div className="space-y-3">
          {renderAiQuotaBar()}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={aiLoading || aiQuotaLocked}
              onClick={() => {
                setAiPrompt(defaultQ);
                void handleRunAiTool(defaultQ);
              }}
              className="px-3 py-1.5 rounded-lg bg-cyan-400/15 border border-cyan-400/40 text-cyan-200 text-xs font-bold hover:bg-cyan-400/25 disabled:opacity-45"
            >
              {tr('تاقیکردنەوەی نموونەی خێرا ✨', 'جەرباندنا نموونەیا بلەز ✨')}
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiPrompt}
              disabled={aiQuotaLocked}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder={defaultQ}
              className="flex-1 rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-xs text-white"
            />
            <button
              type="button"
              disabled={aiLoading || aiQuotaLocked}
              onClick={() => void handleRunAiTool(aiPrompt.trim() || defaultQ)}
              className="px-4 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {tr('دروستکردن', 'چێکرن')}
            </button>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3.5 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed min-h-[100px] max-h-60 overflow-y-auto">
            {aiLoading
              ? tr('خەریکی ئامادەکردنی وەڵامم...', 'مژوولێ بەرهەڤکرنا بەرسڤێ مە...')
              : aiError
              ? <span className="text-rose-300 font-semibold">{aiError}</span>
              : aiResult || tr('کلیک لە «دروستکردن» یان «نموونەی خێرا» بکە بۆ کارپێکردنی ئەم ئامرازە.', 'کلیک ل «چێکرن» یان «نموونەیا بلەز» بکە بۆ کارپێکرنا ڤی ئامرازی.')}
          </div>
        </div>
      );
    }

    // 3. Kurdish Food DB / Scanner / Brands / Favorites / Healthy Drinks
    if (FOOD_EXPLORER_KEYS.has(key)) {
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={dishQuery}
                onChange={(e) => setDishQuery(e.target.value)}
                placeholder={tr('ناوی خواردن یان پێکهاتە بنووسە...', 'ناڤێ خوارنێ یان پێکهاتێ بنڤیسە...')}
                className="w-full rounded-xl bg-slate-900 border border-white/10 pr-9 pl-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyKetoDishes((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-bold ${
                onlyKetoDishes ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {tr('تەنها کیتۆ ✓', 'بتنێ کیتۆ ✓')}
            </button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {filteredDishes.map((dish) => (
              <div key={dish.id} className="rounded-xl bg-slate-900/90 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">
                      {dialect === 'badini' && dish.nameBadini ? dish.nameBadini : dish.nameKu}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${dish.isKeto ? 'bg-lime-400/20 text-lime-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {dish.isKeto ? 'Keto ✓' : `${dish.netCarbs}g Carb`}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                    {dish.calories} kcal · P {dish.protein}g · F {dish.fat}g · Net {dish.netCarbs}g
                  </div>
                  <div className="text-[11px] text-cyan-300 mt-1">{tr(dish.ketoTipKu)}</div>
                </div>
                {onLogMeal && (
                  <button
                    type="button"
                    onClick={() => {
                      void onLogMeal({
                        nameKu: dialect === 'badini' && dish.nameBadini ? dish.nameBadini : dish.nameKu,
                        calories: dish.calories,
                        protein: dish.protein,
                        fat: dish.fat,
                        netCarbs: dish.netCarbs,
                        mealType: 'lunch',
                        dateKey: safeTodayKey(),
                        isKeto: dish.isKeto,
                      });
                      showToast(tr('ژەمەکە لە تۆمارەکەی ئەمڕۆ زیاد کرا!', 'دان ل تۆمارا ئەڤرۆ هاتە زێدەکرن!'));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-lime-400 text-slate-950 font-bold text-[11px] shrink-0"
                  >
                    + {tr('تۆمار', 'تۆمار')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 4. Net Carbs & Ketosis Alert
    if (key === 'net_carb_calc' || key === 'ketosis_alert') {
      const limit = profile?.dailyNetCarbLimit || 25;
      const risk = netCarbsVal > limit;
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-slate-400">{tr('کاربی گشتی (گ)', 'کاربا گشتی (گ)')}</label>
              <input type="number" value={totalCarbs} onChange={(e) => setTotalCarbs(Number(e.target.value) || 0)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('ڕیشاڵ (گ)', 'ڕیشال (گ)')}</label>
              <input type="number" value={fiberG} onChange={(e) => setFiberG(Number(e.target.value) || 0)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('شەکرە ئەلکحول', 'شەکرا ئەلکحول')}</label>
              <input type="number" value={alcoholCarbs} onChange={(e) => setAlcoholCarbs(Number(e.target.value) || 0)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
          </div>
          <div className={`p-3 rounded-lg border font-bold font-mono-num ${risk ? 'bg-rose-500/15 border-rose-400/40 text-rose-200' : 'bg-lime-400/15 border-lime-400/40 text-lime-200'}`}>
            {tr(`کاربی سافی (Net Carbs): ${netCarbsVal} گرام`, `کاربا سافی (Net Carbs): ${netCarbsVal} گرام`)} ·{' '}
            {risk
              ? tr(`ئاگاداری! لە سنووری ${limit}g کیتۆ زیاترە`, `ئاگەهداری! ژ سنوورێ ${limit}g کیتۆ پترە`)
              : tr('لە ناو سنووری سەلامەتی کیتۆدایە ✓', 'د ناڤ سنوورێ سەلامەتێ کیتۆ دایە ✓')}
          </div>
        </div>
      );
    }

    // 5. Hidden Sugar Converter
    if (key === 'hidden_sugar') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <label className="text-slate-300 block">{tr('بڕی شەکری سەر پاکەتەکە بنووسە (گرام):', 'بڕێ شەکرا ل سەر پاکێتێ بنڤیسە (گرام):')}</label>
          <input type="number" value={sugarGrams} onChange={(e) => setSugarGrams(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-lg bg-slate-800 px-3 py-2 text-white font-mono-num" />
          <div className="text-sm font-extrabold text-rose-300 font-mono-num">
            = {teaspoons} {tr('کەوچکی چا شەکری سپی!', 'کەڤچکێن چایێ شەکرا سپی!')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: Math.min(18, Math.ceil(teaspoons)) }).map((_, i) => (
              <span key={i} className="px-2 py-1 rounded bg-rose-500/20 text-rose-200">🥄</span>
            ))}
          </div>
        </div>
      );
    }

    // 6. Product Compare
    if (key === 'product_compare') {
      const winner = prodA.carb <= prodB.carb ? prodA.name : prodB.name;
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="font-bold text-cyan-300">{tr('بەرهەمی یەکەم', 'بەرهەمێ ئێکێ')}</div>
              <input value={prodA.name} onChange={(e) => setProdA({ ...prodA, name: e.target.value })} className="w-full rounded-lg bg-slate-800 px-2 py-1.5 text-white" />
              <input type="number" value={prodA.kcal} onChange={(e) => setProdA({ ...prodA, kcal: Number(e.target.value) || 0 })} className="w-full rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" placeholder="kcal" />
              <input type="number" value={prodA.carb} onChange={(e) => setProdA({ ...prodA, carb: Number(e.target.value) || 0 })} className="w-full rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" placeholder="carb g" />
            </div>
            <div className="space-y-1.5">
              <div className="font-bold text-amber-300">{tr('بەرهەمی دووەم', 'بەرهەمێ دووێ')}</div>
              <input value={prodB.name} onChange={(e) => setProdB({ ...prodB, name: e.target.value })} className="w-full rounded-lg bg-slate-800 px-2 py-1.5 text-white" />
              <input type="number" value={prodB.kcal} onChange={(e) => setProdB({ ...prodB, kcal: Number(e.target.value) || 0 })} className="w-full rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" placeholder="kcal" />
              <input type="number" value={prodB.carb} onChange={(e) => setProdB({ ...prodB, carb: Number(e.target.value) || 0 })} className="w-full rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" placeholder="carb g" />
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-lime-400/15 border border-lime-400/35 text-lime-200 font-bold">
            {tr(`باشتر بۆ کیتۆ: ${winner}`, `باشتر بۆ کیتۆ: ${winner}`)}
          </div>
        </div>
      );
    }

    // 7. Omega 3:6 Ratio
    if (key === 'omega_ratio') {
      const ratio = omega3 > 0 ? (omega6 / omega3).toFixed(1) : '∞';
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400">{tr('ئۆمێگا-٣ (گ)', 'ئۆمێگا-٣ (گ)')}</label>
              <input type="number" step="0.1" value={omega3} onChange={(e) => setOmega3(Number(e.target.value) || 0.1)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('ئۆمێگا-٦ (گ)', 'ئۆمێگا-٦ (گ)')}</label>
              <input type="number" step="0.1" value={omega6} onChange={(e) => setOmega6(Number(e.target.value) || 0)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
          </div>
          <div className="font-bold text-cyan-300 font-mono-num">
            {tr(`ڕێژەی ئۆمێگا-٦ بۆ ٣: ${ratio} : 1 (ئامانجی نموونەیی کەمتر لە 4:1)`, `ڕێژا ئۆمێگا-٦ بۆ ٣: ${ratio} : 1 (ئامانجا نموونەیی کێمتر ژ 4:1)`)}
          </div>
        </div>
      );
    }

    // 8. Grocery Checklist & Portion Guide
    if (key === 'grocery_list') {
      const items = ['سنگی مریشک و ماسی', 'هێلکەی خۆماڵی', 'پەنیری کوردی و مۆزەرێلا', 'زەیتی زەیتوون و کەرە', 'سپێناغ و برۆکلی و کەرەوز', 'گوێز و بادەم'];
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2.5 text-xs">
          <div className="font-bold text-lime-300">{tr('لیستی بازاڕکردنی کیتۆ (پاشەکەوتکراو):', 'لیستا بازاڕکرنا کیتۆ (هەلگرتی):')}</div>
          <div className="grid sm:grid-cols-2 gap-2">
            {items.map((it) => {
              const checked = groceryChecks.includes(it);
              return (
                <button
                  key={it}
                  type="button"
                  onClick={() => handleToggleGrocery(it)}
                  className={`p-2.5 rounded-lg border text-right flex items-center gap-2 ${checked ? 'bg-lime-400/20 border-lime-400/50 text-lime-200 line-through' : 'bg-slate-800 border-white/10 text-slate-200'}`}
                >
                  <Check className={`w-3.5 h-3.5 ${checked ? 'text-lime-400' : 'text-slate-600'}`} />
                  <span>{tr(it)}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (key === 'portion_guide') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2 text-xs text-slate-200">
          <div>✋ {tr('لەپی دەست (بێ پەنجە): ١ بەش پڕۆتین (~١٢٠ گرام گۆشت یان ماسی)', 'دەستێ ڤەکرى: ١ بەش پرۆتین (~١٢٠ گرام گۆشت یان ماسی)')}</div>
          <div>👊 {tr('مشتێک: ١ بەش سەوزە یان زەڵاتە (~٢٠٠ گرام)', 'کولمەک: ١ بەش کەسکاتی یان زەلاتە (~٢٠٠ گرام)')}</div>
          <div>👍 {tr('پەنجە گەورە: ١ کەوچک چەوریی تەندروست (زەیتی زەیتوون / کەرە / تەحین)', 'تیلێ مەزن: ١ کەڤچکێ چەوریا ساخلەم (زەیتا زەیتوونان / نیڤشک)')}</div>
        </div>
      );
    }

    // 9. Fasting Timer & Ketosis / GKI / Hydration
    if (key === 'fasting_timer' || key === 'safe_refeed' || key === 'ketosis_predict') {
      const hrs = (fastSeconds / 3600).toFixed(2);
      const stage =
        fastSeconds / 3600 >= 16
          ? tr('قۆناغی ئۆتۆفاجی و سووتانی قووڵی چەوری 🔥', 'قۆناغا ئۆتۆفاجی و سۆتنا قوورا چەوری 🔥')
          : fastSeconds / 3600 >= 12
          ? tr('قۆناغی چوونە ناو کیتۆسز ⚡', 'قۆناغا چوونا ناڤ کیتۆسزێ ⚡')
          : tr('دابەزینی ئینسۆلین و ئامادەکاری 💧', 'کێمبوونا ئینسۆلینی و بەرهەڤی 💧');
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-300 font-semibold">{tr('ئامانجی ڕۆژوو:', 'ئامانجا ڕۆژیێ:')}</span>
            <div className="flex gap-1.5">
              {[14, 16, 18, 20].map((h) => (
                <button key={h} type="button" onClick={() => setFastingGoalHrs(h)} className={`px-2.5 py-1 rounded-lg font-mono-num font-bold ${fastingGoalHrs === h ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                  {h}:8
                </button>
              ))}
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-cyan-300">
            {hrs} / {fastingGoalHrs} {tr('کاتژمێر', 'دەمژمێر')}
          </div>
          <div className="text-lime-300 font-semibold">{stage}</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setFastRunning((r) => !r)} className="px-4 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold flex items-center gap-1">
              {fastRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {fastRunning ? tr('وەستان', 'ڕاوەستاندن') : tr('دەستپێکردن', 'دەستپێکرن')}
            </button>
            {onUpdateLog && (
              <button
                type="button"
                onClick={() => {
                  void onUpdateLog({ fastingHours: Number((fastSeconds / 3600).toFixed(1)) });
                  showToast(tr('کاتژمێری ڕۆژوو تۆمارکرا!', 'دەمژمێرێن ڕۆژیێ هاتنە تۆمارکرن!'));
                }}
                className="px-4 py-2 rounded-lg bg-slate-800 text-cyan-300 font-bold"
              >
                {tr('پاشەکەوتکردن لە ئەمڕۆدا', 'هەلگرتن بۆ ئەڤرۆ')}
              </button>
            )}
          </div>
        </div>
      );
    }

    if (key === 'gki_calc' || key === 'ketone_tracker') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400">{tr('شەکری خوێن (mg/dL)', 'شەکرا خوینێ (mg/dL)')}</label>
              <input type="number" value={glucoseVal} onChange={(e) => setGlucoseVal(Math.max(0, Number(e.target.value) || 0))} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('کیتۆن (mmol/L)', 'کیتۆن (mmol/L)')}</label>
              <input type="number" step="0.1" value={ketoneVal} onChange={(e) => setKetoneVal(Math.max(0, Number(e.target.value) || 0))} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
          </div>
          <div className="text-sm font-bold text-lime-300 font-mono-num">
            {glucoseVal <= 0 || ketoneVal <= 0
              ? tr('سەرەتا ڕێژەی شەکر و کیتۆن بنووسە', 'بەراهیکێ ڕێژەیا شەکر و کیتۆنی بنڤیسە')
              : (
                <>
                  GKI = {gkiScore} ·{' '}
                  {gkiScore <= 3 ? tr('کیتۆسزی قووڵ ✨', 'کیتۆسزا قووڵ ✨') : gkiScore <= 6 ? tr('کیتۆسزی باش ✓', 'کیتۆسزا باش ✓') : tr('سەرەتای کیتۆسز', 'دەستپێکا کیتۆسزێ')}
                </>
              )}
          </div>
          {onUpdateLog && (
            <button
              type="button"
              onClick={() => {
                void onUpdateLog({ glucoseMgDl: glucoseVal, ketonesMmol: ketoneVal });
                showToast(tr('پێوانەی کیتۆن و شەکر تۆمارکرا!', 'پێڤانا کیتۆن و شەکرێ هاتە تۆمارکرن!'));
              }}
              className="px-4 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold"
            >
              {tr('تۆمارکردن لە داتای ئەمڕۆ', 'تۆمارکرن د داتایێن ئەڤرۆ دا')}
            </button>
          )}
        </div>
      );
    }

    if (key === 'hydration_glass') {
      const currentMl = todayLog.waterMl || 0;
      const goalMl = profile?.dailyWaterGoalMl || 2500;
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-cyan-300 flex items-center gap-1.5">
              <Droplets className="w-4 h-4" />
              {tr(`ئاوی خوراوەی ئەمڕۆ: ${currentMl} / ${goalMl} مل`, `ئاڤا ڤەخواریا ئەڤرۆ: ${currentMl} / ${goalMl} مل`)}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-cyan-400 transition-all" style={{ width: `${Math.min(100, Math.round((currentMl / goalMl) * 100))}%` }} />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                void onUpdateLog?.({ waterMl: currentMl + 250 });
                showToast('+250 ml 💧');
              }}
              className="px-4 py-2 rounded-lg bg-cyan-400 text-slate-950 font-bold"
            >
              + ٢٥٠ مل ({tr('١ پەرداخ', '١ گلاس')})
            </button>
            <button
              type="button"
              onClick={() => void onUpdateLog?.({ waterMl: Math.max(0, currentMl - 250) })}
              className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300 font-bold"
            >
              - ٢٥٠ مل
            </button>
          </div>
        </div>
      );
    }

    // 10. Gym Calculators & Timers
    if (key === 'calc_1rm' || key === 'progressive_overload') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400">{tr('کێش (کیلۆ)', 'سەنگ (کیلۆ)')}</label>
              <input type="number" value={liftWeight} onChange={(e) => setLiftWeight(Number(e.target.value) || 1)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('ژمارەی دووبارەکردنەوە (Reps)', 'ژمارا دووبارەکرنان (Reps)')}</label>
              <input type="number" value={liftReps} onChange={(e) => setLiftReps(Math.max(1, Number(e.target.value) || 1))} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
          </div>
          <div className="text-sm font-extrabold text-lime-300 font-mono-num">
            1RM = {oneRm} kg · {tr(`ئامانجی داهاتوو: ${liftWeight + 2.5} kg`, `ئامانجا بهێت: ${liftWeight + 2.5} kg`)}
          </div>
          <div className="grid grid-cols-4 gap-2 text-center font-mono-num">
            {[60, 75, 85, 95].map((pct) => (
              <div key={pct} className="rounded-lg bg-slate-800 p-2">
                <div className="text-[10px] text-slate-400">{pct}%</div>
                <div className="font-bold text-cyan-300">{Math.round((oneRm * pct) / 100)} kg</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (key === 'rest_timer' || key === 'sedentary_alert') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            {[45, 60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setRestPreset(sec);
                  setRestLeft(sec);
                  setRestActive(false);
                }}
                className={`px-3 py-1.5 rounded-lg font-mono-num font-bold ${restPreset === sec ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                {sec}s
              </button>
            ))}
          </div>
          <div className="text-3xl font-extrabold font-mono-num text-lime-300">{restLeft}s</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setRestActive((v) => !v)} className="px-4 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold flex items-center gap-1">
              {restActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {restActive ? tr('وەستان', 'ڕاوەستاندن') : tr('دەستپێک', 'دەستپێک')}
            </button>
            <button type="button" onClick={() => { setRestActive(false); setRestLeft(restPreset); }} className="px-3 py-2 rounded-lg bg-slate-800 text-slate-200 font-bold flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" />
              {tr('سفرکردنەوە', 'سفرکرنەڤە')}
            </button>
          </div>
        </div>
      );
    }

    if (key === 'hiit_program') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-300 font-mono-num">
              {tr(`جەولەی ${hiitRound} لە ٨`, `گەڕا ${hiitRound} ژ ٨`)} ·{' '}
              {hiitPhase === 'work' ? tr('جووڵەی خێرا 🔥', 'لڤینا بلەز 🔥') : tr('پشوو 💧', 'بێهنڤەدان 💧')}
            </span>
            <span className="text-2xl font-extrabold font-mono-num text-lime-300">{hiitLeft}s</span>
          </div>
          <button type="button" onClick={() => setHiitActive((a) => !a)} className="px-4 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold">
            {hiitActive ? tr('وەستاندنی HIIT', 'ڕاوەستاندنا HIIT') : tr('دەستپێکردنی HIIT', 'دەستپێکرنا HIIT')}
          </button>
        </div>
      );
    }

    if (key === 'rep_counter') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-cyan-300 font-mono-num">{tr(`سێتی #${setCount}`, `سێتێ #${setCount}`)}</span>
            <span className="text-3xl font-extrabold font-mono-num text-lime-300">{repCount}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setRepCount((r) => r + 1)} className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold">
              +1 {tr('دووبارەکردنەوە', 'دووبارەکرن')}
            </button>
            <button type="button" onClick={() => { setSetCount((s) => s + 1); setRepCount(0); }} className="px-4 py-2.5 rounded-xl bg-cyan-400/20 text-cyan-200 font-bold">
              {tr('سێتی نوێ', 'سێتێ نوو')}
            </button>
            <button type="button" onClick={() => { setSetCount(1); setRepCount(0); }} className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold">
              {tr('سفرکردنەوە', 'سفرکرنەڤە')}
            </button>
          </div>
        </div>
      );
    }

    if (key === 'hr_zones' || key === 'ppg_hr') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <label className="text-slate-400">{tr('تەمەن:', 'ژیی:')}</label>
            <input type="number" value={age} onChange={(e) => setAge(Math.max(12, Number(e.target.value) || 25))} className="w-24 rounded-lg bg-slate-800 px-2 py-1 text-white font-mono-num" />
          </div>
          <div className="font-bold text-amber-300 font-mono-num">
            {tr(`ناوچەی ٢ (سووتاندنی چەوری): ${Math.round(maxHr * 0.6)} – ${Math.round(maxHr * 0.7)} BPM`, `ناوچەیا ٢ (سۆتنا چەوری): ${Math.round(maxHr * 0.6)} – ${Math.round(maxHr * 0.7)} BPM`)}
          </div>
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-400" /> {tr('پێوانەی ترپە بە کلیک:', 'پێڤانا لێدانێ ب کلیک:')}</span>
              <span className="font-mono-num font-bold text-rose-300">{bpmMeasured > 0 ? `${bpmMeasured} BPM` : '-- BPM'}</span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPulseTaps((t) => [...t.slice(-7), Date.now()])} className="px-4 py-2 rounded-lg bg-rose-500/25 border border-rose-400/40 text-rose-200 font-bold">
                {tr('لێدان لەگەڵ ترپەی دڵت 💓', 'کلیک دگەل لێدانا دلێ خۆ 💓')}
              </button>
              <button type="button" onClick={() => setPulseTaps([])} className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300">
                {tr('سفر', 'سفر')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (key === 'recovery_score' || key === 'sleep_analyzer' || key === 'cortisol_check' || key === 'bio_age') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-slate-400">{tr('خەو (کاتژمێر)', 'خەو (دەمژمێر)')}</label>
              <input type="number" step="0.5" value={sleepHrs} onChange={(e) => setSleepHrs(Number(e.target.value) || 0)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('فشار (١–١٠)', 'فشار (١–١٠)')}</label>
              <input type="number" min={1} max={10} value={stressLevel} onChange={(e) => setStressLevel(Number(e.target.value) || 1)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('ئازار (١–١٠)', 'ئێشان (١–١٠)')}</label>
              <input type="number" min={1} max={10} value={sorenessLevel} onChange={(e) => setSorenessLevel(Number(e.target.value) || 1)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1 text-white font-mono-num" />
            </div>
          </div>
          <div className="text-sm font-extrabold text-lime-300 font-mono-num">
            {sleepHrs <= 0
              ? tr('کاتژمێری خەو تۆمار نەکراوە', 'دەمژمێرێن خەوێ نەهاتینە تۆمارکرن')
              : (
                <>
                  {tr(`نمرەی ئامادەباشی: ${recoveryScore}/100`, `نمرەیا بەرهەڤبوونێ: ${recoveryScore}/100`)} ·{' '}
                  {recoveryScore >= 75 ? tr('ئامادەیت بۆ مەشقی قورس 💪', 'تۆ بەرهەڤی بۆ ڕاهێنانا قورس 💪') : tr('باشترە مەشقی سووک و پشوو بێت 🧘', 'باشترە ڕاهێنانا سڤک و بێهنڤەدان بیت 🧘')}
                </>
              )}
          </div>
        </div>
      );
    }

    if (key === 'breathing_guide') {
      const stepsKu = [
        tr('هەناسە هەڵبمژە (٤ چرکە)...', 'هەناسێ هەلبکێشە (٤ چرکە)...'),
        tr('هەناسە بگرە (٤ چرکە)...', 'هەناسێ بگرە (٤ چرکە)...'),
        tr('هەناسە بدەرەوە (٤ چرکە)...', 'هەناسێ بدە دەرڤە (٤ چرکە)...'),
        tr('پشوو بدە (٤ چرکە)...', 'بێهنڤەدان (٤ چرکە)...'),
      ];
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs text-center">
          <div className="text-base font-extrabold text-cyan-300">{stepsKu[breathStep]}</div>
          <button type="button" onClick={() => setBreathActive((b) => !b)} className="px-4 py-2 rounded-lg bg-cyan-400 text-slate-950 font-bold">
            {breathActive ? tr('وەستاندن', 'ڕاوەستاندن') : tr('دەستپێکردنی ٤-٤-٤-٤', 'دەستپێکرنا ٤-٤-٤-٤')}
          </button>
        </div>
      );
    }

    if (key === 'audio_coach') {
      const cues = [
        tr('پشتت ڕێک بگرە و هەناسەی سکی هەڵبمژە — دەست پێ بکە!', 'پشتا خۆ ڕاست بگرە و هەناسەیا زکی هەلبکێشە — دەست پێ بکە!'),
        tr('سێتی کۆتایی! هەموو هێزی خۆت بدە و بە هێواشی دایبنێرەوە!', 'سێتێ دوماهیێ! هەمی هێزا خۆ بدە و هێدی دانە!'),
      ];
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2.5 text-xs">
          {cues.map((c, idx) => (
            <button key={idx} type="button" onClick={() => speakCue(c)} className="w-full text-right p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-200 flex items-center gap-2">
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>{c}</span>
            </button>
          ))}
        </div>
      );
    }

    if (key === 'electrolytes') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2 text-xs text-slate-200">
          <div className="font-bold text-cyan-300">{tr('پێداویستیی ڕۆژانەی کیتۆ:', 'پێدڤیا ڕۆژانە یا کیتۆ:')}</div>
          <div>{tr('• سۆدیۆم (خوێی دەریا/پەمەیی): ٤,٠٠٠–٥,٠٠٠ ملگم (٢ کەوچکی چا)', '• سۆدیۆم (خوێیا دەریایی/پیڤازی): ٤,٠٠٠–٥,٠٠٠ ملگم (٢ کەڤچکێن چایێ)')}</div>
          <div>{tr('• پۆتاسیۆم (ئەڤۆکادۆ، سپێناغ): ٣,٥٠٠ ملگم', '• پۆتاسیۆم (ئەڤۆکادۆ، سپێناخ): ٣,٥٠٠ ملگم')}</div>
          <div>{tr('• مەگنیسیۆم (بادەم، تۆوی کولەکە): ٤٠٠ ملگم پێش خەوتن', '• مەگنیسیۆم (بادەم، تۆڤێ کولندی): ٤٠٠ ملگم بەری نڤستنێ')}</div>
        </div>
      );
    }

    if (key === 'keto_flu') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3">
          <div className="text-xs font-bold text-white">{tr('نیشانەکانی ئەمڕۆت دیاری بکە:', 'نیشانێن خۆ یێن ئەڤرۆ دیار بکە:')}</div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'سەرئێشە', label: tr('سەرئێشە', 'سەرئێشان') },
              { key: 'بێهێزی', label: tr('بێهێزی', 'بێهێزی') },
              { key: 'تینوویەتی', label: tr('تینوویەتی', 'تێهنیبوون') },
              { key: 'کەوتنەگرژیی ماسولکە', label: tr('کەوتنەگرژیی ماسولکە', 'گرژبوونا ماسولکان') },
            ].map((sym) => {
              const active = ketoFluChecks.includes(sym.key);
              return (
                <button
                  key={sym.key}
                  type="button"
                  onClick={() => setKetoFluChecks((p) => (active ? p.filter((x) => x !== sym.key) : [...p, sym.key]))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${active ? 'bg-orange-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                >
                  {sym.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-lime-300">
            {tr('چارەسەری خێرا: ١ پەرداخ ئاو + نیو کەوچکی چا خوێی پەمەیی + ئاوی نیو لیمۆ بخۆرەوە.', 'چارەسەریا بلەز: ١ گلاسێ ئاڤێ + نیڤ کەڤچکێ چایێ خوێیا پیڤازی + ئاڤا نیڤ لیمۆیێ ڤەخۆ.')}
          </p>
        </div>
      );
    }

    if (key === 'body_fat') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="text-slate-400">{tr('باڵا (سم)', 'بەژن (سم)')}</label>
              <input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value) || 170)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('کەمەر (سم)', 'کەمەر (سم)')}</label>
              <input type="number" value={waistCm} onChange={(e) => setWaistCm(Number(e.target.value) || 80)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('مل (سم)', 'ستو (سم)')}</label>
              <input type="number" value={neckCm} onChange={(e) => setNeckCm(Number(e.target.value) || 35)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
          </div>
          <div className="text-sm font-bold text-lime-400 font-mono-num">
            {tr(`ڕێژەی خەمڵێنراوی چەوری لەش: ${bodyFatPct}%`, `ڕێژەیا هژمارتی یا چەوریا لەشی: ${bodyFatPct}%`)}
          </div>
        </div>
      );
    }

    if (key === 'protein_calc') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-slate-400">{tr('کێش (کیلۆ)', 'سەنگ (کیلۆ)')}</label>
              <input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value) || 70)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
            <div>
              <label className="text-slate-400">{tr('تەمەن', 'ژیی')}</label>
              <input type="number" value={age} onChange={(e) => setAge(Number(e.target.value) || 25)} className="w-full mt-1 rounded-lg bg-slate-800 px-2 py-1.5 text-white font-mono-num" />
            </div>
          </div>
          <div className="text-sm font-bold text-cyan-300 font-mono-num">
            {tr(`پڕۆتینی پێویست: ${Math.round(weightKg * (age > 45 ? 1.8 : 1.6))} گرام لە ڕۆژێکدا`, `پرۆتینێ پێدڤی: ${Math.round(weightKg * (age > 45 ? 1.8 : 1.6))} گرام د ڕۆژەکێ دا`)}
          </div>
        </div>
      );
    }

    if (key === 'eat_rainbow') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2">
          <div className="text-xs text-slate-300">{tr('ڕەنگە خوراوەکانی ئەمڕۆ دیاری بکە:', 'ڕەنگێن خوارنێن ئەڤرۆ دیار بکە:')}</div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'سەوز', label: tr('سەوز', 'کەسک') },
              { key: 'سوور', label: tr('سوور', 'سۆر') },
              { key: 'مۆر', label: tr('مۆر', 'مۆر') },
              { key: 'زەرد', label: tr('زەرد', 'زەر') },
              { key: 'سپی', label: tr('سپی', 'سپی') },
            ].map((c) => {
              const active = rainbowColors.includes(c.key);
              return (
                <button key={c.key} type="button" onClick={() => setRainbowColors((p) => (active ? p.filter((x) => x !== c.key) : [...p, c.key]))} className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${active ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                  {active && <Check className="w-3 h-3" />}
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (key === 'voice_log') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3">
          <button type="button" onClick={startVoiceLogging} className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5" />
            {tr('دەستپێکردنی تۆمارکردن بە دەنگ', 'دەستپێکرنا تۆمارکرنێ ب دەنگی')}
          </button>
          {voiceStatus && <p className="text-xs text-lime-300">{voiceStatus}</p>}
          {voiceResult && <p className="text-xs text-white">{tr(`تۆمارکرا: ${voiceResult}`, `هاتە تۆمارکرن: ${voiceResult}`)}</p>}
        </div>
      );
    }

    if (key === 'damage_control') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2 text-xs text-slate-200 leading-relaxed">
          <div className="font-bold text-orange-300">{tr('پلانی ٣-ڕۆژەی ڕێکخستنەوەی دوای لادان:', 'پلانا ٣-ڕۆژی یا ڕێکخستنەڤێ پشتی لادانێ:')}</div>
          <div>{tr('١. ڕۆژی یەکەم: ١٦ کاتژمێر ڕۆژوو + ٣ لیتر ئاو + تەنها گۆشت و سەوزە.', '١. ڕۆژا ئێکێ: ١٦ دەمژمێر ڕۆژی + ٣ لیتر ئاڤ + بتنێ گۆشت و کەسکاتی.')}</div>
          <div>{tr('٢. ڕۆژی دووەم: ٢٠ خولەک ڕۆیشتنی خێرا دوای نانی نیوەڕۆ بۆ سوتاندنی گلایکۆجین.', '٢. ڕۆژا دووێ: ٢٠ خۆلەک ڕێڤەچوونا بلەز پشتی فراڤینێ بۆ سۆتنا گلایکۆجینی.')}</div>
          <div>{tr('٣. ڕۆژی سێیەم: گەڕانەوە بۆ ژەمی کیتۆی پڕ چەوری و گەیشتنەوە بە کیتۆسز.', '٣. ڕۆژا سێیێ: زڤڕین بۆ دانێ کیتۆ یێ پڕ چەوری و گەهشتنەڤە ب کیتۆسزێ.')}</div>
        </div>
      );
    }

    // Interactive Checklists (Supplements, Mobility, Warmup, Micro-goals, Challenges, Muscle Heatmap)
    if (key === 'supplements' || key === 'mobility' || key === 'warmup_cooldown' || key === 'micro_goals' || key === 'challenges') {
      const lists: Record<string, string[]> = {
        supplements: ['ڤیتامین D3 (5000 IU)', 'مەگنیسیۆم گلایسینەیت (400mg)', 'ئۆمێگا-٣ (2000mg)', 'کریاتین مۆنۆهایدرەیت (5g)'],
        mobility: ['سووڕاندنی مل و شان (٢ خولەک)', 'کردنەوەی حەوز و کەمەر (٣ خولەک)', 'کشانی ئەژنۆ و پاژنە (٣ خولەک)', 'هەناسەدانی قووڵ (٢ خولەک)'],
        warmup_cooldown: ['بازدانی سووک یان ڕێکردن (٢ خولەک)', 'گەرمکردنی جومگەی شان', 'سکواتی بێ قورسایی (١٠ جار)', 'کشانی ماسولکە دوای مەشق'],
        micro_goals: ['٨ پەرداخ ئاو تاکو ئێوارە', 'سفر شەکری دەستکرد ئەمڕۆ', '٢٠ خولەک پیاسەی خێرا', 'خەوی پێش کاتژمێر ١١:٣٠'],
        challenges: ['تەحەددای ٣٠ ڕۆژ بێ شەکر', '١٠,٠٠٠ هەنگاوی ڕۆژانە', '١٦ کاتژمێر ڕۆژووی پچڕپچڕ', '٤ ڕۆژ مەشقی جیم لە هەفتەدا'],
      };
      const items = lists[key] || [];
      const activeSet = key === 'supplements' ? supplementChecks : checkedItems;
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2 text-xs">
          {items.map((item) => {
            const on = activeSet.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  if (key === 'supplements') {
                    setSupplementChecks((p) => (on ? p.filter((x) => x !== item) : [...p, item]));
                  } else {
                    handleToggleGenericItem(item);
                  }
                }}
                className={`w-full text-right p-2.5 rounded-lg border flex items-center gap-2 ${on ? 'bg-lime-400/20 border-lime-400/45 text-lime-200' : 'bg-slate-800 border-white/10 text-slate-200'}`}
              >
                <Check className={`w-3.5 h-3.5 ${on ? 'text-lime-400' : 'text-slate-600'}`} />
                <span>{tr(item)}</span>
              </button>
            );
          })}
        </div>
      );
    }

    if (key === 'muscle_heatmap') {
      const muscles = ['سنگ', 'پشت', 'شان', 'قۆڵ', 'قاچ', 'سک'];
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="text-slate-300 font-bold">{tr('ئەو ماسولکانەی ئەم هەفتەیە مەشقت پێ کردوون:', 'ئەو ماسولکێن ئەڤ حەفتیە تە ڕاهێنان پێ کری:')}</div>
          <div className="flex flex-wrap gap-2">
            {muscles.map((m) => {
              const hot = muscleFocus.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMuscleFocus((p) => (hot ? p.filter((x) => x !== m) : [...p, m]))}
                  className={`px-3 py-1.5 rounded-lg font-bold ${hot ? 'bg-orange-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                >
                  {hot ? '🔥 ' : ''}{tr(m)}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // Direct App Toggles & Utilities inside Modal
    if (key === 'dialect_switch') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 flex flex-wrap gap-2 text-xs">
          <button type="button" onClick={() => onChangeDialect?.('sorani')} className={`px-4 py-2 rounded-lg font-bold ${dialect === 'sorani' ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>
            کوردیی ناوەندی (سۆرانی)
          </button>
          <button type="button" onClick={() => onChangeDialect?.('badini')} className={`px-4 py-2 rounded-lg font-bold ${dialect === 'badini' ? 'bg-lime-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>
            کوردیا بادینی
          </button>
        </div>
      );
    }

    if (key === 'ramadan_mode') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="text-slate-300">{tr('دۆخی مانگی ڕەمەزان پارشێو و بەربانگ بەپێی کیتۆ ڕێکدەخات.', 'دۆخێ هەیڤا ڕەمەزانێ پاشێڤ و فتارێ ل دویڤ کیتۆ ڕێکدئێخیت.')}</div>
          <button type="button" onClick={() => onToggleRamadan?.()} className={`px-4 py-2 rounded-lg font-bold ${ramadanMode ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>
            {ramadanMode ? tr('دۆخی ڕەمەزان چالاکە ✓ (داخستن)', 'دۆخێ ڕەمەزانێ چالاکە ✓ (گرتن)') : tr('چالاککردنی دۆخی ڕەمەزان 🌙', 'چالاککرنا دۆخێ ڕەمەزانێ 🌙')}
          </button>
        </div>
      );
    }

    if (key === 'pdf_report') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <div className="text-slate-300">{tr('ڕاپۆڕتی چاپکراو و PDFی پێشکەوتنەکانت بۆ پزیشک یان ڕاهێنەر.', 'ڕاپۆرتا چاپکری و PDF یا پێشکەفتنا تە بۆ نۆژدار یان ڕاهێنەری.')}</div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPrintReport?.();
            }}
            className="px-4 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold"
          >
            {tr('کردنەوەی پێشبینینی ڕاپۆڕتی PDF', 'ڤەکرنا پێشدیتنا ڕاپۆرتا PDF')}
          </button>
        </div>
      );
    }

    if (key === 'data_import') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          <input
            type="file"
            accept=".json,.csv,application/json,text/csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => setImportPreview(String(r.result || '').slice(0, 500));
              r.readAsText(f);
            }}
            className="text-xs text-slate-300"
          />
          {importPreview && <pre className="p-2 rounded bg-slate-950 text-[11px] text-lime-300 overflow-x-auto">{importPreview}</pre>}
        </div>
      );
    }

    if (key === 'xp_levels' || key === 'leaderboard' || key === 'badges_streaks' || key === 'virtual_plant') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between font-bold text-amber-300 font-mono-num">
            <span>XP: {profile?.xp || 0}</span>
            <span>{tr(`ستریک: ${profile?.streakDays || 0} ڕۆژ`, `ستریک: ${profile?.streakDays || 0} ڕۆژ`)}</span>
          </div>
          {leaderboard.slice(0, 4).map((m, i) => (
            <div key={m.userId} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/80">
              <span>#{i + 1} {m.displayName}</span>
              <span className="font-mono-num text-lime-300">{m.xp} XP</span>
            </div>
          ))}
        </div>
      );
    }

    if (key === 'success_stories' || key === 'qa_forum') {
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-2 text-xs max-h-56 overflow-y-auto">
          {posts.slice(0, 4).map((p) => (
            <div key={p.id} className="p-2.5 rounded-lg bg-slate-800/80 space-y-1">
              <div className="font-bold text-white">{p.titleKu}</div>
              <div className="text-slate-400">{p.bodyKu}</div>
            </div>
          ))}
          {posts.length === 0 && (
            <div className="text-slate-400">{tr('هێشتا هیچ پۆستێک نییە.', 'هێشتا چ پۆست نینن.')}</div>
          )}
        </div>
      );
    }

    if (key === 'caffeine_tracker' || key === 'chores_calories') {
      const burn = Math.round(weightKg * 0.06 * 30);
      return (
        <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
          {key === 'caffeine_tracker' ? (
            <>
              <div className="flex items-center justify-between">
                <span>{tr('کافایینی ئەمڕۆ:', 'کافایینا ئەڤرۆ:')}</span>
                <span className="font-mono-num font-bold text-amber-300">{caffeineMg} / 400 mg</span>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setCaffeineMg((c) => c + 80)} className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold">+١ فنجان قاوە (80mg)</button>
                <button type="button" onClick={() => setCaffeineMg(0)} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300">{tr('سفر', 'سفر')}</button>
              </div>
            </>
          ) : (
            <div className="font-bold text-lime-300 font-mono-num">
              <Flame className="w-4 h-4 inline ml-1" />
              {tr(`٣٠ خولەک کاروباری ماڵەوە / پیاسە ≈ ${burn} کالۆری دەسووتێنێت`, `٣٠ خۆلەک کارێ مالێ / ڕێڤەچوون ≈ ${burn} کالۆریان دسۆژیت`)}
            </div>
          )}
        </div>
      );
    }

    // Remaining interactive tools (journal, lab results, carb cycling, cycle sync, plateau, emotions, lessons, maintenance, etc.):
    // Interactive Note / Action Log + Direct AI Guidance button inside the modal!
    return (
      <div className="rounded-xl bg-slate-900/90 p-4 space-y-3 text-xs">
        <div className="font-bold text-cyan-300 flex items-center gap-1.5">
          <Activity className="w-4 h-4" />
          {tr('تۆمارگە و یارمەتیدەری تایبەتی ئامرازەکە:', 'تۆمارگەهـ و هاریکارێ تایبەت یێ ئامرازی:')}
        </div>
        <textarea
          rows={3}
          value={journalText}
          onChange={(e) => {
            setJournalText(e.target.value);
            safeWriteLocal(`zindoofit_100_note_${key}`, e.target.value);
          }}
          placeholder={tr('تێبینی یان پێوانەی خۆت لێرە بنووسە و پاشەکەوت دەبێت...', 'تێبینی یان پێڤانا خۆ ل ڤێرێ بنڤیسە و دێ هێتە هەلگرتن...')}
          className="w-full rounded-lg bg-slate-800 border border-white/10 p-2.5 text-white text-xs"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={aiLoading}
            onClick={() =>
              void handleRunAiTool(
                journalText.trim()
                  ? `${feature.titleKu}: ${journalText.trim()}`
                  : tr(`ڕێنمایی کرداری و کورت بۆ ${feature.titleKu}`, `ڕێنیشاندانا کریاری و کورت بۆ ${tr(feature.titleKu)}`)
              )
            }
            className="px-3.5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold flex items-center gap-1.5 disabled:opacity-50"
          >
            {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {tr('وەرگرتنی ڕێنمایی زیرەک', 'وەرگرتنا ڕێنیشاندانا زیرەک')}
          </button>
        </div>
        {(aiLoading || aiError || aiResult) && (
          <div className="rounded-lg bg-slate-950/90 border border-white/10 p-3 text-slate-200 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
            {aiLoading
              ? tr('خەریکی ئامادەکردنم...', 'مژوولێ بەرهەڤکرنێ مە...')
              : aiError
              ? <span className="text-rose-300">{aiError}</span>
              : aiResult}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-xl w-full glass-panel rounded-2xl p-6 space-y-4 border border-lime-400/35 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <KurdFitLogoBadge size="xs" className="mt-0.5" />
            <div>
              <div className="text-xs text-lime-400 font-mono-num font-bold flex items-center gap-2">
                <span>{tr(`تایبەتمەندی #${feature.id}`, `تایبەتمەندیا #${feature.id}`)}</span>
                <span className="text-slate-400">· {tr(FEATURE_PARTS[feature.part].titleKu)}</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{tr(feature.titleKu)}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('داخستن', 'گرتن')}
            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{tr(feature.descKu)}</p>

        {savedNotice && (
          <div className="rounded-lg bg-lime-400/20 border border-lime-400/45 px-3 py-2 text-xs font-bold text-lime-200 flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            <span>{savedNotice}</span>
          </div>
        )}

        {renderToolBody()}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
          {secondaryTabForTool ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab(secondaryTabForTool);
              }}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-cyan-300 hover:border-cyan-400/50 flex items-center gap-1.5"
            >
              {secondaryTabForTool === 'foods' ? <Utensils className="w-3.5 h-3.5" /> : secondaryTabForTool === 'fasting_gym' ? <Clock className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
              {tr('کردنەوەی پەڕەی تەواو', 'ڤەکرنا لاپەڕێ تەمام')}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-bold text-xs"
          >
            {tr('باشە، داخستن', 'باشە، گرتن')}
          </button>
        </div>
      </div>
    </div>
  );
};
