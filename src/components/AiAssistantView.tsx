import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ChefHat,
  Loader2,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { analyzeFoodKurdish, askGeminiKurdish } from '../services/geminiService';
import { Dialect, UserProfile } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';
import { ProBadge } from './ProfileAndMemberModal';
import {
  FREE_LIFETIME_AI_LIMIT,
  PRO_DAILY_AI_LIMIT,
  getActiveQuotaUserUid,
  getLifetimeFreeAiUsed,
  getUsedAiQuota,
  subscribeAiQuotaUsage,
  subscribeLifetimeFreeAiUsage,
} from '../utils/aiQuota';

interface AiAssistantViewProps {
  userUid?: string;
  dialect: Dialect;
  profile: UserProfile | null;
  freeChatsUsed: number;
  isVip: boolean;
  onConsumeFreeChat: () => Promise<void>;
  onSaveAiPlan: (
    type: 'chat' | 'meal_plan' | 'workout_plan' | 'food_scan',
    prompt: string,
    response: string
  ) => Promise<void>;
  onGoVip: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

async function compressFoodPhoto(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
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
          const fallbackBase64 = rawUrl.split(',')[1] || '';
          if (fallbackBase64.length < 16) {
            reject(new Error('canvas_unavailable'));
            return;
          }
          resolve({ base64: fallbackBase64, mimeType: file.type || 'image/jpeg', dataUrl: rawUrl });
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        let quality = 0.8;
        let compressedUrl = canvas.toDataURL('image/jpeg', quality);
        while (compressedUrl.length > 1_400_000 && quality > 0.4) {
          quality -= 0.14;
          compressedUrl = canvas.toDataURL('image/jpeg', quality);
        }

        const base64 = compressedUrl.split(',')[1] || '';
        if (base64.length < 16) {
          reject(new Error('encode_failed'));
          return;
        }
        resolve({
          base64,
          mimeType: 'image/jpeg',
          dataUrl: compressedUrl,
        });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  userUid,
  dialect,
  freeChatsUsed,
  isVip,
  onConsumeFreeChat,
  onSaveAiPlan,
  onGoVip,
}) => {
  const { tr } = useTr();
  const effectiveUid = userUid || getActiveQuotaUserUid();
  const [liveFreeUsed, setLiveFreeUsed] = useState<number>(() =>
    Math.max(freeChatsUsed, getLifetimeFreeAiUsed(effectiveUid))
  );
  const [assistantUsed, setAssistantUsed] = useState<number>(() =>
    getUsedAiQuota(effectiveUid, 'ai_assistant')
  );
  const [foodAnalyzeUsed, setFoodAnalyzeUsed] = useState<number>(() =>
    getUsedAiQuota(effectiveUid, 'food_analyze')
  );

  useEffect(() => {
    setLiveFreeUsed(Math.max(freeChatsUsed, getLifetimeFreeAiUsed(effectiveUid)));
    setAssistantUsed(getUsedAiQuota(effectiveUid, 'ai_assistant'));
    setFoodAnalyzeUsed(getUsedAiQuota(effectiveUid, 'food_analyze'));
    const unsubDaily = subscribeAiQuotaUsage((key, used) => {
      if (key === 'ai_assistant') setAssistantUsed(used);
      if (key === 'food_analyze') setFoodAnalyzeUsed(used);
    });
    const unsubLifetime = subscribeLifetimeFreeAiUsage((used) => {
      setLiveFreeUsed((prev) => Math.max(prev, used));
    });
    return () => {
      unsubDaily();
      unsubLifetime();
    };
  }, [effectiveUid, freeChatsUsed]);

  const welcomeText = tr(
    'سڵاو! من «یارمەتیدەری تۆ»م لە کوردفیت. بە دەنگ یان نووسین پرسیار دەربارەی ڕاهێنانی جیم، هاندان، کیتۆ یان خواردن بکە.',
    'سلاڤ! ئەز «هاریکارێ تە» مە د کوردفیت دا. ب دەنگ یان نڤیسین پسیارێ ل سەر ڕاهێنانا جیمێ، هاندان، کیتۆ یان خوارنێ بکە.'
  );

  const [mode, setMode] = useState<'chat' | 'lens' | 'fridge' | 'keto_convert'>('chat');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: welcomeText,
    },
  ]);
  const [loading, setLoading] = useState(false);

  // Voice conversation state
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Multimodal Food Analyzer state
  const [foodDescription, setFoodDescription] = useState('');
  const [scanImageBase64, setScanImageBase64] = useState('');
  const [scanMimeType, setScanMimeType] = useState('image/jpeg');
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: welcomeText } : m))
    );
  }, [welcomeText]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop failure
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const effectiveFreeUsed = Math.max(freeChatsUsed, liveFreeUsed);
  const vipGateLocked = !isVip && effectiveFreeUsed >= FREE_LIFETIME_AI_LIMIT;
  const activeUsedQuota = mode === 'lens' ? foodAnalyzeUsed : assistantUsed;
  const activeRemainingQuota = Math.max(0, PRO_DAILY_AI_LIMIT - activeUsedQuota);
  const dailyQuotaLocked = isVip && activeUsedQuota >= PRO_DAILY_AI_LIMIT;
  const isLocked = vipGateLocked || dailyQuotaLocked;

  const speakText = (msgId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (speakingMsgId === msgId) {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[*#]/g, ''));
      utterance.lang = dialect === 'badini' ? 'ku' : 'ckb-IQ';
      utterance.rate = 0.98;
      utterance.onend = () => setSpeakingMsgId(null);
      utterance.onerror = () => setSpeakingMsgId(null);
      setSpeakingMsgId(msgId);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingMsgId(null);
    }
  };

  const handleToggleMic = () => {
    if (isLocked || loading) return;
    setVoiceFeedback(null);

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      setVoiceFeedback(
        tr(
          'ناسینەوەی دەنگ لەم وێبگەڕەدا پشتگیری نەکراوە؛ دەتوانیت بە نووسین پرسیار بنێریت.',
          'ناسینا دەنگی د ڤی وێبگەڕی دا پشتگیری نەبوویە؛ تو دشێی ب نڤیسین پسیارێ بهنێری.'
        )
      );
      return;
    }

    try {
      const rec = new RecCtor();
      rec.lang = 'ckb-IQ';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim() || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setVoiceFeedback(
          tr(
            'نەتوانرا دەنگەکە تۆمار بکرێت؛ تکایە مۆڵەتی مایکرۆفۆن بپشکنە.',
            'نەشیا دەنگ بهێتە تۆمارکرن؛ هیڤیە دەستویریا مایکرۆفۆنێ بپشکنە.'
          )
        );
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceFeedback(
        tr(
          'کردنەوەی مایکرۆفۆن سەرکەوتوو نەبوو.',
          'ڤەکرنا مایکرۆفۆنێ سەرکەفتی نەبوو.'
        )
      );
    }
  };

  const handleSend = async (
    customPrompt?: string,
    saveType: 'chat' | 'meal_plan' | 'workout_plan' = 'chat',
    clearInput = !customPrompt
  ) => {
    const promptText = (customPrompt ?? input).trim();
    if (!promptText || loading || isLocked) return;

    const historyForRequest = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}_u`, role: 'user', text: promptText },
    ]);
    if (clearInput) setInput('');
    setLoading(true);

    try {
      const chatMode = mode === 'fridge' || mode === 'keto_convert' ? mode : 'chat';
      const res = await askGeminiKurdish(promptText, dialect, {
        history: historyForRequest,
        mode: chatMode,
      });

      const assistantId = `${Date.now()}_a`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: 'assistant',
          text: res.text,
          isError: !res.ok,
        },
      ]);

      setAssistantUsed(getUsedAiQuota(effectiveUid, 'ai_assistant'));
      setLiveFreeUsed(Math.max(freeChatsUsed, getLifetimeFreeAiUsed(effectiveUid)));
      if (res.ok) {
        if (autoSpeak) {
          speakText(assistantId, res.text);
        }
        try {
          await onConsumeFreeChat();
        } catch (err) {
          console.warn('Free chat consumption sync skipped:', err);
        }
        try {
          await onSaveAiPlan(saveType, promptText, res.text);
        } catch (err) {
          console.warn('AI plan history save skipped:', err);
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}_err`,
          role: 'assistant',
          text: tr(
            'کێشەیەک لە کاتی ناردنی پرسیارەکە ڕوویدا، تکایە دووبارە هەوڵ بدەرەوە.',
            'ئاریشەیەک د دەمێ هنارتنا پسیارێ دا ڕویدا، هیڤیە دووبارە بزاڤێ بکە.'
          ),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleFoodFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isLocked) return;
    setScanError(null);
    setScanResult(null);
    setIsPreparingImage(true);

    try {
      const prepared = await compressFoodPhoto(file);
      setScanPreview(prepared.dataUrl);
      setScanImageBase64(prepared.base64);
      setScanMimeType(prepared.mimeType);
    } catch {
      setScanPreview(null);
      setScanImageBase64('');
      setScanError(
        tr(
          'نەتوانرا وێنەکە بخوێنرێتەوە یان فۆرماتەکەی پشتگیری نەکراوە؛ تکایە وێنەیەکی JPEG یان PNG هەڵبژێرە.',
          'نەشیا وێنە بهێتە خواندن یان فۆرماتێ وێ نەگونجایە؛ هیڤیە وێنەیەکێ JPEG یان PNG هەلبژێرە.'
        )
      );
    } finally {
      setIsPreparingImage(false);
    }
  };

  const handleRunFoodAnalysis = async () => {
    if (isLocked || loading || isPreparingImage) return;
    if (!scanImageBase64 && !foodDescription.trim()) {
      setScanError(
        tr(
          'تکایە وێنەی خواردن هەڵبژێرە یان وەسفی ژەمەکەت بنووسە.',
          'هیڤیە وێنێ خوارنێ هەلبژێرە یان پەسنا دانێ خۆ بنڤیسە.'
        )
      );
      return;
    }

    setScanError(null);
    setScanResult(null);
    setLoading(true);
    try {
      const res = await analyzeFoodKurdish({
        imageBase64: scanImageBase64 || undefined,
        mimeType: scanMimeType,
        description: foodDescription.trim() || undefined,
        dialect,
      });

      setFoodAnalyzeUsed(getUsedAiQuota(effectiveUid, 'food_analyze'));
      setLiveFreeUsed(Math.max(freeChatsUsed, getLifetimeFreeAiUsed(effectiveUid)));
      if (res.ok && res.text.trim()) {
        setScanResult(res.text);
        try {
          await onConsumeFreeChat();
        } catch (err) {
          console.warn('Free chat consumption sync skipped:', err);
        }
        try {
          await onSaveAiPlan(
            'food_scan',
            foodDescription.trim() || tr('شیکردنەوەی وێنەی خواردن', 'شیکاریا وێنێ خوارنێ'),
            res.text
          );
        } catch (err) {
          console.warn('Food scan history save skipped:', err);
        }
      } else {
        setScanResult(null);
        setScanError(
          res.text ||
            tr(
              'نەتوانرا شیکردنەوەی خواردن وەربگیرێت، تکایە دووبارە هەوڵ بدەرەوە.',
              'نەشیا شیکاریا خوارنێ بهێتە وەرگرتن، هیڤیە دووبارە بزاڤێ بکە.'
            )
        );
      }
    } catch {
      setScanResult(null);
      setScanError(
        tr(
          'هەڵەیەکی نەخوازراو لە کاتی شیکردنەوەی خواردن ڕوویدا. تکایە دووبارە هەوڵ بدەرەوە.',
          'شاشیەکا نەچاڤەڕێکری د دەمێ شیکارکرنا خوارنێ دا ڕویدا. هیڤیە دووبارە بزاڤێ بکە.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const remainingFree = Math.max(0, FREE_LIFETIME_AI_LIMIT - effectiveFreeUsed);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <KurdFitLogoBadge size="xs" className="mt-0.5" />
          <div>
            <h2 className="text-2xl font-bold text-white flex flex-wrap items-center gap-2">
              <span>{tr('یارمەتیدەری تۆ — ژیریی دەستکرد و دەنگ', 'هاریکارێ تە — ژیریا دەستکرد و دەنگ')}</span>
              {isVip && <ProBadge compact />}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
              {isVip ? (
                <>
                  <span className="text-amber-300 font-bold">
                    {tr('ئەندامێتی PRO چالاکە (٣٠ پرسیار / ڕۆژ)', 'ئەندامبوونا PRO چالاکە (٣٠ پسیار / ڕۆژ)')}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span
                    className={`px-2 py-0.5 rounded-lg border font-mono-num font-bold ${
                      dailyQuotaLocked
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                        : 'bg-slate-900 border-white/10 text-lime-300'
                    }`}
                  >
                    {mode === 'lens'
                      ? tr(`شیکەرەوەی خواردن: ${activeRemainingQuota} / ${PRO_DAILY_AI_LIMIT}`, `شیکەرێ خوارنێ: ${activeRemainingQuota} / ${PRO_DAILY_AI_LIMIT}`)
                      : tr(`یارمەتیدەری تۆ: ${activeRemainingQuota} / ${PRO_DAILY_AI_LIMIT}`, `هاریکارێ تە: ${activeRemainingQuota} / ${PRO_DAILY_AI_LIMIT}`)}
                  </span>
                </>
              ) : (
                <span
                  className={`px-2.5 py-0.5 rounded-lg border font-mono-num font-bold ${
                    vipGateLocked
                      ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                      : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  }`}
                >
                  {tr(
                    `پرسیاری بێبەرامبەر (بۆ هەتاهەتایە): ${remainingFree} / ${FREE_LIFETIME_AI_LIMIT}`,
                    `پسیارێن بێ بەرامبەر (هەتا هەتایە): ${remainingFree} / ${FREE_LIFETIME_AI_LIMIT}`
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-white/10">
          {[
            { id: 'chat', label: tr('گفتوگۆ و دەنگ', 'گۆتوبێژ و دەنگ'), icon: Sparkles },
            { id: 'lens', label: tr('شیکەرەوەی خواردن', 'شیکەرێ خوارنێ'), icon: Camera },
            { id: 'fridge', label: tr('شێفی ناو سەلاجە', 'شێفێ د ناڤ سەلاجێ دا'), icon: ChefHat },
            { id: 'keto_convert', label: tr('گۆڕەری خواردن بۆ کیتۆ', 'گوهۆڕێ خوارنێ بۆ کیتۆ'), icon: Utensils },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as typeof mode)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {vipGateLocked && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-amber-200">
                {tr(
                  `هەموو ${FREE_LIFETIME_AI_LIMIT} پرسیارە بێبەرامبەرەکەت بۆ هەتاهەتایە بەکارهێناوە`,
                  `تە هەمی ${FREE_LIFETIME_AI_LIMIT} پسیارێن بێ بەرامبەر بۆ هەتا هەتایە بکارئینانە`
                )}
              </h3>
              <p className="text-sm text-amber-100/80 mt-0.5">
                {tr(
                  `بۆ وەرگرتنی ${PRO_DAILY_AI_LIMIT} پرسیار لە ڕۆژێکدا لەگەڵ «یارمەتیدەری تۆ»، شیکەرەوەی خواردن و پلانی کیتۆ و جیم، پاکێجی PRO بکڕە.`,
                  `بۆ وەرگرتنا ${PRO_DAILY_AI_LIMIT} پسیاران د ڕۆژێ دا دگەل «هاریکارێ تە»، شیکەرێ خوارنێ و پلانا کیتۆ و جیمێ، پاکێجا PRO بکڕە.`
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoVip}
            className="px-5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-bold text-sm hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0"
          >
            {tr('کڕین و چالاککردنی PRO (٣٠ پرسیار / ڕۆژ)', 'کڕین و چالاککرنا PRO (٣٠ پسیار / ڕۆژ)')}
          </button>
        </div>
      )}

      {dailyQuotaLocked && (
        <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 p-4 flex items-center gap-3 text-xs sm:text-sm text-rose-100 font-bold">
          <Lock className="w-5 h-5 text-rose-300 shrink-0" aria-hidden="true" />
          <span>
            {mode === 'lens'
              ? tr(
                  `سنووری ڕۆژانەی ${PRO_DAILY_AI_LIMIT} پشکنینی خواردنی PROت تەواو بووە بۆ ئەمڕۆ. سبەینێ بە شێوەی خۆکار نوێ دەبێتەوە.`,
                  `سنۆرێ ڕۆژانە یێ ${PRO_DAILY_AI_LIMIT} پشکنینێن خوارنێ یێن PRO بۆ ئەڤرۆ تەمام بوویە. سوبەهی ب شێوەیێ خۆکار نوو دبیتەڤە.`
                )
              : tr(
                  `سنووری ڕۆژانەی ${PRO_DAILY_AI_LIMIT} پرسیاری PROت بۆ ئەم زیرەکییە تەواو بووە. سبەینێ بە شێوەی خۆکار نوێ دەبێتەوە.`,
                  `سنۆرێ ڕۆژانە یێ ${PRO_DAILY_AI_LIMIT} پسیارێن PRO بۆ ڤێ ژیریا دەستکرد تەمام بوویە. سوبەهی ب شێوەیێ خۆکار نوو دبیتەڤە.`
                )}
          </span>
        </div>
      )}

      {mode === 'lens' ? (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-white">
                {tr(
                  'شیکەرەوەی خواردن بە وێنە و وەسف (Multimodal)',
                  'شیکەرێ خوارنێ ب وێنە و پەسن (Multimodal)'
                )}
              </h3>
              <p className="text-sm text-slate-400">
                {tr(
                  'وێنەی قاپەکەت باربکە یان ناو و وەسفی ژەمەکەت بنووسە بۆ خەمڵاندنی پێکهاتە، قەبارە و ماکرۆکان.',
                  'وێنێ سەحنێ خۆ باربکە یان ناڤ و پەسنا دانێ خۆ بنڤیسە بۆ هژمارتنا پێکهاتە، قەبارە و ماکرۆیان.'
                )}
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*"
              onChange={handleFoodFileSelected}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isLocked || loading || isPreparingImage}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-sm hover:bg-cyan-300 disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
              >
                {isPreparingImage ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="w-4 h-4" aria-hidden="true" />
                )}
                {isPreparingImage
                  ? tr('ئامادەکردنی وێنە...', 'بەرهەڤکرنا وێنەی...')
                  : scanPreview
                  ? tr('گۆڕینی وێنە', 'گوهۆڕینا وێنەی')
                  : tr('هەڵبژاردن یان گرتنی وێنە', 'هەلبژارتن یان گرتنا وێنەی')}
              </button>
              {scanPreview && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setScanPreview(null);
                    setScanImageBase64('');
                    setScanResult(null);
                    setScanError(null);
                  }}
                  className="px-3 py-2.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {tr('لابردنی وێنە', 'لادانا وێنەی')}
                </button>
              )}
            </div>
          </div>

          {/* Meal Description Text Input + Analyze CTA */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-300 block">
              {tr(
                'وەسفی ژەمەکەت بنووسە (بە تەنها یان لەگەڵ وێنەکە):',
                'پەسنا دانێ خۆ بنڤیسە (ب تەنێ یان دگەل وێنەی):'
              )}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                enterKeyHint="send"
                value={foodDescription}
                onChange={(e) => setFoodDescription(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleRunFoodAnalysis();
                  }
                }}
                disabled={isLocked || loading}
                placeholder={tr(
                  'بۆ نموونە: ٢٠٠ گرام سنگی مریشکی برژاو + سەلاتەی خەیار و زەیتوون + ٢ کەوچک ماست...',
                  'بۆ نموونە: ٢٠٠ گرام سینگێ مریشکا برژای + زەلاتا خەیار و زەیتوونان + ٢ کەوچک ماست...'
                )}
                className="w-full min-w-0 flex-1 rounded-xl bg-slate-900 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                disabled={isLocked || loading || isPreparingImage || (!scanImageBase64 && !foodDescription.trim())}
                onClick={() => void handleRunFoodAnalysis()}
                className="px-5 py-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-sm hover:bg-lime-300 disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                )}
                {loading
                  ? tr('شیکردنەوە...', 'شیکارکرن...')
                  : tr('شیکردنەوەی خواردن', 'شیکارکرنا خوارنێ')}
              </button>
            </div>
          </div>

          {/* Clear Approximate / Non-Medical Disclaimer Banner */}
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {tr(
                'تێبینی: هەموو خەمڵاندنەکانی پێکهاتە، قەبارە و کالۆری تەنها نزیکەیین (تەقریبی) بۆ زانیاریی گشتی و بە هیچ شێوەیەک ڕاوێژی پزیشکی یان کلینیکی خۆراک نین.',
                'تێبینی: هەمی هژمارتنێن پێکهاتە، قەبارە و کالۆریان بتنێ نێزیکرینە (تەقریبی نە) بۆ پێزانینێن گشتی و ب چ ڕەنگی شیرەتکاریا پزیشکی یان کلینیکی نینن.'
              )}
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-5 items-start">
            {scanPreview && (
              <img
                src={scanPreview}
                alt={tr('وێنەی خواردن', 'وێنێ خوارنێ')}
                className="w-full max-h-72 object-cover rounded-xl border border-white/10"
              />
            )}
            <div
              role="status"
              aria-live="polite"
              className={`rounded-xl bg-slate-900/90 border p-4 text-sm whitespace-pre-wrap leading-relaxed min-h-[140px] ${
                scanError
                  ? 'border-rose-400/50 bg-rose-500/10 text-rose-100'
                  : loading
                  ? 'border-cyan-400/40 text-cyan-200'
                  : 'border-white/10 text-slate-200'
              } ${scanPreview ? '' : 'md:col-span-2'}`}
            >
              {loading ? (
                <div className="flex items-center gap-3 font-semibold text-cyan-300">
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                  <span>
                    {tr('خەریکی شیکردنەوەی خواردنەکەم...', 'مژوولێ شیکارکرنا خوارنێ مە...')}
                  </span>
                </div>
              ) : scanError ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 text-rose-200 font-semibold">
                    <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{scanError}</span>
                  </div>
                  {(scanImageBase64 || foodDescription.trim()) && !isLocked && (
                    <button
                      type="button"
                      onClick={() => void handleRunFoodAnalysis()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-bold text-rose-100 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      {tr('دووبارە هەوڵبدەرەوە', 'دووبارە بزاڤێ بکە')}
                    </button>
                  )}
                </div>
              ) : scanResult ? (
                scanResult
              ) : (
                <span className="text-slate-400">
                  {tr('ئەنجام لێرەدا دەردەکەوێت', 'ئەنجام ل ڤێرێ دێ دەرکەڤیت')}
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl p-3.5 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="text-xs text-slate-300">
              {tr(
                'ڕاهێنەری قسەکەر و نووسراو بۆ وەرزش، هاندان و پرسیاری لەشجوانی',
                'ڕاهێنەرێ ئاخفتنێ و نڤیسینێ بۆ وەرزش، هاندان و پسیارێن لەشجوانیێ'
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !autoSpeak;
                setAutoSpeak(next);
                if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                  setSpeakingMsgId(null);
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-colors ${
                autoSpeak
                  ? 'bg-cyan-400/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {autoSpeak
                ? tr('خوێندنەوەی دەنگی چالاکە', 'خواندنا دەنگی چالاکە')
                : tr('خوێندنەوەی ئۆتۆماتیکیی دەنگ', 'خواندنا ئۆتۆماتیک یا دەنگی')}
            </button>
          </div>

          {mode === 'fridge' && (
            <div className="rounded-xl bg-slate-900/70 border border-white/10 p-4 text-sm text-slate-300">
              {tr(
                'ئەو پێداویستییانەی لە سەلاجەکەتدا هەیە بینووسە (بۆ نموونە: هێلکە، پەنیر، تەماتە، گوێز، سنگە مریشک) تاکو ژەمێکی کیتۆی خێرات بۆ دروست بکەم.',
                'ئەو پێدڤیێن د ناڤ سەلاجا تەدا هەین بنڤیسە (بۆ نموونە: هێک، پەنیر، تەماتە، گویز، سینگێ مریشکێ) دا کو دانەکێ کیتۆ یێ بلەز بۆ تە چێکەم.'
              )}
            </div>
          )}
          {mode === 'keto_convert' && (
            <div className="rounded-xl bg-slate-900/70 border border-white/10 p-4 text-sm text-slate-300">
              {tr(
                'ناوی هەر خواردنێکی کوردی بنووسە (وەک: یاپراخ، بریانی، کوفتە، فاسۆلیا) تاکو بگۆڕدرێت بۆ وەشانی تەواوی کیتۆ بە کەمترین کارب.',
                'ناڤێ هەر خوارنەکا کوردی بنڤیسە (وەک: یاپراخ، بریانی، کفتە، فاسۆلیا) دا کو بهێتە گوهۆڕین بۆ وەشانێ تەمامێ کیتۆ ب کێمترین کارب.'
              )}
            </div>
          )}

          <div ref={chatScrollRef} className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap space-y-2 ${
                    m.role === 'user'
                      ? 'bg-lime-400/15 border border-lime-400/30 text-lime-100'
                      : m.isError
                      ? 'bg-rose-500/15 border border-rose-400/40 text-rose-100'
                      : 'bg-slate-900/90 border border-white/10 text-slate-100'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.role === 'assistant' && !m.isError && (
                    <button
                      type="button"
                      onClick={() => speakText(m.id, m.text)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {speakingMsgId === m.id
                        ? tr('وەستاندنی دەنگ', 'ڕاوەستاندنا دەنگی')
                        : tr('گوێگرتن بە دەنگ', 'گوهلێبوون ب دەنگی')}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-cyan-300">
                {tr('خەریکی بیرکردنەوەم...', 'مژوولێ هزرکرنێ مە...')}
              </div>
            )}
          </div>

          {voiceFeedback && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2 text-xs text-amber-200">
              {voiceFeedback}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isLocked || loading}
              onClick={() =>
                handleSend(
                  tr(
                    'پلانێکی کیتۆی یەک ڕۆژەم بۆ بنووسە بە خواردنی کوردی کە کاربی سافی لە ٢٠ گرام کەمتر بێت.',
                    'پلانەکا کیتۆ یا ئێک ڕۆژی ب خوارنا کوردی بۆ من بنڤیسە کو کاربا سافی ژ ٢٠ گرامان کێمتر بیت.'
                  ),
                  'meal_plan'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs text-slate-200 whitespace-nowrap"
            >
              {tr('پلانی کیتۆی کوردی', 'پلانا کیتۆ یا کوردی')}
            </button>
            <button
              type="button"
              disabled={isLocked || loading}
              onClick={() =>
                handleSend(
                  tr(
                    'یاپراخی کوردی چۆن بگۆڕم بۆ ڕێجیمی کیتۆ؟',
                    'یاپراخا کوردی چاوا بگوهۆڕم بۆ ڕێجیما کیتۆ؟'
                  ),
                  'meal_plan'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs text-slate-200 whitespace-nowrap"
            >
              {tr('یاپراخ بە کیتۆ', 'یاپراخ ب کیتۆ')}
            </button>
            <button
              type="button"
              disabled={isLocked || loading}
              onClick={() =>
                handleSend(
                  tr(
                    'ڕاهێنانێکی ٤ ڕۆژەی جیمم بۆ دروست بکە بۆ توانەوەی چەوری و پاراستنی ماسولکە.',
                    'ڕاهێنانەکا ٤ ڕۆژی یا جیمێ بۆ من چێکە بۆ حەلاندنا چەوری و پاراستنا ماسولکان.'
                  ),
                  'workout_plan'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs text-slate-200 whitespace-nowrap"
            >
              {tr('پلانی جیم', 'پلانا جیمێ')}
            </button>
            <button
              type="button"
              disabled={isLocked || loading}
              onClick={() =>
                handleSend(
                  tr(
                    'ئەمڕۆ هەست بە ماندوێتی دەکەم، چەند ڕستەیەکی هاندان و ڕاهێنانێکی سووکم پێ بدە.',
                    'ئەڤرۆ ئەز هەست ب وەستیانێ دکەم، چەند گوتنێن هاندانێ و ڕاهێنانەکا سڤک بدە من.'
                  )
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs text-slate-200 whitespace-nowrap"
            >
              {tr('هاندان و وزە', 'هاندان و وزە')}
            </button>
            <button
              type="button"
              disabled={isLocked || loading}
              onClick={() => handleSend(tr('کێ تۆی دروست کردووە؟', 'کی تو چێکری؟'))}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs text-slate-200 whitespace-nowrap"
            >
              {tr('دروستکەری بەرنامە کێیە؟', 'چێکەرێ بەرنامەی کی یە؟')}
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = input.trim();
              if (!trimmed || loading || isLocked) return;
              const prefix =
                mode === 'fridge'
                  ? tr(
                      'ئەم شتانەم لە سەلاجەدا هەیە، خواردنێکی کیتۆی پێ دروست بکە: ',
                      'ئەڤ تشتە د ناڤ سەلاجا من دا هەنە، خوارنەکا کیتۆ پێ چێکە: '
                    )
                  : mode === 'keto_convert'
                  ? tr(
                      'ئەم خواردنە کوردییە بگۆڕە بۆ کیتۆ و بڕی ماکرۆکانی بنووسە: ',
                      'ڤێ خوارنا کوردی بگوهۆڕە بۆ کیتۆ و بڕێ ماکرۆیێن وێ بنڤیسە: '
                    )
                  : '';
              void handleSend(prefix + trimmed, 'chat', true);
            }}
            className="flex items-center gap-1.5 sm:gap-2 pt-2 border-t border-white/10 w-full min-w-0"
          >
            <button
              type="button"
              disabled={isLocked || loading}
              onClick={handleToggleMic}
              title={
                isListening
                  ? tr('وەستاندنی مایکرۆفۆن', 'ڕاوەستاندنا مایکرۆفۆنێ')
                  : tr('قسەکردن بە مایکرۆفۆن', 'ئاخفتن ب مایکرۆفۆنێ')
              }
              aria-label={tr('قسەکردن بە مایکرۆفۆن', 'ئاخفتن ب مایکرۆفۆنێ')}
              className={`p-2.5 sm:p-3 rounded-xl border transition-colors shrink-0 disabled:opacity-50 ${
                isListening
                  ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                  : 'bg-slate-900 border-white/10 text-cyan-300 hover:border-cyan-400'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              enterKeyHint="send"
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  const trimmed = input.trim();
                  if (!trimmed || loading || isLocked) return;
                  const prefix =
                    mode === 'fridge'
                      ? tr(
                          'ئەم شتانەم لە سەلاجەدا هەیە، خواردنێکی کیتۆی پێ دروست بکە: ',
                          'ئەڤ تشتە د ناڤ سەلاجا من دا هەنە، خوارنەکا کیتۆ پێ چێکە: '
                        )
                      : mode === 'keto_convert'
                      ? tr(
                          'ئەم خواردنە کوردییە بگۆڕە بۆ کیتۆ و بڕی ماکرۆکانی بنووسە: ',
                          'ڤێ خوارنا کوردی بگوهۆڕە بۆ کیتۆ و بڕێ ماکرۆیێن وێ بنڤیسە: '
                        )
                      : '';
                  void handleSend(prefix + trimmed, 'chat', true);
                }
              }}
              disabled={isLocked || loading}
              placeholder={
                dailyQuotaLocked
                  ? tr('سنووری ٣٠ پرسیاری ئەمڕۆ تەواو بوو...', 'سنۆرێ ٣٠ پسیارێن ئەڤرۆ تەمام بوو...')
                  : vipGateLocked
                  ? tr('پێویستە ئەندامێتی PRO / VIP چالاک بکەیت...', 'پێدڤیە ئەندامبوونا PRO / VIP چالاک بکەی...')
                  : isListening
                  ? tr('گوێ دەگرم — قسە بکە...', 'گوهـ لێ دگرم — باخڤە...')
                  : tr('پرسیارەکەت بنووسە...', 'پسیارا خۆ بنڤیسە...')
              }
              className="w-full min-w-0 flex-1 rounded-xl bg-slate-900 border border-white/10 px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-lime-400"
            />
            <button
              type="submit"
              disabled={isLocked || loading || !input.trim()}
              aria-label={tr('ناردن', 'هنارتن')}
              title={tr('ناردن', 'هنارتن')}
              className="px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-lime-400 text-slate-950 font-bold text-xs sm:text-sm hover:bg-lime-300 disabled:opacity-50 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tr('ناردن', 'هنارتن')}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
