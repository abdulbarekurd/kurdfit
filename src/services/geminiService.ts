import { auth } from '../firebase';
import { Dialect } from '../types/zindoofit';
import {
  AiFeatureKey,
  FREE_LIFETIME_AI_LIMIT,
  PRO_DAILY_AI_LIMIT,
  getActiveQuotaIsPro,
  getActiveQuotaUserUid,
  getLifetimeFreeAiUsed,
  getUsedAiQuota,
  recordAiQuotaUsed,
  recordLifetimeFreeAiUsed,
} from '../utils/aiQuota';

export interface AiChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function isCreatorQuestion(text: string): boolean {
  const q = text.toLowerCase();
  const patterns = [
    'کێ دروست',
    'کێ تۆی دروست',
    'کی تو چێکری',
    'کی ئەڤ بەرنامە چێکری',
    'دروستکەر',
    'چێکەر',
    'خاوەن',
    'خودان',
    'کێ نووسی',
    'کێ پەرەی',
    'گەشەپێدەر',
    'who created',
    'who built',
    'who made',
    'developer',
    'creator',
    'abdulbari',
    'a.b.k.9',
    'عبدالباری',
    'من صنعك',
    'من برمجك',
  ];
  return patterns.some((p) => q.includes(p));
}

export const CREATOR_REPLY_KU =
  'من و تەواوی بەرنامەی کوردفیت لەلایەن **عبدالباری** (ناسراو بە **a.b.k.9** / **A.B.K.9**) دروست کراوین. عبدالباری پڕۆگرامەرێکی بەتوانا و داهێنەرە لە **هەولێر** و قوتابیی **پۆلی ٩**یە، کە بە هۆی **کۆڵنەدان**، فێربوونی سەربەخۆ و چارەسەرکردنی کێشە ئاڵۆزەکانەوە شارەزایی تەواوی پەیدا کردووە. ئەو وێبسایت و سیستەمی تەواوی Full-Stack (Next.js، Tailwind CSS، Supabase، Firebase)، بۆت، ئامرازەکانی ژیریی دەستکردی ناوخۆیی، یاری و ئەپە کارلێککارەکان دروست دەکات، و هاوکات لە بواری مۆشن گرافیک، مۆنتاج، VFX و دیزاینی 3D بە (After Effects، Premiere Pro، DaVinci Resolve، Blender، Unreal Engine 5) کار دەکات.';

export const CREATOR_REPLY_BADINI =
  'ئەز و تەمامیا بەرنامێ کوردفیت ژ لایێ **عبدالباری** (ناسراو ب **a.b.k.9** / **A.B.K.9**) هاتینە چێکرن. عبدالباری پرۆگرامەرەکێ ب شیان و داهێنەرە ل **هەولێرێ** و قوتابیێ **پۆلا ٩** یە، کو ب هۆیا **کۆلنەدانێ**، فێربوونا سەربەخۆ و چارەسەرکرنا ئاریشەیێن ئالۆز شارەزایەکا تەمام پەیداکریە. ئەو وێبسایت و سیستەمێن تەمام یێن Full-Stack (Next.js، Tailwind CSS، Supabase، Firebase)، بۆت، ئامرازێن ژیریا دەستکرد یا ناڤخۆیی، یاری و ئەپێن کارلێککار چێدکەت، و د هەمان دەمدا د بوارێ مۆشن گرافیک، مۆنتاج، VFX و دیزاینا 3D دا ب (After Effects، Premiere Pro، DaVinci Resolve، Blender، Unreal Engine 5) کار دکەت.';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 45_000;

function networkFailureText(dialect: Dialect): string {
  return dialect === 'badini'
    ? 'پەیوەندی دگەل ڕاژەکارێ ژیریا دەستکرد نەهاتە گرێدان. هیڤیە هێلا خۆ بپشکنە و دووبارە بزاڤێ بکە.'
    : 'پەیوەندی لەگەڵ ڕاژەکاری ژیریی دەستکرد نەبەسترا. تکایە هێڵەکەت بپشکنە و دووبارە هەوڵ بدەرەوە.';
}

