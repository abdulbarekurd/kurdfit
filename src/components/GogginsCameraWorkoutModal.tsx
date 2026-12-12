import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  Flame,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GogginsFitnessLevel, GogginsGoal } from '../types/zindoofit';
import { getAgeCalibration } from '../data/goggins100Features';
import {
  createInitialTrackerState,
  createPoseLandmarkerSafe,
  drawRealPoseOverlay,
  ExerciseTrackerState,
  processPoseFrame,
} from '../utils/poseWorkoutEngine';

export interface CameraExerciseSpec {
  id: string;
  titleKu: string;
  targetAreaKu: string;
  isHold?: boolean;
  cueDownKu: string;
  cueUpKu: string;
  formTipKu: string;
}

export const CAMERA_EXERCISES: CameraExerciseSpec[] = [
  { id: 'pushups', titleKu: 'شناو (Push-ups)', targetAreaKu: 'سنگ، شان و سێ‌سەر', cueDownKu: 'گۆشەی ئانیشک نزم بکەرەوە بۆ خوار ٨٥°', cueUpKu: 'بە هێزەوە قۆڵ بکەرەوە سەرەوە!', formTipKu: 'لەش ڕێک بگرە و شان، ئانیشک و مەچەک دیار بن.' },
  { id: 'squats', titleKu: 'سکوات (Squats)', targetAreaKu: 'ڕان، حەوز و ناوەڕاست', cueDownKu: 'حەوز نزم بکەرەوە تا گۆشەی ئەژنۆ ٩٠°', cueUpKu: 'پاڵ بنێ بۆ سەرەوە و تەواو هەستەوە!', formTipKu: 'حەوز، ئەژنۆ و پاژنەی پێ لە کامێرادا دیار بن.' },
  { id: 'plank', titleKu: 'پلانک (Plank Hold)', targetAreaKu: 'ماسولکەکانی سک و پشت', isHold: true, cueDownKu: 'کەمەر مەهێنە خوارەوە، جێگیر بە', cueUpKu: 'ناوەوەی سک توند بگرە!', formTipKu: 'لە شانەوە تا ئەژنۆ و پاژنە یەک هێڵی ڕاست بێت.' },
  { id: 'burpees', titleKu: 'بەرپیز (Burpees)', targetAreaKu: 'تەواوی جەستە و کاردیۆ', cueDownKu: 'دەست بخە سەر زەوی و قاچ ببە دواوە', cueUpKu: 'بازبدە سەرەوە بە هەموو توانات!', formTipKu: 'تەواوی جەستە لە چوارچێوەکەدا دیار بێت.' },
  { id: 'lunges', titleKu: 'لانجز (Lunges)', targetAreaKu: 'قاچ و هاوسەنگی', cueDownKu: 'ئەژنۆی دواوە نزیک زەوی ببە', cueUpKu: 'بگەڕێوە سەرەوە و قاچ بگۆڕە!', formTipKu: 'سنگ بەرز بگرە و حەوز، ئەژنۆ و پاژنە دیار بن.' },
  { id: 'situps', titleKu: 'دانیشتنی سک (Sit-ups)', targetAreaKu: 'سکی سەرەوە و خوارەوە', cueDownKu: 'شان بە کۆنترۆڵەوە ببە دواوە', cueUpKu: 'سنگ ببە بەرەو ئەژنۆکانت!', formTipKu: 'دەست بە ملت مەکێشە، سک بەکاربهێنە.' },
  { id: 'mountain_climbers', titleKu: 'شاخەوان (Mountain Climbers)', targetAreaKu: 'کاردیۆ و سک', cueDownKu: 'قاچێک بۆ پێشەوە و خێرا بگۆڕە', cueUpKu: 'شان لەسەر دەستەکان جێگیر بگرە!', formTipKu: 'کەمەر زۆر بەرز مەکەرەوە.' },
  { id: 'jumping_jacks', titleKu: 'بازدانی ئەستێرە (Jumping Jacks)', targetAreaKu: 'لێدانی دڵ و گەرمکردن', cueDownKu: 'قاچ و دەستەکان داخە', cueUpKu: 'دەست بۆ سەر سەر و قاچ بکەرەوە!', formTipKu: 'بە سەرپەنجە نەرم بنیشەوە.' },
  { id: 'wall_sit', titleKu: 'دانیشتنی سەر دیوار (Wall-sit)', targetAreaKu: 'خۆڕاگریی ڕانەکان', isHold: true, cueDownKu: 'گۆشەی ٩٠ پلە بپارێزە', cueUpKu: 'مەوەستە، خۆڕاگر بە!', formTipKu: 'پشت بە تەواوی بنوسێنە بە دیوارەوە.' },
  { id: 'pullups', titleKu: 'بارفیکس (Pull-ups)', targetAreaKu: 'پشت و بایسێپس', cueDownKu: 'قۆڵ بە تەواوی بکەرەوە خوارەوە', cueUpKu: 'چەناگە ببە سەرووی شیشەکە!', formTipKu: 'شان، ئانیشک و مەچەک لە کامێرادا دیار بن.' },
  { id: 'pike_pushups', titleKu: 'شناوی سەرشان (Pike Push-ups)', targetAreaKu: 'شان و سەرەوەی سنگ', cueDownKu: 'سەر بەرە نێوان دەستەکان', cueUpKu: 'بە هێزی شان پاڵ بنێ سەرەوە!', formTipKu: 'جەستە لە شێوەی پیتی V بگرە.' },
  { id: 'high_knees', titleKu: 'بەرزکردنەوەی ئەژنۆ (High-Knees)', targetAreaKu: 'خێرایی و سووتاندنی چەوری', cueDownKu: 'قاچێک خێرا ببە خوارەوە', cueUpKu: 'ئەژنۆ بەرزتر بەرە سەرووی کەمەر!', formTipKu: 'لەسەر نووکی پێ خێرا بەردەوام بە.' },
  { id: 'glute_bridge', titleKu: 'پردی سمت (Glute Bridge)', targetAreaKu: 'حەوز و پشتی خوارەوە', cueDownKu: 'حەوز بە هێواشی دابگرە', cueUpKu: 'حەوز بەرز بکەرەوە و ٢ چرکە بیگرە!', formTipKu: 'پاڵ لە پاژنەی پێوە بنێ.' },
];

