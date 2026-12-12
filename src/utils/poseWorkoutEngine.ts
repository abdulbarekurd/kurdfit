import { FilesetResolver, NormalizedLandmark, PoseLandmarker } from '@mediapipe/tasks-vision';

export const POSE_IDX = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export const POSE_SKELETON_LINKS: ReadonlyArray<readonly [number, number]> = [
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_ELBOW],
  [POSE_IDX.LEFT_ELBOW, POSE_IDX.LEFT_WRIST],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_ELBOW],
  [POSE_IDX.RIGHT_ELBOW, POSE_IDX.RIGHT_WRIST],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE],
  [POSE_IDX.LEFT_KNEE, POSE_IDX.LEFT_ANKLE],
  [POSE_IDX.RIGHT_HIP, POSE_IDX.RIGHT_KNEE],
  [POSE_IDX.RIGHT_KNEE, POSE_IDX.RIGHT_ANKLE],
];

export const POSE_KEYPOINT_INDICES: readonly number[] = [
  POSE_IDX.NOSE,
  POSE_IDX.LEFT_SHOULDER,
  POSE_IDX.RIGHT_SHOULDER,
  POSE_IDX.LEFT_ELBOW,
  POSE_IDX.RIGHT_ELBOW,
  POSE_IDX.LEFT_WRIST,
  POSE_IDX.RIGHT_WRIST,
  POSE_IDX.LEFT_HIP,
  POSE_IDX.RIGHT_HIP,
  POSE_IDX.LEFT_KNEE,
  POSE_IDX.RIGHT_KNEE,
  POSE_IDX.LEFT_ANKLE,
  POSE_IDX.RIGHT_ANKLE,
];

const MODEL_LOCAL_PATH = './mediapipe/pose_landmarker_lite.task';
const MODEL_CDN_FALLBACK =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const WASM_LOCAL_DIR = './mediapipe/wasm';

const MIN_KEYPOINT_VISIBILITY = 0.55;

export async function createPoseLandmarkerSafe(): Promise<PoseLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(WASM_LOCAL_DIR);
  const delegates: Array<'GPU' | 'CPU'> = ['GPU', 'CPU'];
  const modelPaths = [MODEL_LOCAL_PATH, MODEL_CDN_FALLBACK];

  let lastError: unknown = null;
  for (const modelAssetPath of modelPaths) {
    for (const delegate of delegates) {
      try {
        return await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath,
            delegate,
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.6,
          minPosePresenceConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });
      } catch (err) {
        lastError = err;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('pose_landmarker_init_failed');
}

export function isPointVisible(
  pt: NormalizedLandmark | undefined,
  minVisibility = MIN_KEYPOINT_VISIBILITY
): pt is NormalizedLandmark {
  if (!pt) return false;
  const vis = typeof pt.visibility === 'number' ? pt.visibility : 0;
  return (
    vis >= minVisibility &&
    Number.isFinite(pt.x) &&
    Number.isFinite(pt.y) &&
    pt.x >= 0.01 &&
    pt.x <= 0.99 &&
    pt.y >= 0.01 &&
    pt.y <= 0.99
  );
}

/**
 * Exact pixel-space vector dot-product angle calculation matching workout_tracker.py calculate_angle(a, b, c).
 */
export function calculateAnglePx(
  a: [number, number],
  b: [number, number],
  c: [number, number]
): number {
  const baX = a[0] - b[0];
  const baY = a[1] - b[1];
  const bcX = c[0] - b[0];
  const bcY = c[1] - b[1];

  const normBa = Math.hypot(baX, baY);
  const normBc = Math.hypot(bcX, bcY);
  if (normBa === 0 || normBc === 0) return 180.0;

  const dot = baX * bcX + baY * bcY;
  const cosine = Math.max(-1.0, Math.min(1.0, dot / (normBa * normBc)));
  return (Math.acos(cosine) * 180) / Math.PI;
}

function getPixelPoint(
  landmarks: NormalizedLandmark[],
  idx: number,
  width: number,
  height: number
): { pt: [number, number]; vis: number; inFrame: boolean } {
  const lm = landmarks[idx];
  if (!lm) return { pt: [0, 0], vis: 0, inFrame: false };
  const vis = typeof lm.visibility === 'number' ? lm.visibility : 0;
  const inFrame =
    Number.isFinite(lm.x) &&
    Number.isFinite(lm.y) &&
    lm.x >= 0.01 &&
    lm.x <= 0.99 &&
    lm.y >= 0.01 &&
    lm.y <= 0.99;
  return {
    pt: [lm.x * width, lm.y * height],
    vis: inFrame ? vis : 0,
    inFrame,
  };
}

