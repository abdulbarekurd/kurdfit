export type AiFeatureKey =
  | 'ai_assistant'
  | 'food_analyze'
  | 'motivation_help'
  | 'drill_sergeant'
  | 'workout_ai';

export const FREE_LIFETIME_AI_LIMIT = 5;
export const PRO_DAILY_AI_LIMIT = 30;
export const DAILY_AI_LIMIT = PRO_DAILY_AI_LIMIT;

export type AiQuotaCounts = Record<AiFeatureKey, number>;

export const AI_FEATURE_LABELS_KU: Record<AiFeatureKey, { sorani: string; badini: string }> = {
  ai_assistant: { sorani: 'یارمەتیدەری تۆ', badini: 'هاریکارێ تە' },
  food_analyze: { sorani: 'شیکەرەوەی خواردن', badini: 'شیکەرێ خوارنێ' },
  motivation_help: { sorani: 'AIی هاندان و یارمەتی', badini: 'AIیا هاندان و هاریکاریێ' },
  drill_sergeant: { sorani: 'ڕاهێنەری سەربازی AI', badini: 'ڕاهێنەرێ سەربازی AI' },
  workout_ai: { sorani: 'پشکنەری فۆرمی کامێرا', badini: 'پشکنەرێ فۆرمێ کامێرایێ' },
};

export function createEmptyAiQuotas(): AiQuotaCounts {
  return {
    ai_assistant: 0,
    food_analyze: 0,
    motivation_help: 0,
    drill_sergeant: 0,
    workout_ai: 0,
  };
}

export function getTodayQuotaDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDailyStorageKey(uid: string): string {
  return `kurdfit_ai_quotas_v1_${uid || 'guest'}_${getTodayQuotaDateKey()}`;
}

function getLifetimeFreeStorageKey(uid: string): string {
  return `kurdfit_ai_lifetime_free_v1_${uid || 'guest'}`;
}

export function loadLocalAiQuotas(uid: string): AiQuotaCounts {
  const defaults = createEmptyAiQuotas();
  try {
    const raw = localStorage.getItem(getDailyStorageKey(uid));
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AiQuotaCounts>;
    return {
      ai_assistant: Math.max(0, Math.min(PRO_DAILY_AI_LIMIT, Number(parsed.ai_assistant) || 0)),
      food_analyze: Math.max(0, Math.min(PRO_DAILY_AI_LIMIT, Number(parsed.food_analyze) || 0)),
      motivation_help: Math.max(0, Math.min(PRO_DAILY_AI_LIMIT, Number(parsed.motivation_help) || 0)),
      drill_sergeant: Math.max(0, Math.min(PRO_DAILY_AI_LIMIT, Number(parsed.drill_sergeant) || 0)),
      workout_ai: Math.max(0, Math.min(PRO_DAILY_AI_LIMIT, Number(parsed.workout_ai) || 0)),
    };
  } catch {
    return defaults;
  }
}

export function saveLocalAiQuotas(uid: string, counts: AiQuotaCounts): void {
  try {
    localStorage.setItem(getDailyStorageKey(uid), JSON.stringify(counts));
  } catch {
    // ignore storage quota errors
  }
}

export function mergeAiQuotas(a: Partial<AiQuotaCounts>, b: Partial<AiQuotaCounts>): AiQuotaCounts {
  return {
    ai_assistant: Math.min(PRO_DAILY_AI_LIMIT, Math.max(a.ai_assistant || 0, b.ai_assistant || 0)),
    food_analyze: Math.min(PRO_DAILY_AI_LIMIT, Math.max(a.food_analyze || 0, b.food_analyze || 0)),
    motivation_help: Math.min(PRO_DAILY_AI_LIMIT, Math.max(a.motivation_help || 0, b.motivation_help || 0)),
    drill_sergeant: Math.min(PRO_DAILY_AI_LIMIT, Math.max(a.drill_sergeant || 0, b.drill_sergeant || 0)),
    workout_ai: Math.min(PRO_DAILY_AI_LIMIT, Math.max(a.workout_ai || 0, b.workout_ai || 0)),
  };
}

export function loadLocalLifetimeFreeAiUsed(uid: string): number {
  const targetUid = uid || 'guest';
  try {
    const primary = Number(localStorage.getItem(getLifetimeFreeStorageKey(targetUid)) || '0') || 0;
    const legacyGuest =
      targetUid === 'guest'
        ? Number(localStorage.getItem('zindoofit_free_chats') || '0') || 0
        : 0;
    return Math.max(0, Math.round(Math.max(primary, legacyGuest)));
  } catch {
    return 0;
  }
}