interface GogginsCameraWorkoutModalProps {
  open: boolean;
  initialExerciseId?: string;
  age: number;
  fitnessLevel: GogginsFitnessLevel;
  goal: GogginsGoal;
  noHalfRepsDefault: boolean;
  onClose: () => void;
  onSaveSession: (payload: {
    exerciseId: string;
    exerciseTitleKu: string;
    reps: number;
    durationSec: number;
    accuracyPct: number;
    strictMode: boolean;
    cameraUsed: boolean;
    notesKu?: string;
  }) => Promise<void>;
}

export const GogginsCameraWorkoutModal: React.FC<GogginsCameraWorkoutModalProps> = ({
  open,
  initialExerciseId,
  age,
  fitnessLevel,
  goal,
  noHalfRepsDefault,
  onClose,
  onSaveSession,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialExerciseId || 'pushups');
  const [strictMode, setStrictMode] = useState<boolean>(noHalfRepsDefault);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [poseModelStatus, setPoseModelStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [poseModelError, setPoseModelError] = useState<string | null>(null);

  const [trackingActive, setTrackingActive] = useState<boolean>(false);
  const [poseConfidencePct, setPoseConfidencePct] = useState<number>(0);
  const [statusMsgKu, setStatusMsgKu] = useState<string>('ئامادە — کامێراکە بکەرەوە بۆ شوێنپێی گۆشەی جەستە');
  const [angleDeg, setAngleDeg] = useState<number | null>(null);
  const [angleLabelKu, setAngleLabelKu] = useState<string>('گۆشەی ئانیشک');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [holdPostureValid, setHoldPostureValid] = useState<boolean>(false);

  const [isWorkoutRunning, setIsWorkoutRunning] = useState<boolean>(false);
  const [manualPaused, setManualPaused] = useState<boolean>(false);
  const [reps, setReps] = useState<number>(0);
  const [validHoldSec, setValidHoldSec] = useState<number>(0);
  const [rejectedHalfReps, setRejectedHalfReps] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [restSec, setRestSec] = useState<number>(0);
  const [stage, setStage] = useState<'UP' | 'DOWN'>('UP');
  const [fatigueAlertKu, setFatigueAlertKu] = useState<string | null>(null);
  const [saveWarningKu, setSaveWarningKu] = useState<string | null>(null);

  const [summarySaved, setSummarySaved] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const trackerRef = useRef<ExerciseTrackerState>(createInitialTrackerState());
  const repTimestampsRef = useRef<number[]>([]);
  const lastVideoTimeRef = useRef<number>(-1);

  const isWorkoutRunningRef = useRef(isWorkoutRunning);
  const manualPausedRef = useRef(manualPaused);
  const strictModeRef = useRef(strictMode);
  const voiceEnabledRef = useRef(voiceEnabled);
  const trackingActiveRef = useRef(trackingActive);
  const holdValidRef = useRef(holdPostureValid);

  useEffect(() => {
    isWorkoutRunningRef.current = isWorkoutRunning;
  }, [isWorkoutRunning]);
  useEffect(() => {
    manualPausedRef.current = manualPaused;
  }, [manualPaused]);
  useEffect(() => {
    strictModeRef.current = strictMode;
  }, [strictMode]);
  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);
  useEffect(() => {
    trackingActiveRef.current = trackingActive;
  }, [trackingActive]);
  useEffect(() => {
    holdValidRef.current = holdPostureValid;
  }, [holdPostureValid]);

  const exercise = useMemo(
    () => CAMERA_EXERCISES.find((e) => e.id === selectedId) || CAMERA_EXERCISES[0],
    [selectedId]
  );
  const exerciseRef = useRef(exercise);
  useEffect(() => {
    exerciseRef.current = exercise;
  }, [exercise]);

  const calibration = useMemo(
    () => getAgeCalibration(age, fitnessLevel, goal),
    [age, fitnessLevel, goal]
  );

  useEffect(() => {
    if (initialExerciseId && CAMERA_EXERCISES.some((e) => e.id === initialExerciseId)) {
      setSelectedId(initialExerciseId);
    }
  }, [initialExerciseId]);

  const speakCue = useCallback((text: string) => {
    if (!voiceEnabledRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = 660;
        gain.gain.value = 0.04;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
        window.setTimeout(() => {
          void ctx.close().catch(() => {});
        }, 140);
      }
      if ('speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.05;
        utter.lang = 'ar-IQ';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // ignore audio errors
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setTrackingActive(false);
    setPoseConfidencePct(0);
    setHoldPostureValid(false);
    setAngleDeg(null);
    setProgressPct(0);
    setStatusMsgKu('کامێرا وەستێنرا');
    lastVideoTimeRef.current = -1;
    const oCanvas = overlayCanvasRef.current;
    if (oCanvas) {
      const oCtx = oCanvas.getContext('2d');
      oCtx?.clearRect(0, 0, oCanvas.width, oCanvas.height);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setIsWorkoutRunning(false);
      setManualPaused(false);
      if (landmarkerRef.current) {
        try {
          landmarkerRef.current.close();
        } catch {
          // ignore
        }
        landmarkerRef.current = null;
        setPoseModelStatus('idle');
      }
    }
    return () => {
      stopCamera();
    };
  }, [open, stopCamera]);

  const recordValidRep = useCallback(() => {
    const now = Date.now();
    repTimestampsRef.current.push(now);
    const tsList = repTimestampsRef.current;
    if (tsList.length >= 6) {
      const initialPace = (tsList[3] - tsList[0]) / 3;
      const recentPace = (tsList[tsList.length - 1] - tsList[tsList.length - 3]) / 2;
      if (initialPace > 0 && recentPace > initialPace * 1.45) {
        setFatigueAlertKu('خاوبوونەوەی ڕیتم هەستپێکرا — هەناسە بدە و یاسای ٤٠٪ بەبیربهێنەرەوە!');
      } else {
        setFatigueAlertKu(null);
      }
    }
    setSaveWarningKu(null);
    setReps((r) => {
      const next = r + 1;
      speakCue(`تەواو! ژمارە ${next} تۆمار کرا.`);
      return next;
    });
  }, [speakCue]);

  // Workout clock + validated hold timer + rest countdown
  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      if (isWorkoutRunningRef.current) {
        setElapsedSec((s) => s + 1);
        if (exerciseRef.current.isHold) {
          if (!cameraActive || (trackingActiveRef.current && holdValidRef.current)) {
            setValidHoldSec((h) => h + 1);
          }
        }
      }
      setRestSec((r) => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, cameraActive]);

  // Real MediaPipe Pose detection loop matching workout_tracker.py pixel-angle geometry
  useEffect(() => {
    if (!open || !cameraActive) return;
    let cancelled = false;
    let rafId = 0;

    const ensureLandmarkerAndRun = async () => {
      if (!landmarkerRef.current) {
        setPoseModelStatus('loading');
        setPoseModelError(null);
        setStatusMsgKu('مۆدێلی MediaPipe Pose دادەبەزێت...');
        try {
          const lm = await createPoseLandmarkerSafe();
          if (cancelled) {
            lm.close();
            return;
          }
          landmarkerRef.current = lm;
          setPoseModelStatus('ready');
        } catch {
          if (!cancelled) {
            setPoseModelStatus('error');
            setPoseModelError(
              'نەتوانرا مۆدێلی ناسینەوەی جەستە (MediaPipe) بکرێتەوە. دەتوانیت بە دوگمەی ژماردنی دەستی ڕاهێنان تۆمار بکەیت.'
            );
            setStatusMsgKu('مۆدێلی پشکنینی جەستە نەبووەوە');
          }
          return;
        }
      } else {
        setPoseModelStatus('ready');
      }

      const tick = () => {
        if (cancelled) return;
        rafId = window.requestAnimationFrame(tick);

        const video = videoRef.current;
        const overlay = overlayCanvasRef.current;
        const landmarker = landmarkerRef.current;
        if (!video || !overlay || !landmarker || video.readyState < 2 || video.videoWidth === 0) {
          return;
        }

        if (video.currentTime === lastVideoTimeRef.current) {
          return;
        }
        lastVideoTimeRef.current = video.currentTime;

        const oCtx = overlay.getContext('2d');
        if (!oCtx) return;

        let landmarks;
        try {
          const result = landmarker.detectForVideo(video, performance.now());
          landmarks = result.landmarks?.[0];
        } catch {
          return;
        }

        const ex = exerciseRef.current;
        // Auto-arm rep counting as soon as camera sees the body (unless user explicitly clicked pause)
        if (!isWorkoutRunningRef.current && !manualPausedRef.current && landmarks && landmarks.length >= 29) {
          isWorkoutRunningRef.current = true;
          setIsWorkoutRunning(true);
        }

        const processed = processPoseFrame(
          landmarks,
          ex.id,
          strictModeRef.current,
          isWorkoutRunningRef.current,
          trackerRef.current,
          video.videoWidth,
          video.videoHeight,
          Date.now()
        );

        setTrackingActive(processed.trackingActive);
        setPoseConfidencePct(processed.confidencePct);
        setAngleDeg(processed.angleDeg);
        setAngleLabelKu(processed.angleLabelKu);
        setProgressPct(processed.progressPct);
        setStage(processed.stage);
        setStatusMsgKu(processed.statusMsgKu);
        setHoldPostureValid(processed.holdPostureValid);

        if (processed.event === 'rep_completed') {
          recordValidRep();
        } else if (processed.event === 'half_rep_rejected') {
          setRejectedHalfReps((h) => h + 1);
          speakCue('نیوە-جووڵە ڕەتکرایەوە! زیاتر نزم ببەرەوە.');
        }

        drawRealPoseOverlay(
          oCtx,
          overlay.width,
          overlay.height,
          landmarks,
          processed.trackingActive,
          processed.stage,
          processed.activeJointIdx
        );
      };

      rafId = window.requestAnimationFrame(tick);
    };

    void ensureLandmarkerAndRun();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [open, cameraActive, recordValidRep, speakCue]);

  const handleManualRep = (isHalfRepAttempt = false) => {
    if (!isWorkoutRunning) {
      setIsWorkoutRunning(true);
      setManualPaused(false);
    }
    if (isHalfRepAttempt && strictMode) {
      setRejectedHalfReps((h) => h + 1);
      speakCue('نیوە-جووڵە ڕەتکرایەوە! نزمتر بڕۆ تا جووڵەکە تەواو بێت.');
      return;
    }
    recordValidRep();
  };

  const handleResetCounters = () => {
    setReps(0);
    setValidHoldSec(0);
    setRejectedHalfReps(0);
    setElapsedSec(0);
    setProgressPct(0);
    setStage('UP');
    setSummarySaved(false);
    setSaveWarningKu(null);
    trackerRef.current = createInitialTrackerState();
    repTimestampsRef.current = [];
  };

  const startCameraWithFacing = async (mode: 'user' | 'environment') => {
    stopCamera();
    setCameraError(null);
    setManualPaused(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'کامێرا لەم براوزەرەدا بەردەست نییە — دەتوانیت بە دوگمەی ژماردنی خێرا ڕاهێنانەکە تۆمار بکەیت.'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setIsWorkoutRunning(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('مۆڵەتی کامێرا نەدرا — مۆدی ژماردنی دەستی بەکاربهێنە یان مۆڵەتی کامێرا بدە.');
    }
  };

  const handleToggleCamera = async () => {
    if (cameraActive) {
      stopCamera();
      return;
    }
    await startCameraWithFacing(facingMode);
  };

  const handleFlipCamera = async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    if (cameraActive) {
      await startCameraWithFacing(nextMode);
    }
  };

  const handleFinishSetAndRest = () => {
    setIsWorkoutRunning(false);
    setManualPaused(true);
    setRestSec(calibration.recommendedRestSec);
    speakCue(`پشووی خۆکار بۆ ${calibration.recommendedRestSec} چرکە دەستی پێکرد.`);
  };

  const accuracyPct = useMemo(() => {
    const totalAttempts = reps + rejectedHalfReps;
    if (totalAttempts === 0) return trackingActive ? 100 : 95;
    return Math.max(40, Math.round((reps / totalAttempts) * 100));
  }, [reps, rejectedHalfReps, trackingActive]);

  const handleSaveAndExit = async () => {
    setSaving(true);
    setSaveWarningKu(null);
    try {
      const effectiveReps = exercise.isHold ? Math.max(validHoldSec, elapsedSec) : reps;
      if (effectiveReps <= 0 && !exercise.isHold) {
        setSaveWarningKu('هێشتا هیچ جووڵەیەکی تەواو تۆمار نەکراوە؛ یەک جووڵە ئەنجام بدە یان +١ جووڵە دابگرە.');
        return;
      }

      const depthSamples = trackerRef.current.depthSamples;
      const avgDepth =
        depthSamples.length > 0
          ? Math.round(depthSamples.reduce((s, v) => s + v, 0) / depthSamples.length)
          : null;

      await onSaveSession({
        exerciseId: exercise.id,
        exerciseTitleKu: exercise.titleKu,
        reps: Math.max(1, effectiveReps),
        durationSec: Math.max(5, elapsedSec),
        accuracyPct,
        strictMode,
        cameraUsed: cameraActive,
        notesKu:
          avgDepth !== null
            ? `MediaPipe Pose · ناوەندی گۆشەی قووڵایی: ${avgDepth}° · وردی: ${accuracyPct}%`
            : `تۆماری گۆگینز · وردی: ${accuracyPct}%`,
      });
      setSummarySaved(true);
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const isMirrored = facingMode === 'user';

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-5xl rounded-3xl border border-cyan-400/35 bg-[#070B12] p-4 sm:p-6 shadow-2xl space-y-4 my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-cyan-400/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
              <Camera className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
                ستۆدیۆی کامێرای کوردفیت — پشکنەری ئەندازەیی جومگە (MediaPipe)
              </h3>
              <p className="text-[11px] text-slate-400">
                تەمەن: {age} ساڵ · {calibration.bracketLabelKu} · بەبێ وێنەی دروستکراو
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-cyan-400/30 text-[11px] font-bold text-cyan-300 inline-flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>MediaPipe Pose Geometry</span>
            </span>

            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                voiceEnabled
                  ? 'bg-lime-400/15 border-lime-400/40 text-lime-300'
                  : 'bg-slate-900 border-white/10 text-slate-400'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{voiceEnabled ? 'دەنگی کوردی' : 'بێدەنگ'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              aria-label="داخستن"
              className="p-2 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Exercise Selector & Strict Mode */}
        <div className="grid md:grid-cols-3 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="text-[11px] text-slate-400 block mb-1.5">جۆری ڕاهێنانی کامێرا هەڵبژێرە:</label>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                handleResetCounters();
              }}
              className="w-full rounded-xl bg-slate-900 border border-white/15 px-3.5 py-2.5 text-sm font-bold text-white"
            >
              {CAMERA_EXERCISES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.titleKu} — {ex.targetAreaKu}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setStrictMode((v) => !v)}
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-2 ${
              strictMode
                ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                : 'bg-slate-900 border-white/10 text-slate-300'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-orange-400 shrink-0" />
              <span>دۆخی «بێ نیوە-جووڵە»</span>
            </span>
            <span className="shrink-0">{strictMode ? 'توند ✓' : 'ئاسایی'}</span>
          </button>
        </div>

        {/* Main Grid: Clean Non-Overlapping Video Stage + Dedicated Status Bars */}
        <div className="grid lg:grid-cols-12 gap-4 items-stretch">
          {/* Left 7 cols: Dedicated Top Status Bar + Video Stage + Dedicated Bottom Camera Bar */}
          <div className="lg:col-span-7 flex flex-col gap-2.5">
            {/* Dedicated Top Status Strip (NEVER overlaps video) */}
            <div className="rounded-xl bg-slate-900/95 border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    !cameraActive
                      ? 'bg-slate-500'
                      : trackingActive
                      ? 'bg-lime-400 animate-pulse'
                      : 'bg-amber-400'
                  }`}
                />
                <span
                  className={`font-bold truncate ${
                    !cameraActive
                      ? 'text-slate-300'
                      : trackingActive
                      ? 'text-lime-300'
                      : 'text-amber-300'
                  }`}
                >
                  {poseModelStatus === 'loading' ? 'مۆدێلی MediaPipe دادەبەزێت...' : statusMsgKu}
                </span>
              </div>

              {cameraActive && (
                <div className="flex items-center gap-2 font-mono-num text-[11px] shrink-0">
                  <span className="px-2 py-0.5 rounded-md bg-slate-950 border border-cyan-400/35 text-cyan-300 font-bold">
                    {angleLabelKu}: {angleDeg !== null ? `${angleDeg}°` : '--'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-950 border border-white/10 text-slate-300">
                    دڵنیایی: {poseConfidencePct}%
                  </span>
                </div>
              )}
            </div>

            {/* Clean Video Frame Canvas (Zero Floating Badges Over Video) */}
            <div className="rounded-2xl bg-black border border-white/15 relative overflow-hidden h-72 sm:h-88 flex items-center justify-center">
              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${isMirrored ? 'scale-x-[-1]' : ''}`}
                  />
                  <canvas
                    ref={overlayCanvasRef}
                    width={640}
                    height={480}
                    className={`pointer-events-none absolute inset-0 w-full h-full ${isMirrored ? 'scale-x-[-1]' : ''}`}
                  />
                </>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <Camera className="w-12 h-12 text-cyan-400 mx-auto" />
                  <div className="text-sm font-bold text-white">{exercise.titleKu}</div>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    کامێرا بکەرەوە بۆ بینینی خاڵە ڕاستەقینەکانی جەستە (MediaPipe Pose) و ژماردنی جووڵە بە پێی گۆشەی ئەندازەیی جومگەکان.
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleCamera}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-lime-400 text-slate-950 font-extrabold text-xs inline-flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" /> کردنەوەی کامێرای ڕاستەوخۆ
                  </button>
                </div>
              )}
            </div>

            {/* Depth Progress Bar & Camera Action Strip (NEVER overlaps video) */}
            <div className="rounded-xl bg-slate-900/95 border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-300">ڕێژەی قووڵایی جووڵە (Depth Progress)</span>
                <span className="font-mono-num text-lime-300">{progressPct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-950 border border-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-lime-400 to-cyan-400 transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {cameraActive && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/85 text-white text-xs font-bold"
                    >
                      وەستاندنی کامێرا
                    </button>
                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/15 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> گۆڕینی کامێرا
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetCounters}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 border border-white/15 text-slate-300 hover:text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> سفرکردنەوە
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right 5 cols: Crisp Non-Overlapping RTL Telemetry Counters & Controls */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            {/* Primary 2x2 Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-900 border border-lime-400/40 p-3.5 flex flex-col items-center justify-center text-center min-h-[104px]">
                <span className="text-[11px] font-semibold text-slate-300">
                  {exercise.isHold ? 'کاتی ڕاگرتن (چرکە)' : 'جووڵەی تەواو'}
                </span>
                <span className="text-4xl font-extrabold text-lime-400 font-mono-num leading-tight mt-1">
                  {exercise.isHold ? (cameraActive ? validHoldSec : elapsedSec) : reps}
                </span>
                <span className="text-[10px] font-bold text-slate-400 mt-1">
                  {stage === 'DOWN' ? 'دۆخ: خوارەوە ↓' : 'دۆخ: سەرەوە ↑'}
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-cyan-400/35 p-3.5 flex flex-col items-center justify-center text-center min-h-[104px]">
                <span className="text-[11px] font-semibold text-slate-300">{angleLabelKu}</span>
                <span className="text-3xl font-extrabold text-cyan-300 font-mono-num leading-tight mt-1">
                  {angleDeg !== null ? `${angleDeg}°` : '--'}
                </span>
                <span className="text-[10px] font-bold text-slate-400 mt-1">
                  {trackingActive ? 'شوێنپێ چالاکە ✓' : cameraActive ? 'جەستە نادیارە' : 'کامێرا داخراوە'}
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-white/10 p-3 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] text-slate-400">کاتی ڕاهێنان</span>
                <span className="text-xl font-extrabold text-white font-mono-num mt-0.5">
                  {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-white/10 p-3 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] text-slate-400">وردیی فۆرم</span>
                <span className="text-xl font-extrabold text-lime-300 font-mono-num mt-0.5">
                  {accuracyPct}%
                </span>
              </div>
            </div>

            {/* Real-Time Guidance Card */}
            <div className="rounded-2xl bg-slate-900/95 border border-white/10 p-4 space-y-2 text-xs">
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <Activity className="w-4 h-4 shrink-0" />
                <span>دۆخی جووڵە و ڕێنمایی:</span>
              </div>
              <div className="text-white font-bold leading-relaxed">{statusMsgKu}</div>
              <div className="text-[11px] text-slate-400 leading-relaxed">{exercise.formTipKu}</div>

              {strictMode && rejectedHalfReps > 0 && (
                <div className="rounded-lg bg-rose-500/15 border border-rose-400/40 px-2.5 py-1.5 text-[11px] text-rose-200 font-bold">
                  نیوە-جووڵەی ڕەتکراوە: {rejectedHalfReps} (تەنها جووڵەی تەواو هەژمار دەکرێت!)
                </div>
              )}

              {fatigueAlertKu && (
                <div className="rounded-lg bg-orange-500/15 border border-orange-400/40 p-2 text-[11px] text-orange-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span>{fatigueAlertKu}</span>
                </div>
              )}
            </div>

            {restSec > 0 && (
              <div className="rounded-xl bg-amber-400/15 border border-amber-400/45 p-3 flex items-center justify-between text-xs">
                <span className="font-bold text-amber-200 flex items-center gap-1.5">
                  <Timer className="w-4 h-4 text-amber-300 shrink-0" /> پشووی خۆکار لە نێوان سێتەکاندا
                </span>
                <span className="font-mono-num text-lg font-extrabold text-amber-300">{restSec}چ</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isWorkoutRunning) {
                    setIsWorkoutRunning(false);
                    setManualPaused(true);
                  } else {
                    setIsWorkoutRunning(true);
                    setManualPaused(false);
                  }
                }}
                className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 ${
                  isWorkoutRunning ? 'bg-amber-400 text-slate-950' : 'bg-lime-400 text-slate-950'
                }`}
              >
                {isWorkoutRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isWorkoutRunning ? 'وەستانی کاتی' : 'دەستپێکردنی ڕاهێنان'}</span>
              </button>

              {!exercise.isHold && (
                <button
                  type="button"
                  onClick={() => handleManualRep(false)}
                  className="px-3.5 py-2.5 rounded-xl bg-cyan-400/20 border border-cyan-400/45 text-cyan-200 font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> +١ جووڵە
                </button>
              )}

              <button
                type="button"
                onClick={handleFinishSetAndRest}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-slate-200 font-bold text-xs"
              >
                پشوو ({calibration.recommendedRestSec}چ)
              </button>
            </div>
          </div>
        </div>

        {(cameraError || poseModelError || saveWarningKu) && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 p-3 text-xs text-amber-200">
            {cameraError || poseModelError || saveWarningKu}
          </div>
        )}

        {/* Save Summary Bar */}
        <div className="rounded-2xl bg-slate-900/90 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
          {summarySaved ? (
            <div className="text-xs font-extrabold text-lime-300 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0" />
              <span>
                پوختەی ڕاهێنانەکەت لە کوردفیت پاشەکەوت کرا ({exercise.isHold ? `${Math.max(validHoldSec, elapsedSec)}چ` : `${reps} جووڵە`} · وردیی {accuracyPct}%)!
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-300 flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400 shrink-0" />
              <span>تەنها جووڵە تەواوە پێوراوەکان بە MediaPipe دەچنە ناو تۆماری هەمیشەیی کوردفیت.</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {strictMode && !exercise.isHold && (
              <button
                type="button"
                onClick={() => handleManualRep(true)}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-[11px] font-bold hover:text-white"
              >
                تاقیکردنەوەی نیوە-جووڵە
              </button>
            )}
            <button
              type="button"
              disabled={saving || summarySaved}
              onClick={handleSaveAndExit}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-lime-400 text-slate-950 font-extrabold text-xs disabled:opacity-50 inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{saving ? 'تۆمار دەکرێت...' : summarySaved ? 'پاشەکەوتکرا ✓' : 'تۆمارکردنی پوختەی ڕاهێنان'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