function timeoutFailureText(dialect: Dialect): string {
  return dialect === 'badini'
    ? 'دەمێ چاڤەڕێیێ تەمام بوو (Timeout). هیڤیە دووبارە بزاڤێ بکە یان قەبارێ وێنەی کێمتر بکە.'
    : 'کاتی چاوەڕوانی تەواو بوو (Timeout). تکایە دووبارە هەوڵ بدەرەوە یان وێنەیەکی سووکتر هەڵبژێرە.';
}

function payloadTooLargeText(dialect: Dialect): string {
  return dialect === 'badini'
    ? 'قەبارێ وێنەی زۆر مەزنە. هیڤیە وێنەیەکێ بچووکتر هەلبژێرە.'
    : 'قەبارەی وێنەکە زۆر گەورەیە. تکایە وێنەیەکی بچووکتر هەڵبژێرە.';
}

export interface WorkoutFormAiResult {
  poseConfirmed: boolean;
  formScore: number;
  verdictKu: string;
  coachingCueKu: string;
  safetyNoteKu: string;
}

export interface WorkoutSummaryAiResult {
  verified: boolean;
  verifiedRatingKu: string;
  coachSummaryKu: string;
  nextTargetReps: number;
}

export interface AiQuotaPayload {
  mode?: 'free_lifetime' | 'pro_daily';
  featureKey: AiFeatureKey;
  used: number;
  limit: number;
  remaining: number;
  dateKey: string;
}

interface ApiJsonResponse {
  ok?: boolean;
  text?: string;
  keySlot?: number;
  error?: string;
  quotaExceeded?: boolean;
  quota?: AiQuotaPayload;
  analysis?: WorkoutFormAiResult;
  summary?: WorkoutSummaryAiResult;
}

function postViaXhr(
  url: string,
  bodyStr: string,
  timeoutMs: number,
  idToken?: string
): Promise<{ status: number; rawText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Accept', 'application/json');
    if (idToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
    }

    xhr.onload = () => {
      resolve({ status: xhr.status, rawText: xhr.responseText || '' });
    };
    xhr.onerror = () => {
      reject(new Error('xhr_network_error'));
    };
    xhr.ontimeout = () => {
      reject(new Error('request_timeout'));
    };
    xhr.onabort = () => {
      reject(new Error('request_aborted'));
    };
    try {
      xhr.send(bodyStr);
    } catch (sendErr) {
      reject(sendErr instanceof Error ? sendErr : new Error('xhr_send_error'));
    }
  });
}