/**
 * Exact equivalent of WorkoutTracker._pick_better_side(landmarks, left_ids, right_ids, w, h).
 */
function pickBetterSide(
  landmarks: NormalizedLandmark[],
  leftIds: readonly [number, number, number],
  rightIds: readonly [number, number, number],
  width: number,
  height: number
): { pts: [[number, number], [number, number], [number, number]]; vis: number; activeIds: readonly [number, number, number] } {
  const lPts = leftIds.map((id) => getPixelPoint(landmarks, id, width, height));
  const rPts = rightIds.map((id) => getPixelPoint(landmarks, id, width, height));

  const lVis = Math.min(...lPts.map((p) => p.vis));
  const rVis = Math.min(...rPts.map((p) => p.vis));

  if (lVis >= rVis) {
    return {
      pts: [lPts[0].pt, lPts[1].pt, lPts[2].pt],
      vis: lVis,
      activeIds: leftIds,
    };
  }
  return {
    pts: [rPts[0].pt, rPts[1].pt, rPts[2].pt],
    vis: rVis,
    activeIds: rightIds,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function linearInterpPct(angle: number, downThresh: number, topBase: number): number {
  if (topBase === downThresh) return 0;
  const raw = ((topBase - angle) / (topBase - downThresh)) * 100;
  return Math.round(clamp(raw, 0, 100));
}

export interface ExerciseTrackerState {
  stage: 'UP' | 'DOWN';
  reachedBottom: boolean;
  smoothedAngle: number | null;
  minAngleInAttempt: number;
  lastRepAtMs: number;
  lastHalfRepAtMs: number;
  alternatingSide: 'none' | 'left' | 'right';
  depthSamples: number[];
}

export function createInitialTrackerState(): ExerciseTrackerState {
  return {
    stage: 'UP',
    reachedBottom: false,
    smoothedAngle: null,
    minAngleInAttempt: 180,
    lastRepAtMs: 0,
    lastHalfRepAtMs: 0,
    alternatingSide: 'none',
    depthSamples: [],
  };
}

export interface PoseProcessOutput {
  trackingActive: boolean;
  confidencePct: number;
  angleDeg: number | null;
  progressPct: number;
  stage: 'UP' | 'DOWN';
  angleLabelKu: string;
  statusMsgKu: string;
  event: 'none' | 'rep_completed' | 'half_rep_rejected' | 'reached_bottom';
  holdPostureValid: boolean;
  activeJointIdx: number | null;
}

function ema(prev: number | null, next: number, alpha = 0.5): number {
  return prev === null ? next : prev * (1 - alpha) + next * alpha;
}

export function processPoseFrame(
  landmarks: NormalizedLandmark[] | undefined,
  exerciseId: string,
  strictMode: boolean,
  isWorkoutRunning: boolean,
  state: ExerciseTrackerState,
  frameWidth: number,
  frameHeight: number,
  nowMs: number
): PoseProcessOutput {
  if (!landmarks || landmarks.length < 29) {
    return {
      trackingActive: false,
      confidencePct: 0,
      angleDeg: null,
      progressPct: 0,
      stage: state.stage,
      angleLabelKu: 'گۆشە',
      statusMsgKu: 'جەستە نەدۆزرایەوە — هەنگاوێک بچۆرە دواوە',
      event: 'none',
      holdPostureValid: false,
      activeJointIdx: null,
    };
  }

  // 1. Push-ups / Pike Push-ups / Pull-ups -> exact [11, 13, 15] / [12, 14, 16] WorkoutTracker logic
  if (exerciseId === 'pushups' || exerciseId === 'pike_pushups' || exerciseId === 'pullups') {
    const picked = pickBetterSide(landmarks, [11, 13, 15], [12, 14, 16], frameWidth, frameHeight);
    const confPct = Math.round(clamp(picked.vis * 100, 0, 100));

    if (picked.vis < MIN_KEYPOINT_VISIBILITY) {
      return {
        trackingActive: false,
        confidencePct: confPct,
        angleDeg: null,
        progressPct: 0,
        stage: state.stage,
        angleLabelKu: 'گۆشەی ئانیشک',
        statusMsgKu: 'شان، ئانیشک و مەچەکت بە ڕوونی پیشان بدە',
        event: 'none',
        holdPostureValid: false,
        activeJointIdx: null,
      };
    }

    const rawAngle = calculateAnglePx(picked.pts[0], picked.pts[1], picked.pts[2]);
    const angle = ema(state.smoothedAngle, rawAngle);
    state.smoothedAngle = angle;

    const downThresh = exerciseId === 'pullups' ? (strictMode ? 85.0 : 100.0) : strictMode ? 85.0 : 100.0;
    const upThresh = strictMode ? 162.0 : 150.0;
    const progressPct = linearInterpPct(angle, downThresh, 165.0);

    let event: PoseProcessOutput['event'] = 'none';
    let statusMsgKu =
      state.stage === 'UP'
        ? 'زیاتر نزم ببەرەوە بۆ جووڵەی تەواو'
        : 'قۆڵەکانت بە تەواوی بکەرەوە بۆ تەواوکردنی جووڵە';

    if (isWorkoutRunning) {
      state.minAngleInAttempt = Math.min(state.minAngleInAttempt, angle);

      if (angle <= downThresh) {
        if (!state.reachedBottom) {
          event = 'reached_bottom';
        }
        state.stage = 'DOWN';
        state.reachedBottom = true;
        statusMsgKu = 'قووڵایی باشە — پاڵ بنێ سەرەوە!';
      } else if (angle >= upThresh && state.reachedBottom) {
        if (nowMs - state.lastRepAtMs > 380) {
          state.lastRepAtMs = nowMs;
          state.depthSamples.push(Math.round(state.minAngleInAttempt));
          event = 'rep_completed';
          statusMsgKu = 'جووڵە تۆمار کرا ✓';
        }
        state.stage = 'UP';
        state.reachedBottom = false;
        state.minAngleInAttempt = angle;
      } else if (
        strictMode &&
        !state.reachedBottom &&
        state.minAngleInAttempt < 130 &&
        angle >= upThresh
      ) {
        if (nowMs - state.lastHalfRepAtMs > 850) {
          state.lastHalfRepAtMs = nowMs;
          event = 'half_rep_rejected';
          statusMsgKu = 'نیوە-جووڵە ڕەتکرایەوە! زیاتر نزم ببەرەوە';
        }
        state.minAngleInAttempt = angle;
      }
    } else {
      statusMsgKu = 'جەستە ناسرایەوە — ئامادەی ڕاهێنانیت';
    }

    return {
      trackingActive: true,
      confidencePct: confPct,
      angleDeg: Number(angle.toFixed(1)),
      progressPct,
      stage: state.stage,
      angleLabelKu: 'گۆشەی ئانیشک',
      statusMsgKu,
      event,
      holdPostureValid: false,
      activeJointIdx: picked.activeIds[1],
    };
  }

  // 2. Squats / Lunges / Wall-Sit -> exact [23, 25, 27] / [24, 26, 28] WorkoutTracker logic
  if (exerciseId === 'squats' || exerciseId === 'lunges' || exerciseId === 'wall_sit') {
    const picked = pickBetterSide(landmarks, [23, 25, 27], [24, 26, 28], frameWidth, frameHeight);
    const confPct = Math.round(clamp(picked.vis * 100, 0, 100));

    if (picked.vis < MIN_KEYPOINT_VISIBILITY) {
      return {
        trackingActive: false,
        confidencePct: confPct,
        angleDeg: null,
        progressPct: 0,
        stage: state.stage,
        angleLabelKu: 'گۆشەی ئەژنۆ',
        statusMsgKu: 'حەوز، ئەژنۆ و پاژنە بە ڕوونی پیشان بدە',
        event: 'none',
        holdPostureValid: false,
        activeJointIdx: null,
      };
    }

    const rawAngle = calculateAnglePx(picked.pts[0], picked.pts[1], picked.pts[2]);
    const angle = ema(state.smoothedAngle, rawAngle);
    state.smoothedAngle = angle;

    if (exerciseId === 'wall_sit') {
      const validWallSit = angle >= 72 && angle <= 125;
      const progressPct = linearInterpPct(angle, 90.0, 168.0);
      return {
        trackingActive: true,
        confidencePct: confPct,
        angleDeg: Number(angle.toFixed(1)),
        progressPct,
        stage: validWallSit ? 'DOWN' : 'UP',
        angleLabelKu: 'گۆشەی ئەژنۆ',
        statusMsgKu: validWallSit ? 'گۆشەی ٩٠ پلە جێگیرە ✓ مەوەستە!' : 'ئەژنۆت لە نزیک ٩٠ پلەدا دابنێ',
        event: 'none',
        holdPostureValid: validWallSit,
        activeJointIdx: picked.activeIds[1],
      };
    }

    const downThresh = strictMode ? 90.0 : 105.0;
    const upThresh = strictMode ? 165.0 : 155.0;
    const progressPct = linearInterpPct(angle, downThresh, 168.0);

    let event: PoseProcessOutput['event'] = 'none';
    let statusMsgKu =
      state.stage === 'UP'
        ? 'نزمتر دابەزە بۆ سکواتی تەواو'
        : 'بە تەواوی هەستەوە سەرەوە';

    if (isWorkoutRunning) {
      state.minAngleInAttempt = Math.min(state.minAngleInAttempt, angle);

      if (angle <= downThresh) {
        if (!state.reachedBottom) {
          event = 'reached_bottom';
        }
        state.stage = 'DOWN';
        state.reachedBottom = true;
        statusMsgKu = 'سکواتی تەواو — پاڵ بنێ سەرەوە!';
      } else if (angle >= upThresh && state.reachedBottom) {
        if (nowMs - state.lastRepAtMs > 380) {
          state.lastRepAtMs = nowMs;
          state.depthSamples.push(Math.round(state.minAngleInAttempt));
          event = 'rep_completed';
          statusMsgKu = 'جووڵە تۆمار کرا ✓';
        }
        state.stage = 'UP';
        state.reachedBottom = false;
        state.minAngleInAttempt = angle;
      } else if (
        strictMode &&
        !state.reachedBottom &&
        state.minAngleInAttempt < 135 &&
        angle >= upThresh
      ) {
        if (nowMs - state.lastHalfRepAtMs > 850) {
          state.lastHalfRepAtMs = nowMs;
          event = 'half_rep_rejected';
          statusMsgKu = 'نیوە-سکوات ڕەتکرایەوە! نزمتر دابەزە';
        }
        state.minAngleInAttempt = angle;
      }
    } else {
      statusMsgKu = 'جەستە ناسرایەوە — ئامادەی ڕاهێنانیت';
    }

    return {
      trackingActive: true,
      confidencePct: confPct,
      angleDeg: Number(angle.toFixed(1)),
      progressPct,
      stage: state.stage,
      angleLabelKu: 'گۆشەی ئەژنۆ',
      statusMsgKu,
      event,
      holdPostureValid: false,
      activeJointIdx: picked.activeIds[1],
    };
  }

  // 3. Sit-ups, Glute Bridge & Plank -> [11, 23, 25] / [12, 24, 26] (shoulder-hip-knee)
  if (exerciseId === 'plank' || exerciseId === 'situps' || exerciseId === 'glute_bridge') {
    const picked = pickBetterSide(landmarks, [11, 23, 25], [12, 24, 26], frameWidth, frameHeight);
    const confPct = Math.round(clamp(picked.vis * 100, 0, 100));

    if (picked.vis < MIN_KEYPOINT_VISIBILITY) {
      return {
        trackingActive: false,
        confidencePct: confPct,
        angleDeg: null,
        progressPct: 0,
        stage: state.stage,
        angleLabelKu: 'گۆشەی حەوز',
        statusMsgKu: 'شان، حەوز و ئەژنۆ بە ڕوونی پیشان بدە',
        event: 'none',
        holdPostureValid: false,
        activeJointIdx: null,
      };
    }

    const rawAngle = calculateAnglePx(picked.pts[0], picked.pts[1], picked.pts[2]);
    const angle = ema(state.smoothedAngle, rawAngle);
    state.smoothedAngle = angle;

    if (exerciseId === 'plank') {
      const shoulderPt = picked.pts[0];
      const hipPt = picked.pts[1];
      const isHorizontal = Math.abs(shoulderPt[0] - hipPt[0]) >= Math.abs(shoulderPt[1] - hipPt[1]) * 0.9;
      const validPlank = isHorizontal && angle >= 145;
      return {
        trackingActive: true,
        confidencePct: confPct,
        angleDeg: Number(angle.toFixed(1)),
        progressPct: validPlank ? 100 : Math.round(clamp((angle / 170) * 100, 0, 95)),
        stage: validPlank ? 'DOWN' : 'UP',
        angleLabelKu: 'ڕێکیی لەش',
        statusMsgKu: validPlank ? 'هێڵی پلانک ڕێکە ✓ خۆڕاگر بە!' : 'لە دۆخی ئاسۆیی پلانکدا پشت ڕێک بگرە',
        event: 'none',
        holdPostureValid: validPlank,
        activeJointIdx: picked.activeIds[1],
      };
    }

    let event: PoseProcessOutput['event'] = 'none';
    let statusMsgKu = 'جووڵە بە کۆنترۆڵەوە ئەنجام بدە';
    let progressPct = 0;

    if (exerciseId === 'situps') {
      const downThresh = strictMode ? 78.0 : 92.0;
      const upThresh = strictMode ? 125.0 : 112.0;
      progressPct = linearInterpPct(angle, downThresh, 130.0);
      if (isWorkoutRunning) {
        if (angle <= downThresh) {
          state.stage = 'DOWN';
          state.reachedBottom = true;
          statusMsgKu = 'گرژبوونی تەواو ✓ بگەڕێوە خوارەوە';
        } else if (angle >= upThresh && state.reachedBottom) {
          if (nowMs - state.lastRepAtMs > 400) {
            state.lastRepAtMs = nowMs;
            event = 'rep_completed';
            statusMsgKu = 'جووڵە تۆمار کرا ✓';
          }
          state.stage = 'UP';
          state.reachedBottom = false;
        }
      }
    } else {
      const topThrust = strictMode ? 162.0 : 150.0;
      const downFloor = 135.0;
      progressPct = Math.round(clamp(((angle - downFloor) / (topThrust - downFloor)) * 100, 0, 100));
      if (isWorkoutRunning) {
        if (angle >= topThrust) {
          state.stage = 'DOWN';
          state.reachedBottom = true;
          statusMsgKu = 'بەرزبوونەوەی تەواو ✓ دابەزە';
        } else if (angle <= downFloor && state.reachedBottom) {
          if (nowMs - state.lastRepAtMs > 400) {
            state.lastRepAtMs = nowMs;
            event = 'rep_completed';
            statusMsgKu = 'جووڵە تۆمار کرا ✓';
          }
          state.stage = 'UP';
          state.reachedBottom = false;
        }
      }
    }

    return {
      trackingActive: true,
      confidencePct: confPct,
      angleDeg: Number(angle.toFixed(1)),
      progressPct,
      stage: state.stage,
      angleLabelKu: 'گۆشەی حەوز',
      statusMsgKu,
      event,
      holdPostureValid: false,
      activeJointIdx: picked.activeIds[1],
    };
  }

  // 4. Full-body cardio/conditioning (Burpees, Jumping Jacks, High Knees, Mountain Climbers)
  const picked = pickBetterSide(landmarks, [11, 23, 25], [12, 24, 26], frameWidth, frameHeight);
  const confPct = Math.round(clamp(picked.vis * 100, 0, 100));
  if (picked.vis < MIN_KEYPOINT_VISIBILITY) {
    return {
      trackingActive: false,
      confidencePct: confPct,
      angleDeg: null,
      progressPct: 0,
      stage: state.stage,
      angleLabelKu: 'گۆشەی جووڵە',
      statusMsgKu: 'هەنگاوێک بچۆرە دواوە — تەواوی جەستەت پیشان بدە',
      event: 'none',
      holdPostureValid: false,
      activeJointIdx: null,
    };
  }

  let event: PoseProcessOutput['event'] = 'none';
  let progressPct = 0;
  let angleDeg: number | null = Number(calculateAnglePx(picked.pts[0], picked.pts[1], picked.pts[2]).toFixed(1));
  let statusMsgKu = 'جەستە چالاکە ✓ بەردەوام بە';

  if (exerciseId === 'jumping_jacks') {
    const ls = landmarks[POSE_IDX.LEFT_SHOULDER];
    const rs = landmarks[POSE_IDX.RIGHT_SHOULDER];
    const lw = landmarks[POSE_IDX.LEFT_WRIST];
    const rw = landmarks[POSE_IDX.RIGHT_WRIST];
    const handsUp = isPointVisible(lw, 0.5) && isPointVisible(rw, 0.5) && lw.y < ls.y && rw.y < rs.y;
    const handsDown = isPointVisible(lw, 0.5) && isPointVisible(rw, 0.5) && lw.y > ls.y + 0.1 && rw.y > rs.y + 0.1;
    progressPct = handsUp ? 100 : 15;
    if (isWorkoutRunning) {
      if (handsUp) {
        state.stage = 'DOWN';
        state.reachedBottom = true;
      } else if (handsDown && state.reachedBottom) {
        if (nowMs - state.lastRepAtMs > 360) {
          state.lastRepAtMs = nowMs;
          event = 'rep_completed';
          statusMsgKu = 'جووڵە تۆمار کرا ✓';
        }
        state.stage = 'UP';
        state.reachedBottom = false;
      }
    }
  } else if (exerciseId === 'high_knees' || exerciseId === 'mountain_climbers') {
    const lh = landmarks[POSE_IDX.LEFT_HIP];
    const rh = landmarks[POSE_IDX.RIGHT_HIP];
    const lk = landmarks[POSE_IDX.LEFT_KNEE];
    const rk = landmarks[POSE_IDX.RIGHT_KNEE];
    const hipY = (lh.y + rh.y) / 2;
    const leftUp = isPointVisible(lk, 0.5) && lk.y < hipY + 0.04;
    const rightUp = isPointVisible(rk, 0.5) && rk.y < hipY + 0.04;
    progressPct = leftUp || rightUp ? 100 : 20;
    if (isWorkoutRunning) {
      if (leftUp && !rightUp && state.alternatingSide !== 'left') {
        state.alternatingSide = 'left';
        if (nowMs - state.lastRepAtMs > 260) {
          state.lastRepAtMs = nowMs;
          event = 'rep_completed';
          statusMsgKu = 'جووڵە تۆمار کرا ✓';
        }
      } else if (rightUp && !leftUp && state.alternatingSide !== 'right') {
        state.alternatingSide = 'right';
        if (nowMs - state.lastRepAtMs > 260) {
          state.lastRepAtMs = nowMs;
          event = 'rep_completed';
          statusMsgKu = 'جووڵە تۆمار کرا ✓';
        }
      }
    }
  } else {
    // Burpees
    const shoulderY = (landmarks[POSE_IDX.LEFT_SHOULDER].y + landmarks[POSE_IDX.RIGHT_SHOULDER].y) / 2;
    progressPct = Math.round(clamp((shoulderY - 0.25) / 0.38 * 100, 0, 100));
    angleDeg = progressPct;
    if (isWorkoutRunning) {
      if (shoulderY > 0.56) {
        state.stage = 'DOWN';
        state.reachedBottom = true;
        statusMsgKu = 'بگەڕێوە سەرەوە و باز بدە!';
      } else if (shoulderY < 0.4 && state.reachedBottom) {
        if (nowMs - state.lastRepAtMs > 600) {
          state.lastRepAtMs = nowMs;
          event = 'rep_completed';
          statusMsgKu = 'بەرپی تۆمار کرا ✓';
        }
        state.stage = 'UP';
        state.reachedBottom = false;
      }
    }
  }

  return {
    trackingActive: true,
    confidencePct: confPct,
    angleDeg,
    progressPct,
    stage: state.stage,
    angleLabelKu: exerciseId === 'burpees' ? 'قووڵایی %' : 'گۆشەی جووڵە',
    statusMsgKu,
    event,
    holdPostureValid: false,
    activeJointIdx: picked.activeIds[1],
  };
}

export function drawRealPoseOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: NormalizedLandmark[] | undefined,
  trackingActive: boolean,
  stage: 'UP' | 'DOWN',
  activeJointIdx: number | null
): void {
  ctx.clearRect(0, 0, width, height);

  if (!landmarks || landmarks.length < 29 || !trackingActive) {
    return;
  }

  // Draw ONLY real MediaPipe anatomical connections where both keypoints meet visibility >= 0.55
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = stage === 'DOWN' ? '#A3E635' : '#22D3EE';
  for (const [aIdx, bIdx] of POSE_SKELETON_LINKS) {
    const a = landmarks[aIdx];
    const b = landmarks[bIdx];
    if (isPointVisible(a, MIN_KEYPOINT_VISIBILITY) && isPointVisible(b, MIN_KEYPOINT_VISIBILITY)) {
      ctx.beginPath();
      ctx.moveTo(a.x * width, a.y * height);
      ctx.lineTo(b.x * width, b.y * height);
      ctx.stroke();
    }
  }

  // Draw ONLY real detected keypoints
  for (const idx of POSE_KEYPOINT_INDICES) {
    const pt = landmarks[idx];
    if (!isPointVisible(pt, MIN_KEYPOINT_VISIBILITY)) continue;
    const x = pt.x * width;
    const y = pt.y * height;
    const isTrackedJoint = idx === activeJointIdx;
    ctx.beginPath();
    ctx.arc(x, y, isTrackedJoint ? 8 : 5, 0, Math.PI * 2);
    ctx.fillStyle = isTrackedJoint ? '#FB923C' : '#A3E635';
    ctx.fill();
    ctx.strokeStyle = '#070A0F';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
