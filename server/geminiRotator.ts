import process from 'node:process';
import { GoogleGenAI } from '@google/genai';

export interface KeySlotEntry {
  slotIndex: number;
  apiKey: string;
}

export interface RotationResult<T> {
  data: T;
  keySlot: number;
  model: string;
  attempts: number;
}

export class AllGeminiKeysFailedError extends Error {
  public readonly attempts: number;
  public readonly allRateLimited: boolean;
  public readonly allOverloaded: boolean;
  public readonly lastStatusCode: number;

  constructor(
    message: string,
    attempts: number,
    allRateLimited: boolean,
    lastStatusCode: number,
    allOverloaded = false
  ) {
    super(message);
    this.name = 'AllGeminiKeysFailedError';
    this.attempts = attempts;
    this.allRateLimited = allRateLimited;
    this.allOverloaded = allOverloaded;
    this.lastStatusCode = lastStatusCode;
  }
}

let roundRobinCursor = 0;
let requestCounter = 0;
const MODEL_OVERLOAD_COOLDOWN_MS = 60_000;
const modelCooldownUntil = new Map<string, number>();

export function loadConfiguredKeyEntries(): KeySlotEntry[] {
  const entries: KeySlotEntry[] = [];
  const seenKeys = new Set<string>();
  for (let slot = 1; slot <= 5; slot++) {
    const val = process.env[`GEMINI_API_KEY_${slot}`];
    if (typeof val === 'string' && val.trim().length > 0) {
      const trimmed = val.trim();
      if (!seenKeys.has(trimmed)) {
        seenKeys.add(trimmed);
        entries.push({ slotIndex: slot, apiKey: trimmed });
      }
    }
  }

  const singleKey = process.env.GEMINI_API_KEY;
  if (typeof singleKey === 'string' && singleKey.trim().length > 0) {
    const trimmed = singleKey.trim();
    if (!seenKeys.has(trimmed)) {
      seenKeys.add(trimmed);
      entries.push({ slotIndex: entries.length === 0 ? 1 : entries.length + 1, apiKey: trimmed });
    }
  }

  return entries;
}

export function getConfiguredKeySlots(): number[] {
  return loadConfiguredKeyEntries().map((entry) => entry.slotIndex);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeErrorSummary(err: unknown): {
  statusCode: number;
  isRateLimit: boolean;
  reason: string;
} {
  let statusCode = 502;
  let rawMessage = 'Upstream API error';

  if (typeof err === 'object' && err !== null) {
    const rec = err as { status?: unknown; code?: unknown; message?: unknown };
    if (typeof rec.status === 'number') {
      statusCode = rec.status;
    } else if (typeof rec.code === 'number') {
      statusCode = rec.code;
    }
    if (typeof rec.message === 'string') {
      rawMessage = rec.message;
    }
  } else if (err instanceof Error) {
    rawMessage = err.message;
  }

  const lower = rawMessage.toLowerCase();
  const isRateLimit =
    statusCode === 429 ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota');

  if (isRateLimit) {
    statusCode = 429;
  } else if (
    statusCode === 503 ||
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    statusCode = 503;
  } else if (statusCode === 504 || lower.includes('timeout')) {
    statusCode = 504;
  } else if (statusCode === 500 || lower.includes('internal')) {
    statusCode = 500;
  } else if (lower.includes('404') || lower.includes('not_found')) {
    statusCode = 404;
  } else if (lower.includes('403') || lower.includes('permission_denied')) {
    statusCode = 403;
  } else if (lower.includes('401') || lower.includes('unauthenticated')) {
    statusCode = 401;
  } else if (lower.includes('400') || lower.includes('api_key_invalid')) {
    statusCode = 400;
  }

  const reason = isRateLimit
    ? 'rate_limited_429'
    : statusCode === 503
    ? 'model_unavailable_503'
    : statusCode === 504
    ? 'upstream_timeout_504'
    : statusCode === 404
    ? 'model_not_found_404'
    : statusCode === 401 || statusCode === 403
    ? `auth_error_${statusCode}`
    : statusCode === 400
    ? 'bad_request_400'
    : `upstream_error_${statusCode}`;

  return { statusCode, isRateLimit, reason };
}

function orderModelsByAvailability(models: readonly string[]): string[] {
  const now = Date.now();
  const ready: string[] = [];
  const cooled: string[] = [];
  for (const model of models) {
    const until = modelCooldownUntil.get(model) || 0;
    if (until > now) {
      cooled.push(model);
    } else {
      if (until > 0) modelCooldownUntil.delete(model);
      ready.push(model);
    }
  }
  return ready.length > 0 ? [...ready, ...cooled] : [...models];
}

async function runWithTimeout<T>(fn: () => Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        const timeoutErr = new Error('Upstream request timeout');
        (timeoutErr as Error & { status?: number }).status = 504;
        reject(timeoutErr);
      }
    }, timeoutMs);

    fn().then(
      (val) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      },
      (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      }
    );
  });
}