async function postViaFetch(
  url: string,
  bodyStr: string,
  timeoutMs: number,
  idToken?: string
): Promise<{ status: number; rawText: string }> {
  const fetchFn = typeof globalThis !== 'undefined' ? globalThis.fetch : undefined;
  if (typeof fetchFn !== 'function') {
    throw new Error('fetch_unavailable');
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller !== null
      ? globalThis.setTimeout(() => {
          controller.abort();
        }, timeoutMs)
      : null;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`;
    }
    const res = await fetchFn.call(globalThis, url, {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      body: bodyStr,
      signal: controller ? controller.signal : undefined,
    });
    const rawText = await res.text();
    return { status: res.status, rawText };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('request_timeout');
    }
    throw err;
  } finally {
    if (timer !== null) {
      globalThis.clearTimeout(timer);
    }
  }
}

function staticHostAiUnavailableText(dialect: Dialect): string {
  return dialect === 'badini'
    ? 'ئەڤ نوسخەیا ستاتیک/APK بێی ڕاژەکارێ دەرەکی یێ ژیریا دەستکرد کار دکەت. هەمی ئامرازێن خۆجێی، خشتەیا خوارنان و کاتژمێر چالاکن؛ بۆ ژیریا دەستکرد لینکێ ڕاژەکاری د VITE_API_BASE_URL دا زێدە بکە.'
    : 'ئەم وەشانە سەربەخۆیە (Static/APK) بەبێ سێرڤەری دەرەکی کار دەکات. هەموو ئامرازە ناوخۆییەکان، لیستی خواردنەکان و کاتژمێر چالاکن؛ بۆ بەکارهێنانی AI، بەستەری سێرڤەر لە VITE_API_BASE_URL دابنێ.';
}

function proDailyQuotaExceededFailureText(dialect: Dialect): string {
  return dialect === 'badini'
    ? `تە سنۆرێ ڕۆژانە یێ ${PRO_DAILY_AI_LIMIT} پسیارێن PRO بۆ ڤێ ژیریا دەستکرد بکارئینایە. ئەڤ سنۆرە سوبەهی نوو دبیتەڤە.`
    : `سنووری ڕۆژانەی ${PRO_DAILY_AI_LIMIT} پرسیاری PROت بۆ ئەم زیرەکییە دەستکردە تەواو کردووە. ئەم بڕە سبەینێ نوێ دەبێتەوە.`;
}

function freeLifetimeQuotaExceededFailureText(dialect: Dialect): string {
  return dialect === 'badini'
    ? `تە هەمی ${FREE_LIFETIME_AI_LIMIT} پسیارێن بێبەرامبەر یێن ژیانی بکارئینانە. بۆ ٣٠ پسیاران د ڕۆژێ دا، ئەندامبوونا PRO چالاک بکە.`
    : `هەموو ${FREE_LIFETIME_AI_LIMIT} پرسیارە بێبەرامبەرەکەت بۆ هەتاهەتایە بەکارهێناوە. بۆ ٣٠ پرسیار لە ڕۆژێکدا، پاکێجی PRO بکڕە یان تاقیکردنەوەکە چالاک بکە.`;
}

async function postJsonResilient(
  endpointPath: string,
  payload: Record<string, unknown>,
  dialect: Dialect,
  featureKey: AiFeatureKey
): Promise<{
  ok: boolean;
  text: string;
  keySlot?: number;
  quotaExceeded?: boolean;
  quota?: AiQuotaPayload;
  analysis?: WorkoutFormAiResult;
  summary?: WorkoutSummaryAiResult;
}> {
  const uid = getActiveQuotaUserUid();
  const isPro = getActiveQuotaIsPro();

  if (!isPro && getLifetimeFreeAiUsed(uid) >= FREE_LIFETIME_AI_LIMIT) {
    return {
      ok: false,
      quotaExceeded: true,
      quota: {
        mode: 'free_lifetime',
        featureKey,
        used: getLifetimeFreeAiUsed(uid),
        limit: FREE_LIFETIME_AI_LIMIT,
        remaining: 0,
        dateKey: new Date().toISOString().slice(0, 10),
      },
      text: freeLifetimeQuotaExceededFailureText(dialect),
    };
  }

  if (isPro && getUsedAiQuota(uid, featureKey) >= PRO_DAILY_AI_LIMIT) {
    return {
      ok: false,
      quotaExceeded: true,
      quota: {
        mode: 'pro_daily',
        featureKey,
        used: getUsedAiQuota(uid, featureKey),
        limit: PRO_DAILY_AI_LIMIT,
        remaining: 0,
        dateKey: new Date().toISOString().slice(0, 10),
      },
      text: proDailyQuotaExceededFailureText(dialect),
    };
  }

  const isFileOrigin =
    typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
  if (!API_BASE && isFileOrigin) {
    return { ok: false, text: staticHostAiUnavailableText(dialect) };
  }

  let idToken = '';
  try {
    if (auth.currentUser) {
      idToken = await auth.currentUser.getIdToken();
    }
  } catch {
    idToken = '';
  }

  const url = `${API_BASE}${endpointPath}`;
  const bodyStr = JSON.stringify({ ...payload, userId: uid });

  let status = 0;
  let rawText = '';

  try {
    // Prefer XMLHttpRequest first so browser extensions hooking or throwing on window.fetch never block AI calls
    if (typeof XMLHttpRequest !== 'undefined') {
      const res = await postViaXhr(url, bodyStr, REQUEST_TIMEOUT_MS, idToken);
      status = res.status;
      rawText = res.rawText;
    } else {
      const res = await postViaFetch(url, bodyStr, REQUEST_TIMEOUT_MS, idToken);
      status = res.status;
      rawText = res.rawText;
    }
  } catch (primaryErr) {
    if (primaryErr instanceof Error && primaryErr.message === 'request_timeout') {
      return { ok: false, text: timeoutFailureText(dialect) };
    }
    try {
      const fallbackRes = await postViaFetch(url, bodyStr, REQUEST_TIMEOUT_MS, idToken);
      status = fallbackRes.status;
      rawText = fallbackRes.rawText;
    } catch (fallbackErr) {
      if (fallbackErr instanceof Error && fallbackErr.message === 'request_timeout') {
        return { ok: false, text: timeoutFailureText(dialect) };
      }
      return { ok: false, text: networkFailureText(dialect) };
    }
  }

  let parsed: ApiJsonResponse | null = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as ApiJsonResponse;
    } catch {
      parsed = null;
    }
  }

  if (status === 413) {
    return { ok: false, text: payloadTooLargeText(dialect) };
  }

  if (status === 429 && parsed?.quotaExceeded) {
    const quotaMode = parsed.quota?.mode || (isPro ? 'pro_daily' : 'free_lifetime');
    if (quotaMode === 'free_lifetime') {
      recordLifetimeFreeAiUsed(parsed.quota?.used ?? FREE_LIFETIME_AI_LIMIT);
    } else {
      recordAiQuotaUsed(featureKey, parsed.quota?.used ?? PRO_DAILY_AI_LIMIT);
    }
    return {
      ok: false,
      quotaExceeded: true,
      quota: parsed.quota,
      text:
        parsed.text ||
        (quotaMode === 'free_lifetime'
          ? freeLifetimeQuotaExceededFailureText(dialect)
          : proDailyQuotaExceededFailureText(dialect)),
    };
  }

  if ((status === 404 || status === 405) && !API_BASE) {
    return { ok: false, text: staticHostAiUnavailableText(dialect) };
  }

  const hasValidBody = Boolean(parsed?.text || parsed?.analysis || parsed?.summary);
  if (status < 200 || status >= 300 || !parsed?.ok || !hasValidBody) {
    return {
      ok: false,
      text: parsed?.text || parsed?.error || networkFailureText(dialect),
    };
  }

  if (parsed.quota?.mode === 'free_lifetime' || !isPro) {
    recordLifetimeFreeAiUsed(parsed.quota?.used);
  } else {
    recordAiQuotaUsed(featureKey, parsed.quota?.used);
  }

  return {
    ok: true,
    text: parsed.text || '',
    keySlot: parsed.keySlot,
    quota: parsed.quota,
    analysis: parsed.analysis,
    summary: parsed.summary,
  };
}

export async function askGeminiKurdish(
  prompt: string,
  dialect: Dialect = 'sorani',
  options?: {
    history?: AiChatTurn[];
    mode?: 'chat' | 'fridge' | 'keto_convert';
  }
): Promise<{ ok: boolean; text: string; keySlot?: number; quotaExceeded?: boolean; quota?: AiQuotaPayload }> {
  if (isCreatorQuestion(prompt)) {
    return {
      ok: true,
      text: dialect === 'badini' ? CREATOR_REPLY_BADINI : CREATOR_REPLY_KU,
    };
  }

  return postJsonResilient(
    '/api/ai/chat',
    {
      prompt,
      dialect,
      mode: options?.mode || 'chat',
      history: options?.history || [],
    },
    dialect,
    'ai_assistant'
  );
}

export async function analyzeFoodKurdish(params: {
  imageBase64?: string;
  mimeType?: string;
  description?: string;
  dialect?: Dialect;
}): Promise<{ ok: boolean; text: string; keySlot?: number; quotaExceeded?: boolean; quota?: AiQuotaPayload }> {
  const dialect = params.dialect || 'sorani';
  return postJsonResilient(
    '/api/ai/food-analyze',
    {
      imageBase64: params.imageBase64 || '',
      mimeType: params.mimeType || 'image/jpeg',
      description: params.description || '',
      dialect,
    },
    dialect,
    'food_analyze'
  );
}

export async function analyzeFoodImageKurdish(
  base64Data: string,
  mimeType: string,
  extraNote?: string,
  dialect: Dialect = 'sorani'
): Promise<{ ok: boolean; text: string; keySlot?: number }> {
  return analyzeFoodKurdish({
    imageBase64: base64Data,
    mimeType,
    description: extraNote,
    dialect,
  });
}

export async function verifyWorkoutFormAi(params: {
  exerciseId: string;
  exerciseTitleKu: string;
  imageBase64?: string;
  mimeType?: string;
  telemetry: {
    reps: number;
    rejectedHalfReps: number;
    primaryAngleDeg: number | null;
    secondaryAngleDeg: number | null;
    phase: string;
    trackingActive: boolean;
    strictMode: boolean;
    age: number;
    fitnessLevel: string;
    goal: string;
  };
  dialect?: Dialect;
}): Promise<{ ok: boolean; analysis?: WorkoutFormAiResult; errorText?: string; keySlot?: number }> {
  const dialect = params.dialect || 'sorani';
  const res = await postJsonResilient(
    '/api/ai/workout-form-check',
    {
      exerciseId: params.exerciseId,
      exerciseTitleKu: params.exerciseTitleKu,
      imageBase64: params.imageBase64 || '',
      mimeType: params.mimeType || 'image/jpeg',
      telemetry: params.telemetry,
      dialect,
    },
    dialect,
    'workout_ai'
  );

  if (!res.ok || !res.analysis) {
    return { ok: false, errorText: res.text };
  }
  return { ok: true, analysis: res.analysis, keySlot: res.keySlot };
}

export async function summarizeWorkoutSessionAi(params: {
  exerciseId: string;
  exerciseTitleKu: string;
  reps: number;
  rejectedHalfReps: number;
  durationSec: number;
  accuracyPct: number;
  strictMode: boolean;
  cameraUsed: boolean;
  avgDepthAngleDeg: number | null;
  age: number;
  fitnessLevel: string;
  dialect?: Dialect;
}): Promise<{ ok: boolean; summary?: WorkoutSummaryAiResult; errorText?: string; keySlot?: number }> {
  const dialect = params.dialect || 'sorani';
  const res = await postJsonResilient(
    '/api/ai/workout-summary',
    {
      ...params,
      dialect,
    },
    dialect,
    'workout_ai'
  );

  if (!res.ok || !res.summary) {
    return { ok: false, errorText: res.text };
  }
  return { ok: true, summary: res.summary, keySlot: res.keySlot };
}

export async function askDrillSergeantKurdish(params: {
  prompt: string;
  telemetry: {
    distanceKm: number;
    durationMin: number;
    avgHr: number;
    maxHr: number;
    willpowerScore: number;
    unbrokenStreak: number;
    breakingPoints: number;
    complaintsCount: number;
    sleepHours: number;
    excuseCount: number;
  };
  dialect?: Dialect;
}): Promise<{ ok: boolean; text: string; keySlot?: number; quotaExceeded?: boolean; quota?: AiQuotaPayload }> {
  const dialect = params.dialect || 'sorani';
  return postJsonResilient(
    '/api/ai/drill-sergeant',
    {
      prompt: params.prompt,
      telemetry: params.telemetry,
      dialect,
    },
    dialect,
    'drill_sergeant'
  );
}

export async function askMotivationSupportKurdish(params: {
  prompt: string;
  history?: AiChatTurn[];
  userContext?: {
    displayName?: string;
    moodTag?: string;
    age?: number;
    streakDays?: number;
  };
  dialect?: Dialect;
}): Promise<{ ok: boolean; text: string; keySlot?: number; quotaExceeded?: boolean; quota?: AiQuotaPayload }> {
  const dialect = params.dialect || 'sorani';
  return postJsonResilient(
    '/api/ai/motivation-support',
    {
      prompt: params.prompt,
      history: params.history || [],
      userContext: params.userContext || {},
      dialect,
    },
    dialect,
    'motivation_help'
  );
}