export function saveLocalLifetimeFreeAiUsed(uid: string, count: number): void {
  const targetUid = uid || 'guest';
  const safeCount = Math.max(0, Math.round(count));
  try {
    localStorage.setItem(getLifetimeFreeStorageKey(targetUid), String(safeCount));
    if (targetUid === 'guest') {
      localStorage.setItem('zindoofit_free_chats', String(safeCount));
    }
  } catch {
    // ignore storage quota errors
  }
}

let activeQuotaUid = 'guest';
let activeQuotaIsPro = false;
let activeProfileFreeUsed = 0;

const dailyListeners = new Set<(featureKey: AiFeatureKey, used: number) => void>();
const lifetimeListeners = new Set<(used: number) => void>();

export function setActiveQuotaUserUid(uid: string): void {
  activeQuotaUid = uid || 'guest';
}

export function setActiveQuotaContext(params: {
  uid?: string;
  isPro: boolean;
  profileFreeUsed?: number;
}): void {
  const nextUid = params.uid || 'guest';
  activeQuotaUid = nextUid;
  activeQuotaIsPro = Boolean(params.isPro);
  if (typeof params.profileFreeUsed === 'number' && Number.isFinite(params.profileFreeUsed)) {
    const merged = Math.max(
      loadLocalLifetimeFreeAiUsed(nextUid),
      Math.max(0, Math.round(params.profileFreeUsed))
    );
    activeProfileFreeUsed = merged;
    saveLocalLifetimeFreeAiUsed(nextUid, merged);
  }
}

export function getActiveQuotaUserUid(): string {
  return activeQuotaUid;
}

export function getActiveQuotaIsPro(): boolean {
  return activeQuotaIsPro;
}

export function subscribeAiQuotaUsage(
  cb: (featureKey: AiFeatureKey, used: number) => void
): () => void {
  dailyListeners.add(cb);
  return () => {
    dailyListeners.delete(cb);
  };
}

export function subscribeLifetimeFreeAiUsage(cb: (used: number) => void): () => void {
  lifetimeListeners.add(cb);
  return () => {
    lifetimeListeners.delete(cb);
  };
}

export function getRemainingAiQuota(uid: string, featureKey: AiFeatureKey): number {
  const counts = loadLocalAiQuotas(uid || activeQuotaUid);
  return Math.max(0, PRO_DAILY_AI_LIMIT - (counts[featureKey] || 0));
}

export function getUsedAiQuota(uid: string, featureKey: AiFeatureKey): number {
  const counts = loadLocalAiQuotas(uid || activeQuotaUid);
  return Math.min(PRO_DAILY_AI_LIMIT, counts[featureKey] || 0);
}

export function getLifetimeFreeAiUsed(uid?: string): number {
  const targetUid = uid || activeQuotaUid || 'guest';
  const localUsed = loadLocalLifetimeFreeAiUsed(targetUid);
  if (targetUid === activeQuotaUid) {
    return Math.max(localUsed, activeProfileFreeUsed);
  }
  return localUsed;
}

export function getRemainingFreeLifetimeAiQuota(uid?: string): number {
  return Math.max(0, FREE_LIFETIME_AI_LIMIT - getLifetimeFreeAiUsed(uid));
}

export function recordAiQuotaUsed(featureKey: AiFeatureKey, serverUsed?: number): number {
  const uid = activeQuotaUid || 'guest';
  const current = loadLocalAiQuotas(uid);
  const nextCount =
    typeof serverUsed === 'number'
      ? Math.max(current[featureKey], Math.min(PRO_DAILY_AI_LIMIT, Math.round(serverUsed)))
      : Math.min(PRO_DAILY_AI_LIMIT, current[featureKey] + 1);
  const nextMap: AiQuotaCounts = {
    ...current,
    [featureKey]: nextCount,
  };
  saveLocalAiQuotas(uid, nextMap);
  for (const cb of dailyListeners) {
    try {
      cb(featureKey, nextCount);
    } catch {
      // ignore listener errors
    }
  }
  return nextCount;
}

export function recordLifetimeFreeAiUsed(serverUsed?: number): number {
  const uid = activeQuotaUid || 'guest';
  const current = getLifetimeFreeAiUsed(uid);
  const nextCount =
    typeof serverUsed === 'number'
      ? Math.max(current, Math.round(serverUsed))
      : current + 1;
  activeProfileFreeUsed = nextCount;
  saveLocalLifetimeFreeAiUsed(uid, nextCount);
  for (const cb of lifetimeListeners) {
    try {
      cb(nextCount);
    } catch {
      // ignore listener errors
    }
  }
  return nextCount;
}
