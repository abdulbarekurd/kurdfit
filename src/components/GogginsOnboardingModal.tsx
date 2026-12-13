import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Flame,
  ImagePlus,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { GogginsFitnessLevel, GogginsGoal } from '../types/zindoofit';
import { getAgeCalibration } from '../data/goggins100Features';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface GogginsOnboardingModalProps {
  open: boolean;
  displayName: string;
  initialAge?: number;
  initialWeightKg?: number;
  saving: boolean;
  onComplete: (payload: {
    age: number;
    fitnessLevel: GogginsFitnessLevel;
    goal: GogginsGoal;
    baselineImageData: string;
    weightKg?: number;
    noteKu?: string;
  }) => Promise<void>;
  onClose?: () => void;
}

async function compressFullBodyImage(source: File | HTMLVideoElement): Promise<string> {
  return new Promise((resolve, reject) => {
    const drawToCanvas = (imgOrVideo: HTMLImageElement | HTMLVideoElement, srcW: number, srcH: number) => {
      const maxDim = 760;
      let w = srcW || 640;
      let h = srcH || 760;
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
        reject(new Error('canvas_unavailable'));
        return;
      }
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(imgOrVideo, 0, 0, w, h);
      let quality = 0.78;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > 185000 && quality > 0.25) {
        quality -= 0.1;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      if (dataUrl.length > 205000) {
        reject(new Error('image_too_large'));
        return;
      }
      resolve(dataUrl);
    };

    if (source instanceof HTMLVideoElement) {
      drawToCanvas(source, source.videoWidth || 640, source.videoHeight || 480);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => drawToCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(source);
  });
}