export async function executeWithModelAndKeyRotation<T>(
  models: readonly string[],
  operation: (ai: GoogleGenAI, model: string, keySlot: number) => Promise<T>
): Promise<RotationResult<T>> {
  const entries = loadConfiguredKeyEntries();
  if (entries.length === 0) {
    throw new AllGeminiKeysFailedError(
      'No server-side Gemini API keys are configured in environment variables.',
      0,
      false,
      503
    );
  }

  requestCounter += 1;
  const reqId = requestCounter;
  const startPos = roundRobinCursor % entries.length;
  roundRobinCursor = (startPos + 1) % entries.length;

  const orderedModels = orderModelsByAvailability(models);
  let totalKeyFailures = 0;
  let rateLimitFailures = 0;
  let overloadFailures = 0;
  let lastStatusCode = 502;
  let totalAttempts = 0;

  for (let mIdx = 0; mIdx < orderedModels.length; mIdx++) {
    const model = orderedModels[mIdx];
    const maxPasses = mIdx === orderedModels.length - 1 ? 2 : 1;

    for (let pass = 0; pass < maxPasses; pass++) {
      if (pass > 0) {
        await sleep(500 * pass);
      }

      let modelOverloadedOnAllKeys = true;

      for (let offset = 0; offset < entries.length; offset++) {
        const pos = (startPos + offset) % entries.length;
        const entry = entries[pos];
        totalAttempts += 1;

        console.info(
          `[GeminiRotator] Req #${reqId} using key index #${entry.slotIndex} (model: ${model}, attempt ${offset + 1}/${entries.length})`
        );

        try {
          const ai = new GoogleGenAI({
            apiKey: entry.apiKey,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          });

          const data = await runWithTimeout(
            () => operation(ai, model, entry.slotIndex),
            35_000
          );

          if (offset > 0) {
            roundRobinCursor = (pos + 1) % entries.length;
          }
          modelCooldownUntil.delete(model);

          console.info(
            `[GeminiRotator] Req #${reqId} succeeded on key index #${entry.slotIndex} (${model})`
          );

          return {
            data,
            keySlot: entry.slotIndex,
            model,
            attempts: totalAttempts,
          };
        } catch (err) {
          const summary = sanitizeErrorSummary(err);
          lastStatusCode = summary.statusCode;
          totalKeyFailures += 1;
          if (summary.isRateLimit) {
            rateLimitFailures += 1;
            modelOverloadedOnAllKeys = false;
          } else if (
            summary.statusCode === 503 ||
            summary.statusCode === 504 ||
            summary.statusCode === 500
          ) {
            overloadFailures += 1;
          } else {
            modelOverloadedOnAllKeys = false;
          }

          console.info(
            `[GeminiRotator] Req #${reqId} key index #${entry.slotIndex} switched/retrying (${model}: ${summary.reason})`
          );

          // Do not burn remaining models on auth/bad-request errors unless rate-limited or overloaded
          if (
            summary.statusCode === 400 ||
            summary.statusCode === 401 ||
            summary.statusCode === 403
          ) {
            modelOverloadedOnAllKeys = false;
          }
        }
      }

      if (modelOverloadedOnAllKeys && orderedModels.length > 1) {
        modelCooldownUntil.set(model, Date.now() + MODEL_OVERLOAD_COOLDOWN_MS);
      }

      // Only retry a second pass on the last model when the failure was transient overload/5xx
      if (
        lastStatusCode !== 503 &&
        lastStatusCode !== 504 &&
        lastStatusCode !== 500
      ) {
        break;
      }
    }
  }

  console.info(
    `[GeminiRotator] Req #${reqId} exhausted ${entries.length} configured key(s) (last status: ${lastStatusCode}).`
  );

  throw new AllGeminiKeysFailedError(
    `All ${entries.length} configured API key(s) could not complete the request.`,
    entries.length,
    totalKeyFailures > 0 && rateLimitFailures === totalKeyFailures,
    lastStatusCode,
    totalKeyFailures > 0 && overloadFailures === totalKeyFailures
  );
}

export async function executeWithKeyRotation<T>(
  operation: (ai: GoogleGenAI, keySlot: number) => Promise<T>
): Promise<RotationResult<T>> {
  return executeWithModelAndKeyRotation(['gemini-4-hydrogen', 'gemini-3.5-flash-lite'], (ai, _model, keySlot) =>
    operation(ai, keySlot)
  );
}