export const GogginsOnboardingModal: React.FC<GogginsOnboardingModalProps> = ({
  open,
  displayName,
  initialAge,
  initialWeightKg,
  saving,
  onComplete,
  onClose,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [age, setAge] = useState<number>(initialAge && initialAge >= 13 && initialAge <= 95 ? initialAge : 26);
  const [fitnessLevel, setFitnessLevel] = useState<GogginsFitnessLevel>('intermediate');
  const [goal, setGoal] = useState<GogginsGoal>('mental_strength');
  const [weightKg, setWeightKg] = useState<number>(initialWeightKg && initialWeightKg >= 25 ? initialWeightKg : 80);
  const [baselineImageData, setBaselineImageData] = useState<string>('');
  const [noteKu, setNoteKu] = useState<string>('');
  const [cameraOn, setCameraOn] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOn(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
    }
    return () => stopCamera();
  }, [open]);

  if (!open) return null;

  const calibration = getAgeCalibration(age, fitnessLevel, goal);
  const safeName = (displayName || 'پاڵەوان').trim();

  const startCamera = async () => {
    setCamError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCamError('کامێرا لەم براوزەرەدا پشتگیری ناکرێت؛ دەتوانیت وێنە ئەپڵۆد بکەیت.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCamError('مۆڵەتی کامێرا نەدرا یان کامێرا بەردەست نییە؛ دەتوانیت لە ڕێگەی فایلی وێنەوە ئەپڵۆدی بکەیت.');
    }
  };

  const handleCaptureFromVideo = async () => {
    if (!videoRef.current) return;
    setCamError(null);
    try {
      const dataUrl = await compressFullBodyImage(videoRef.current);
      setBaselineImageData(dataUrl);
      stopCamera();
    } catch {
      setCamError('نەتوانرا وێنەکە وەربگیرێت، تکایە دووبارە هەوڵبدە.');
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setCamError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCamError('تکایە تەنها فایلی وێنە هەڵبژێرە.');
      return;
    }
    try {
      const dataUrl = await compressFullBodyImage(file);
      setBaselineImageData(dataUrl);
      stopCamera();
    } catch {
      setCamError('وێنەکە زۆر گەورە بوو یان نەتوانرا بخوێنرێتەوە؛ وێنەیەکی تر هەڵبژێرە.');
    }
  };

  const handleFinish = async () => {
    setSubmitError(null);
    if (age < 13 || age > 95) {
      setSubmitError('تکایە تەمەنێکی دروست لە نێوان ١٣ بۆ ٩٥ بنووسە.');
      setStep(2);
      return;
    }
    if (!baselineImageData) {
      setSubmitError('وێنەی تەواوی جەستەی ڕۆژی یەکەم ناچارییە پێش کردنەوەی دۆخی دەیڤد گۆگینز.');
      return;
    }
    try {
      await onComplete({
        age,
        fitnessLevel,
        goal,
        baselineImageData,
        weightKg,
        noteKu: noteKu.trim() || 'ڕۆژی یەکەم — سەرەتای گۆڕانکاریی پۆڵایین',
      });
    } catch {
      setSubmitError('نەتوانرا زانیارییەکان پاشەکەوت بکرێن. تکایە دووبارە هەوڵبدە.');
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl rounded-3xl border border-orange-500/40 bg-gradient-to-b from-[#0E0D12] via-[#090B10] to-[#05070B] p-6 sm:p-8 shadow-2xl space-y-6 my-auto"
      >
        {/* Top Progress Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <KurdFitLogoBadge size="xs" />
            <span className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-400/50 flex items-center justify-center text-orange-400">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-xs font-bold text-orange-400">دۆخی دەیڤد گۆگینز — کوردفیت</div>
              <div className="text-[11px] text-slate-400 font-mono-num">هەنگاوی {step} لە ٣</div>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="داخستن"
              className="p-2 rounded-xl bg-slate-900 text-slate-400 hover:text-white border border-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.35 }}
              className="space-y-6 text-center py-2"
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.45 }}
                className="mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-500/30 via-amber-400/20 to-red-500/20 border border-orange-400/60 flex items-center justify-center shadow-lg shadow-orange-500/20"
              >
                <Sparkles className="w-10 h-10 text-orange-300" aria-hidden="true" />
              </motion.div>

              <div className="space-y-3">
                <div className="text-xs font-extrabold text-amber-300 tracking-wide">
                  پەیامی تایبەتی سەرەتا — بێ بیانوو، تەنها کار
                </div>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-snug">
                  بەخێربێیت، <span className="text-orange-400">{safeName}</span>!
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto">
                  ئەمڕۆ ئەو ڕۆژەیە کە لە ناوچەی ئارامی دەردەچیت. مێشکت کاتێک دەڵێت «بەسە و ماندووم»، تەنها{' '}
                  <strong className="text-orange-300 font-mono-num">٤٠٪</strong>ـی توانای ڕاستەقینەت بەکارهێناوە. ئامادەیت سنوورەکانت بشکێنیت و ١٠٠ تایبەتمەندیی پۆڵایین بکەیتەوە؟
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 text-right text-xs">
                <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3.5 space-y-1">
                  <div className="font-bold text-orange-300">١. گونجاندن بە تەمەن</div>
                  <p className="text-slate-400">ڕاهێنان و قورسایی بە تەمەن و ئاستی تۆ ڕێکدەخرێت.</p>
                </div>
                <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3.5 space-y-1">
                  <div className="font-bold text-cyan-300">٢. وێنەی ڕۆژی یەکەم</div>
                  <p className="text-slate-400">تەنها لای خۆت دەپارێزرێت بۆ بەراوردی پێش و پاش.</p>
                </div>
                <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-3.5 space-y-1">
                  <div className="font-bold text-lime-300">٣. کامێرای ژماردن</div>
                  <p className="text-slate-400">١٠٠ ئامراز و ژماردنی جووڵەی تەواو بێ نیوە-جووڵە.</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-400 to-lime-400 text-slate-950 font-extrabold text-sm sm:text-base hover:brightness-105 transition-all flex items-center justify-center gap-2 shadow-xl shadow-orange-500/20"
              >
                <span>ئامادەم — با دەست پێبکەین</span>
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.35 }}
              className="space-y-5"
            >
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                  <UserCheck className="w-6 h-6 text-orange-400" aria-hidden="true" />
                  سەرەتا تەمەن، پاشان ئاست و ئامانجت دیاری بکە
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  بۆ سەلامەتیی جومگە و دڵت، توندێتی ڕاهێنان و پلیکانەی جووڵەکان ڕاستەوخۆ بە تەمەنت دەگونجێنرێت.
                </p>
              </div>

              {/* Age FIRST */}
              <div className="rounded-2xl bg-slate-900/90 border border-orange-400/35 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-extrabold text-orange-300">
                    ١. تەمەنت چەند ساڵە؟ (ناچارییە لە سەرەتادا)
                  </label>
                  <span className="font-mono-num text-xl font-extrabold text-white">{age} ساڵ</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={13}
                    max={95}
                    value={age}
                    onChange={(e) => setAge(Math.max(13, Math.min(95, Number(e.target.value) || 13)))}
                    className="w-28 rounded-xl bg-slate-950 border border-orange-400/50 px-3.5 py-2.5 text-base font-extrabold font-mono-num text-white"
                  />
                  {[16, 22, 28, 35, 45, 55].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAge(preset)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold font-mono-num border ${
                        age === preset
                          ? 'bg-orange-400 text-slate-950 border-orange-300'
                          : 'bg-slate-950 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] text-amber-200/90 leading-relaxed">
                  {calibration.bracketLabelKu}: {calibration.safetyNoteKu}
                </div>
              </div>

              {/* Fitness Level */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 block">
                  ٢. ئاستی ئێستای لەشجوانیت:
                </label>
                <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      { id: 'beginner', label: 'سەرەتایی', sub: 'دەستپێکردنی ڕاهێنان لە سفرەوە' },
                      { id: 'intermediate', label: 'مامناوەند', sub: 'ڕاهێنانی هەفتانە دەکەم' },
                      { id: 'advanced', label: 'پێشکەوتوو', sub: 'ئامادەم بۆ فشاری توند' },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setFitnessLevel(lvl.id)}
                      className={`text-right rounded-xl p-3 border transition-colors ${
                        fitnessLevel === lvl.id
                          ? 'bg-cyan-400/15 border-cyan-400 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="font-extrabold">{lvl.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{lvl.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Primary Goal */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 block">
                  ٣. ئامانجی سەرەکیت لە دۆخی گۆگینزدا:
                </label>
                <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      { id: 'endurance', label: 'بەرگەگرتن (Endurance)', sub: 'ڕاکردن، هەناسە و خۆڕاگریی درێژ' },
                      { id: 'fat_loss', label: 'توانەوەی چەوری (Fat Loss)', sub: 'کیتۆ + سووتاندنی خێرای چەوری' },
                      { id: 'mental_strength', label: 'هێزی دەروون و جەستە', sub: 'دیسیپلینی توند و ماسولکە' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGoal(g.id)}
                      className={`text-right rounded-xl p-3 border transition-colors ${
                        goal === g.id
                          ? 'bg-lime-400/15 border-lime-400 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="font-extrabold">{g.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{g.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">
                  ئامانجی شناوی گونجاو بۆت: <strong className="text-lime-400 font-mono-num">{calibration.dailyPushupLadderTarget}</strong> · پشوو: <strong className="text-cyan-300 font-mono-num">{calibration.recommendedRestSec}چ</strong>
                </span>
                <span className="text-amber-300 font-mono-num">ئاستی لێدانی دڵی سەلامەت ≤ {calibration.maxHeartRateHint} BPM</span>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-3 rounded-xl bg-slate-900 border border-white/15 text-slate-300 text-xs font-bold"
                >
                  گەڕانەوە
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <span>هەنگاوی داهاتوو: وێنەی تەواوی جەستە (ناچاری)</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.35 }}
              className="space-y-5"
            >
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                  <Camera className="w-6 h-6 text-cyan-400" aria-hidden="true" />
                  وێنەی تەواوی جەستەی ڕۆژی یەکەم (ناچاری)
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  پێش کردنەوەی بەرنامەکە، وێنەی تەواوی جەستەت (لە سەرەوە تا قاچ لەبەرامبەر ڕووناکیدا) بگرە یان ئەپڵۆد بکە بۆ ئەوەی دوای ٣٠ و ٩٠ ڕۆژ بەراوردی پێش و پاش ببینیت.
                </p>
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-3 flex items-center gap-2.5 text-xs text-emerald-200">
                <Lock className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>
                  پاراستنی ١٠٠٪ تایبەت: ئەم وێنەیە تەنها لە هەژماری تایبەتی خۆتدا هەڵدەگیرێت و هەرگیز بڵاوناکرێتەوە.
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 items-start">
                <div className="space-y-3">
                  <div className="rounded-2xl bg-slate-950 border border-white/15 p-3 relative overflow-hidden min-h-[260px] flex items-center justify-center">
                    {cameraOn ? (
                      <>
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-64 object-cover rounded-xl"
                        />
                        {/* Full-body alignment silhouette guide */}
                        <div className="pointer-events-none absolute inset-4 border-2 border-dashed border-cyan-400/60 rounded-2xl flex flex-col items-center justify-between py-2">
                          <span className="bg-black/75 px-2 py-0.5 rounded text-[10px] text-cyan-200 font-bold">
                            سەر لێرە بێت · هەموو جەستە دەربکەوێت
                          </span>
                          <span className="bg-black/75 px-2 py-0.5 rounded text-[10px] text-cyan-200 font-bold">
                            قاچەکان لەم سنوورەدا بن
                          </span>
                        </div>
                      </>
                    ) : baselineImageData ? (
                      <img
                        src={baselineImageData}
                        alt="وێنەی ڕۆژی یەکەم"
                        className="w-full h-64 object-contain rounded-xl bg-black"
                      />
                    ) : (
                      <div className="text-center space-y-2 px-4">
                        <ShieldCheck className="w-10 h-10 text-slate-500 mx-auto" />
                        <div className="text-xs font-bold text-slate-300">
                          وێنەی تەواوی جەستە بگرە یان لە گەلەری هەڵیبژێرە
                        </div>
                        <div className="text-[11px] text-slate-500">
                          ڕێنمایی: ٢ مەتر دووربکەوە و ڕووناکیی بەرامبەرت هەبێت
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!cameraOn ? (
                      <button
                        type="button"
                        onClick={startCamera}
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Camera className="w-4 h-4" /> کردنەوەی کامێرا
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCaptureFromVideo}
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> گرتنی وێنە ئێستا
                      </button>
                    )}

                    <label className="flex-1 cursor-pointer px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 hover:border-amber-400/50 text-xs font-bold text-amber-200 flex items-center justify-center gap-1.5">
                      <ImagePlus className="w-4 h-4" />
                      <span>ئەپڵۆد لە گەلەری</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/*"
                        onChange={handleUploadFile}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {camError && <div className="text-xs text-rose-300 font-semibold">{camError}</div>}
                </div>

                <div className="space-y-3 text-xs">
                  <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 space-y-3">
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">
                        کێشی ئێستات (کیلۆگرام — ئارەزوومەندانە):
                      </label>
                      <input
                        type="number"
                        min={25}
                        max={350}
                        value={weightKg}
                        onChange={(e) => setWeightKg(Number(e.target.value) || 75)}
                        className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono-num font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">
                        بەڵێننامە یان تێبینیی ڕۆژی یەکەمت:
                      </label>
                      <textarea
                        rows={3}
                        value={noteKu}
                        onChange={(e) => setNoteKu(e.target.value)}
                        placeholder="بۆ نموونە: ئەمڕۆ لە سفرەوە دەستپێدەکەم و هیچ بیانوویەک قبوڵ ناکەم..."
                        className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-3.5 space-y-1 text-[11px] text-slate-300">
                    <div className="font-bold text-orange-300">ڕێنمایی خێرا بۆ وێنەی تەواو:</div>
                    <div>• جلی وەرزشیی گونجاو بپۆشە و هەموو جەستەت دیار بێت.</div>
                    <div>• لە ڕۆژی ٣٠ و ٦٠ـدا هەمان گۆشە بەکاربهێنە بۆ بەراوردی ورد.</div>
                  </div>
                </div>
              </div>

              {submitError && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-xs text-rose-200 font-semibold">
                  {submitError}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setStep(2);
                  }}
                  className="px-4 py-3 rounded-xl bg-slate-900 border border-white/15 text-slate-300 text-xs font-bold"
                >
                  گەڕانەوە
                </button>
                <button
                  type="button"
                  disabled={!baselineImageData || saving}
                  onClick={handleFinish}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-lime-400 via-cyan-300 to-orange-400 text-slate-950 font-extrabold text-sm disabled:opacity-45 flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {saving ? 'خەریکی کردنەوەی دۆخی گۆگینزە...' : 'وێنەکە پاشەکەوت بکە و بەرنامەکە بکەرەوە'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
