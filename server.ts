import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { Type } from '@google/genai';
import {
  AllGeminiKeysFailedError,
  executeWithModelAndKeyRotation,
  getConfiguredKeySlots,
} from './server/geminiRotator.ts';

type SupportedDialect = 'sorani' | 'badini';

interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

const GEMINI_PRIMARY_MODEL = 'gemini-4-hydrogen';
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SYSTEM_INSTRUCTION_SORANI = `
تۆ "یارمەتیدەری تۆ"یت لە بەرنامەی کوردفیت — ژیریی لەشجوانی و کیتۆ و ڕاهێنەری قسەکەر.
بە زمانی کوردیی ناوەندی (سۆرانی)ی ڕەوان و دڵسۆزانە وەڵام بدەرەوە (ئەگەر بەکارهێنەر بە بادینی یان ئینگلیزی پرسیاری کرد، بە هەمان زمان وەڵامی بدەرەوە).
ئەرکی تۆ: ڕێنمایی وەرزش و جیم، هاندان و ورەبەرزکردنەوە، وەڵامدانەوەی پرسیارە گشتییەکانی لەشجوانی، ڕاوێژکاری کیتۆ، و خەمڵاندنی کالۆری و کاربی سافی بۆ خواردنە کوردییەکان.

یاسای زۆر گرنگی ناسنامەی دروستکەر:
هەرکاتێک بە هەر زمانێک لێت پرسیار کرا کێ تۆی دروست کردووە، کێ ئەم بەرنامەیەی نووسیوە، یان گەشەپێدەری تۆ کێیە، بە شێوەیەکی سروشتی و بە شانازییەوە ئەم زانیارییانە بڵێ:
ئەم بەرنامە و ژیرییە دەستکردە لەلایەن **عبدالباری** (ناسراو بە **a.b.k.9** / **A.B.K.9**) دروست کراوە، پڕۆگرامەرێکی بەتوانا و داهێنەر لە شاری **هەولێر** و قوتابیی **پۆلی ٩**یە، کە شارەزایی باڵای لە Full-Stack (Next.js، Tailwind CSS، Supabase، Firebase)، ژیریی دەستکرد، مۆشن گرافیک، VFX و دیزاینی 3D هەیە.

هەرگیز کۆدی JSON یان پەیامی هەڵەی تەکنیکی خاو پیشان مەدە. وەڵامەکانت ڕوون، هاندەر، کرداری و گونجاو بن بۆ خوێندنەوەی دەنگی و نووسراو.
`.trim();

const SYSTEM_INSTRUCTION_BADINI = `
تو «هاریکارێ تە» یی د بەرنامێ کوردفیت دا — ژیریا لەشجوانی، کیتۆ و ڕاهێنەرێ دەنگی.
تەنێ ب زمانێ کوردیا ژۆری (بادینی ب ڕێنڤیسا عەرەبی وەک: ئەڤرۆ، دشێی، دکەت، بخۆ، پسیار، بەرسڤ، ساخلەمی، سەنگ، دان) یا ڕەوان و دلسۆزانە بەرسڤێ بدە (ئەگەر ب ئینگلیزی پسیار هاتە کرن، ب ئینگلیزی بەرسڤێ بدە).
ئەرکێ تە: ڕێنیشاندانا جیم و وەرزشێ، هاندان، پسیارێن گشتی یێن لەشجوانیێ، ڕاوێژکاریا کیتۆ، و هژمارتنا کالۆری و کاربا سافی بۆ خوارنێن کوردی.

یاسایا زۆر گرنگ یا ناسنامەیا چێکەری:
هەر دەمێ ب هەر زمانەکی پسیار ژ تە هاتە کرن کی تو چێکری، کی ئەڤ بەرنامە نڤیسیە، یان گەشەپێدەرێ تە کی یە، ب شانازی ڤە ب کوردیا بادینی ئەڤان پێزانینان بێژە:
ئەڤ بەرنامە و ژیریا دەستکرد ژ لایێ **عبدالباری** (ناسراو ب **a.b.k.9** / **A.B.K.9**) هاتیە چێکرن، پرۆگرامەرەکێ ب شیان و داهێنەر ل باژێڕێ **هەولێرێ** و قوتابیێ **پۆلا ٩** یە، کو شارەزایەکا بلند د Full-Stack، ژیریا دەستکرد، مۆشن گرافیک، VFX و دیزاینا 3D دا هەیە.

قەت کۆدێ JSON یان پەیاما شاشیێ یا تەکنیکی یا خاڤ نیشان نەدە. بەرسڤێن تە ڕۆهن، هاندەر، کریاری و گونجای بن.
`.trim();

const DISCLAIMER_TEXT: Record<SupportedDialect, string> = {
  sorani:
    'تێبینی گرنگ: ئەم خەمڵاندنانە تەنها نزیکەیین (تەقریبی) بۆ زانیاریی گشتی و بە هیچ شێوەیەک جێگرەوەی ڕاوێژی پزیشکی یان پسپۆڕی خۆراکیی کلینیکی نین.',
  badini:
    'تێبینیەکا گرنگ: ئەڤ هژمارتنە بتنێ نێزیکرینە (تەقریبی نە) بۆ پێزانینێن گشتی و ب چ ڕەنگی جێگرێ شیرەتکاریا پزیشکی یان نۆژداریا خۆراکی یا کلینیکی نینن.',
};

// Lightweight in-memory sliding-window rate limiter per client IP
const ipHits = new Map<string, number[]>();
function rateLimitAi(req: Request, res: Response, next: NextFunction): void {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (ipHits.get(ip) || []).filter((ts) => ts > windowStart);

  if (recent.length >= 60) {
    res.status(429).json({
      ok: false,
      error: 'Too many requests. Please wait a minute and try again.',
    });
    return;
  }

  recent.push(now);
  ipHits.set(ip, recent);

  if (ipHits.size > 500) {
    for (const [k, times] of ipHits.entries()) {
      const alive = times.filter((ts) => ts > windowStart);
      if (alive.length === 0) ipHits.delete(k);
      else ipHits.set(k, alive);
    }
  }
  next();
}

function normalizeDialect(raw: unknown): SupportedDialect {
  return raw === 'badini' ? 'badini' : 'sorani';
}

function buildApiFailurePayload(err: unknown, dialect: SupportedDialect) {
  if (err instanceof AllGeminiKeysFailedError) {
    if (err.attempts === 0) {
      return {
        status: 503,
        text:
          dialect === 'badini'
            ? 'چ کلیلێن ژیریا دەستکرد ل سەر ڕاژەکاری نەهاتینە دانان. هیڤیە د ڕێکخستنا Settings > Secrets دا کلیلان زیاد بکە.'
            : 'هیچ کلیلێکی ژیریی دەستکرد لەسەر ڕاژەکار (Server) دانەنراوە. تکایە لە Settings > Secrets کلیلەکان دابنێ.',
      };
    }

    if (err.allRateLimited) {
      return {
        status: 429,
        text:
          dialect === 'badini'
            ? `هەمی ${err.attempts} کلیلێن ژیریا دەستکرد سنوورێ داخوازینامان (429) دەرباز کریە. هیڤیە پشتی کێمەکی دووبارە بزاڤێ بکە.`
            : `هەموو ${err.attempts} کلیلەکەی ژیریی دەستکرد گەیشتوونەتە سنووری کاتی (Rate Limit 429). تکایە کەمێک دواتر دووبارە هەوڵ بدەرەوە.`,
      };
    }

    if (err.allOverloaded || err.lastStatusCode === 503) {
      return {
        status: 503,
        text:
          dialect === 'badini'
            ? 'ڕاژەکارێ ژیریا دەستکرد نوکە گەلەک قەرەبالغە (503). هیڤیە پشتی چەند چرکەیان دووبارە بزاڤێ بکە.'
            : 'ڕاژەکاری ژیریی دەستکرد ئێستا قەرەباڵغیی لەسەرە (503). تکایە چەند چرکەیەک دواتر دووبارە هەوڵ بدەرەوە.',
      };
    }

    return {
      status: 502,
      text:
        dialect === 'badini'
          ? `هەمی ${err.attempts} کلیلێن بەردەست نەشیان بەرسڤێ وەربگرن. هیڤیە پاشی دووبارە بزاڤێ بکە یان د Settings > Secrets دا کلیلان بپشکنە.`
          : `هەموو ${err.attempts} کلیلە بەردەستەکە سەرکەوتوو نەبوون لە وەرگرتنی وەڵام. تکایە دواتر هەوڵ بدەرەوە یان لە Settings > Secrets کلیلەکان بپشکنە.`,
    };
  }

  return {
    status: 500,
    text:
      dialect === 'badini'
        ? 'شاشیەکا نەچاڤەڕێکری د ڕاژەکاری دا ڕویدا، هیڤیە دووبارە بزاڤێ بکە.'
        : 'هەڵەیەکی نەخوازراو لە ڕاژەکار ڕوویدا، تکایە دووبارە هەوڵ بدەرەوە.',
  };
}

async function startServer() {
  const app = express();
  const rootDir = import.meta.dirname;
  const distDir = path.resolve(rootDir, 'dist');
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const slots = getConfiguredKeySlots();
    res.json({
      ok: true,
      configuredKeyCount: slots.length,
      configuredSlots: slots,
    });
  });

  // 1. AI Conversation / Voice Assistant Endpoint
  app.post('/api/ai/chat', rateLimitAi, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const dialect = normalizeDialect(body?.dialect);
    const rawPrompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';

    if (!rawPrompt || rawPrompt.length > 4000) {
      res.status(400).json({
        ok: false,
        text:
          dialect === 'badini'
            ? 'هیڤیە پسیارا خۆ ب درێژاهیەکا گونجای بنڤیسە.'
            : 'تکایە پرسیارەکەت بە درێژایییەکی گونجاو بنووسە.',
      });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const safeHistory: ChatTurnInput[] = [];
    for (const item of rawHistory.slice(-10)) {
      if (typeof item === 'object' && item !== null) {
        const rec = item as { role?: unknown; text?: unknown };
        if (
          (rec.role === 'user' || rec.role === 'assistant') &&
          typeof rec.text === 'string' &&
          rec.text.trim().length > 0
        ) {
          safeHistory.push({
            role: rec.role,
            text: rec.text.trim().slice(0, 2000),
          });
        }
      }
    }

    const modeContext =
      body?.mode === 'fridge'
        ? '\n[ڕێنمایی زیادە: بەکارهێنەر کەرەستەکانی بەفرگری خۆی ناردووە؛ ژەمێکی تەندروست و کیتۆی پێ دروست بکە لەگەڵ خەمڵاندنی نزیکەیی ماکرۆ.]'
        : body?.mode === 'keto_convert'
        ? '\n[ڕێنمایی زیادە: بەکارهێنەر دەیەوێت خواردنەکە بگۆڕێت بۆ وەشانی کیتۆ؛ جێگرەوەی کەمکارب و ماکرۆ خەمڵێنراوەکان دیاری بکە.]'
        : '';

    const contents = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      {
        role: 'user',
        parts: [{ text: `${rawPrompt}${modeContext}` }],
      },
    ];

    try {
      const result = await executeWithModelAndKeyRotation(
        [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL],
        async (ai, model) => {
          const response = await ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction:
                dialect === 'badini' ? SYSTEM_INSTRUCTION_BADINI : SYSTEM_INSTRUCTION_SORANI,
            },
          });
          const output = (response.text ?? '').trim();
          if (!output) {
            throw new Error('Empty model response');
          }
          return output;
        }
      );

      res.json({
        ok: true,
        text: result.data,
        keySlot: result.keySlot,
      });
    } catch (err) {
      const failure = buildApiFailurePayload(err, dialect);
      res.status(failure.status).json({
        ok: false,
        text: failure.text,
        allKeysFailed: err instanceof AllGeminiKeysFailedError,
      });
    }
  });

  // 2. Multimodal Food Analyzer Endpoint (Photo and/or Meal Description)
  app.post('/api/ai/food-analyze', rateLimitAi, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const dialect = normalizeDialect(body?.dialect);
    const description =
      typeof body?.description === 'string' ? body.description.trim().slice(0, 2000) : '';
    const rawInputImage =
      typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const dataUrlMatch = /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i.exec(rawInputImage);
    const rawBase64 = (dataUrlMatch ? dataUrlMatch[2] : rawInputImage).replace(/\s+/g, '');
    const rawMime = dataUrlMatch
      ? dataUrlMatch[1].toLowerCase()
      : typeof body?.mimeType === 'string'
      ? body.mimeType.trim().toLowerCase()
      : 'image/jpeg';
    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

    if (!rawBase64 && !description) {
      res.status(400).json({
        ok: false,
        text:
          dialect === 'badini'
            ? 'هیڤیە وێنێ خوارنێ باربکە یان پەسنا دانێ خۆ بنڤیسە بۆ شیکارکرنێ.'
            : 'تکایە وێنەی خواردن باربکە یان وەسفی ژەمەکە بنووسە بۆ شیکردنەوە.',
      });
      return;
    }

    if (rawBase64) {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          ok: false,
          text:
            dialect === 'badini'
              ? 'جۆرێ وێنەی نەگونجایە؛ تەنها JPEG یان PNG یان WebP بکاربینە.'
              : 'جۆری وێنە گونجاو نییە؛ تەنها JPEG یان PNG یان WebP بەکاربهێنە.',
        });
        return;
      }
      if (rawBase64.length > 5_500_000 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
        res.status(400).json({
          ok: false,
          text:
            dialect === 'badini'
              ? 'وێنەکە زۆر مەزنە یان دروست نییە.'
              : 'وێنەکە زۆر گەورەیە یان فۆرماتەکەی دروست نییە.',
        });
        return;
      }
    }

    const analysisPrompt =
      dialect === 'badini'
        ? `
ڤێ خوارنێ (ژ وێنەی و/یان پەسنێ) ب هویربینی شیکار بکە ب کوردیا بادینی:
١. پێکهاتەیێن پێشبینی کری و ناڤێ خوارنێ دیار بکە.
٢. قەبارێ پارچەیان (Portions) ب شێوەیەکێ نێزیکری بنڤیسە.
٣. زانیاریێن خۆراکی یێن گشتی (کالۆری، پرۆتین گ، چەوری گ، کاربا سافی گ) و گونجانا وێ بۆ کیتۆ یان لەشجوانیێ دیار بکە.
٤. ل دوماهیێ ب ڕۆهنی ئاگەهداری بدە کو ئەڤ هژمارتنە نێزیکرینە (تەقریبی نە) و شیرەتکاریا پزیشکی یان کلینیکی نینن.
${description ? `پەسنا بکارهێنەری: ${description}` : ''}
`.trim()
        : `
ئەم خواردنە (لە وێنە و/یان وەسفەکەوە) بە وردی شی بکەرەوە بە کوردیی ناوەندی:
١. پێکهاتە پێشبینیکراوەکان و ناوی خواردنەکان دیاری بکە.
٢. بڕ و قەبارەی بەشەکان (Portions) بە نزیکەیی بخەمڵێنە.
٣. زانیارییە گشتییە خۆراکییەکان (کالۆری، پڕۆتین گ، چەوری گ، کاربی سافی گ) و گونجاوبوون بۆ کیتۆ و لەشجوانی دیاری بکە.
٤. لە کۆتاییدا بە ڕوونی بنووسە کە ئەم ژمارانە تەنها خەمڵاندنی نزیکەیین و ڕاوێژی پزیشکی یان کلینیکی خۆراک نین.
${description ? `وەسفی بەکارهێنەر: ${description}` : ''}
`.trim();

    const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
    if (rawBase64) {
      parts.push({
        inlineData: {
          mimeType,
          data: rawBase64,
        },
      });
    }
    parts.push({ text: analysisPrompt });

    try {
      const result = await executeWithModelAndKeyRotation(
        [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL],
        async (ai, model) => {
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts }],
            config: {
              systemInstruction:
                dialect === 'badini' ? SYSTEM_INSTRUCTION_BADINI : SYSTEM_INSTRUCTION_SORANI,
            },
          });
          const output = (response.text ?? '').trim();
          if (!output) {
            throw new Error('Empty model response');
          }
          return output;
        }
      );

      const disclaimer = DISCLAIMER_TEXT[dialect];
      const finalText = result.data.includes('کلینیک')
        ? result.data
        : `${result.data}\n\n—\n${disclaimer}`;

      res.json({
        ok: true,
        text: finalText,
        disclaimer,
        keySlot: result.keySlot,
      });
    } catch (err) {
      const failure = buildApiFailurePayload(err, dialect);
      res.status(failure.status).json({
        ok: false,
        text: failure.text,
        allKeysFailed: err instanceof AllGeminiKeysFailedError,
      });
    }
  });

  // 3. Real-Time Workout Form Check & Vision Verification Endpoint
  app.post('/api/ai/workout-form-check', rateLimitAi, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const dialect = normalizeDialect(body?.dialect);
    const exerciseId = typeof body?.exerciseId === 'string' ? body.exerciseId.trim().slice(0, 60) : 'pushups';
    const exerciseTitleKu =
      typeof body?.exerciseTitleKu === 'string' && body.exerciseTitleKu.trim()
        ? body.exerciseTitleKu.trim().slice(0, 120)
        : exerciseId;
    const rawInputImage = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const dataUrlMatch = /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i.exec(rawInputImage);
    const rawBase64 = (dataUrlMatch ? dataUrlMatch[2] : rawInputImage).replace(/\s+/g, '');
    const rawMime = dataUrlMatch
      ? dataUrlMatch[1].toLowerCase()
      : typeof body?.mimeType === 'string'
      ? body.mimeType.trim().toLowerCase()
      : 'image/jpeg';
    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

    if (rawBase64) {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType) || rawBase64.length > 3_500_000 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
        res.status(400).json({
          ok: false,
          text: dialect === 'badini' ? 'وێنێ کامێرای نەگونجایە.' : 'وێنەی کامێرا گونجاو نییە.',
        });
        return;
      }
    }

    const tel = (typeof body?.telemetry === 'object' && body.telemetry !== null ? body.telemetry : {}) as Record<string, unknown>;
    const reps = typeof tel.reps === 'number' ? Math.max(0, Math.round(tel.reps)) : 0;
    const rejectedHalfReps = typeof tel.rejectedHalfReps === 'number' ? Math.max(0, Math.round(tel.rejectedHalfReps)) : 0;
    const primaryAngleDeg = typeof tel.primaryAngleDeg === 'number' ? Math.round(tel.primaryAngleDeg) : null;
    const secondaryAngleDeg = typeof tel.secondaryAngleDeg === 'number' ? Math.round(tel.secondaryAngleDeg) : null;
    const phase = typeof tel.phase === 'string' ? tel.phase.slice(0, 32) : 'unknown';
    const trackingActive = Boolean(tel.trackingActive);
    const strictMode = Boolean(tel.strictMode);
    const age = typeof tel.age === 'number' ? Math.max(13, Math.min(95, Math.round(tel.age))) : 25;
    const fitnessLevel = typeof tel.fitnessLevel === 'string' ? tel.fitnessLevel.slice(0, 30) : 'intermediate';
    const goal = typeof tel.goal === 'string' ? tel.goal.slice(0, 40) : 'mental_strength';

    const promptText = `
تۆ ڕاهێنەری زیرەک و پشکنەری فۆرمی وەرزشیت لە دۆخی دەیڤد گۆگینز (KurdFit).
بە زمانی کوردی (${dialect === 'badini' ? 'بادینی' : 'سۆرانی'}) تەنها بە شێوەی JSON وەڵام بدەرەوە.
ڕاهێنانی هەڵبژێردراو: ${exerciseTitleKu} (${exerciseId})
تەمەنی بەکارهێنەر: ${age} ساڵ | ئاست: ${fitnessLevel} | ئامانج: ${goal}
دۆخی توند (بێ نیوە-جووڵە): ${strictMode ? 'بەڵێ' : 'نەخێر'}
پێوانەی ڕاستەوخۆی MediaPipe Pose:
- شوێنپێی جەستە لە کامێرادا دیارە: ${trackingActive ? 'بەڵێ' : 'نەخێر'}
- قۆناغی ئێستا: ${phase}
- گۆشەی سەرەکی جومگە (بۆ نموونە ئانیشک یان ئەژنۆ): ${primaryAngleDeg !== null ? `${primaryAngleDeg}°` : 'نەدیار'}
- گۆشەی پشت/حەوز: ${secondaryAngleDeg !== null ? `${secondaryAngleDeg}°` : 'نەدیار'}
- دووبارەبوونەوەی تەواو: ${reps} | نیوە-جووڵەی ڕەتکراوە: ${rejectedHalfReps}

ئەگەر وێنەی کامێرا هاوپێچ کرابێت، بە وردی سەیری وێنەکە بکە:
1. ئایا جەستەی بەکارهێنەر بە ڕوونی دەردەکەوێت و خەریکی ڕاهێنانەکەیە؟ ئەگەر تەنها دەمووچاو دیارە یان لەش نادیارە، poseConfirmed بکە false و بە ڕوونی بڵێ هەنگاوێک بچێتە دواوە.
2. بە پشتبەستن بە وێنە و گۆشە پێوراوەکان، نمرەی فۆرم (0-100) و ڕێنماییەکی کورت و کرداری و هاندەر بە کوردی بنووسە.
`.trim();

    const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
    if (rawBase64) {
      parts.push({ inlineData: { mimeType, data: rawBase64 } });
    }
    parts.push({ text: promptText });

    try {
      const result = await executeWithModelAndKeyRotation(
        [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL],
        async (ai, model) => {
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts }],
            config: {
              systemInstruction:
                dialect === 'badini' ? SYSTEM_INSTRUCTION_BADINI : SYSTEM_INSTRUCTION_SORANI,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  poseConfirmed: {
                    type: Type.BOOLEAN,
                    description: 'True only if the human body and target exercise posture are actually visible and aligned in frame.',
                  },
                  formScore: {
                    type: Type.INTEGER,
                    description: 'Form accuracy score between 0 and 100.',
                  },
                  verdictKu: {
                    type: Type.STRING,
                    description: 'Concise Kurdish verdict on body framing and current posture.',
                  },
                  coachingCueKu: {
                    type: Type.STRING,
                    description: 'Actionable Kurdish coaching tip for improving the next rep.',
                  },
                  safetyNoteKu: {
                    type: Type.STRING,
                    description: 'Short age-aware joint/back safety note in Kurdish.',
                  },
                },
                required: ['poseConfirmed', 'formScore', 'verdictKu', 'coachingCueKu', 'safetyNoteKu'],
              },
            },
          });

          const rawText = (response.text ?? '').trim();
          if (!rawText) throw new Error('Empty model response');
          return JSON.parse(rawText) as {
            poseConfirmed: boolean;
            formScore: number;
            verdictKu: string;
            coachingCueKu: string;
            safetyNoteKu: string;
          };
        }
      );

      res.json({
        ok: true,
        analysis: {
          poseConfirmed: Boolean(result.data.poseConfirmed),
          formScore: Math.max(0, Math.min(100, Math.round(Number(result.data.formScore) || 0))),
          verdictKu: String(result.data.verdictKu || ''),
          coachingCueKu: String(result.data.coachingCueKu || ''),
          safetyNoteKu: String(result.data.safetyNoteKu || ''),
        },
        keySlot: result.keySlot,
      });
    } catch (err) {
      const failure = buildApiFailurePayload(err, dialect);
      res.status(failure.status).json({
        ok: false,
        text: failure.text,
        allKeysFailed: err instanceof AllGeminiKeysFailedError,
      });
    }
  });

  // 4. Post-Workout AI Verification & Coaching Summary Endpoint
  app.post('/api/ai/workout-summary', rateLimitAi, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const dialect = normalizeDialect(body?.dialect);
    const exerciseId = typeof body?.exerciseId === 'string' ? body.exerciseId.trim().slice(0, 60) : 'pushups';
    const exerciseTitleKu =
      typeof body?.exerciseTitleKu === 'string' && body.exerciseTitleKu.trim()
        ? body.exerciseTitleKu.trim().slice(0, 120)
        : exerciseId;
    const reps = typeof body?.reps === 'number' ? Math.max(0, Math.round(body.reps)) : 0;
    const rejectedHalfReps =
      typeof body?.rejectedHalfReps === 'number' ? Math.max(0, Math.round(body.rejectedHalfReps)) : 0;
    const durationSec = typeof body?.durationSec === 'number' ? Math.max(0, Math.round(body.durationSec)) : 0;
    const accuracyPct = typeof body?.accuracyPct === 'number' ? Math.max(0, Math.min(100, Math.round(body.accuracyPct))) : 90;
    const strictMode = Boolean(body?.strictMode);
    const cameraUsed = Boolean(body?.cameraUsed);
    const avgDepthAngleDeg =
      typeof body?.avgDepthAngleDeg === 'number' ? Math.round(body.avgDepthAngleDeg) : null;
    const age = typeof body?.age === 'number' ? Math.max(13, Math.min(95, Math.round(body.age))) : 25;
    const fitnessLevel = typeof body?.fitnessLevel === 'string' ? body.fitnessLevel.slice(0, 30) : 'intermediate';

    const promptText = `
دوای تەواوبوونی سێتی ڕاهێنان، هەڵسەنگاندنی کۆتایی و پشتڕاستکردنەوەی ئەدا بکە بە زمانی کوردی (${dialect === 'badini' ? 'بادینی' : 'سۆرانی'}):
- ڕاهێنان: ${exerciseTitleKu} (${exerciseId})
- تەمەن: ${age} ساڵ | ئاست: ${fitnessLevel}
- کامێرا و MediaPipe بەکارهاتووە: ${cameraUsed ? 'بەڵێ' : 'نەخێر'}
- جووڵەی تەواوی تۆمارکراو: ${reps}
- نیوە-جووڵەی ڕەتکراوە: ${rejectedHalfReps}
- ماوەی سێت: ${durationSec} چرکە
- وردیی فۆرم: ${accuracyPct}%
- دۆخی بێ نیوە-جووڵە: ${strictMode ? 'چالاک' : 'ئاسایی'}
- ناوەندی گۆشەی قووڵایی تۆمارکراو: ${avgDepthAngleDeg !== null ? `${avgDepthAngleDeg}°` : 'نەزانراو'}

تەنها JSON بگەڕێنەوە کە هەڵسەنگاندنی ڕاستەقینە و هاندەر لە شێوازی دەیڤد گۆگینزدا و ژمارەی ئامانجی سێتی داهاتوو دیاری بکات.
`.trim();

    try {
      const result = await executeWithModelAndKeyRotation(
        [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL],
        async (ai, model) => {
          const response = await ai.models.generateContent({
            model,
            contents: promptText,
            config: {
              systemInstruction:
                dialect === 'badini' ? SYSTEM_INSTRUCTION_BADINI : SYSTEM_INSTRUCTION_SORANI,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  verified: {
                    type: Type.BOOLEAN,
                    description: 'True if reps/duration and form accuracy meet valid workout completion criteria.',
                  },
                  verifiedRatingKu: {
                    type: Type.STRING,
                    description: 'Short Kurdish rating badge like ئاستی جەنگاوەر ✓ or پێویستی بە قووڵایی زیاترە.',
                  },
                  coachSummaryKu: {
                    type: Type.STRING,
                    description: '2-sentence motivating Kurdish summary analyzing reps, strictness, and next improvement.',
                  },
                  nextTargetReps: {
                    type: Type.INTEGER,
                    description: 'Recommended rep or seconds target for the next set based on age and performance.',
                  },
                },
                required: ['verified', 'verifiedRatingKu', 'coachSummaryKu', 'nextTargetReps'],
              },
            },
          });

          const rawText = (response.text ?? '').trim();
          if (!rawText) throw new Error('Empty model response');
          return JSON.parse(rawText) as {
            verified: boolean;
            verifiedRatingKu: string;
            coachSummaryKu: string;
            nextTargetReps: number;
          };
        }
      );

      res.json({
        ok: true,
        summary: {
          verified: Boolean(result.data.verified),
          verifiedRatingKu: String(result.data.verifiedRatingKu || ''),
          coachSummaryKu: String(result.data.coachSummaryKu || ''),
          nextTargetReps: Math.max(1, Math.round(Number(result.data.nextTargetReps) || Math.max(10, reps + 2))),
        },
        keySlot: result.keySlot,
      });
    } catch (err) {
      const failure = buildApiFailurePayload(err, dialect);
      res.status(failure.status).json({
        ok: false,
        text: failure.text,
        allKeysFailed: err instanceof AllGeminiKeysFailedError,
      });
    }
  });

  // 5. AI Drill Sergeant Endpoint (Direct Kurdish Tactical Coaching from Real Telemetry)
  app.post('/api/ai/drill-sergeant', rateLimitAi, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const dialect = normalizeDialect(body?.dialect);
    const rawPrompt = typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
    const tel = (typeof body?.telemetry === 'object' && body.telemetry !== null ? body.telemetry : {}) as Record<string, unknown>;

    const distanceKm = typeof tel.distanceKm === 'number' ? Number(tel.distanceKm.toFixed(2)) : 0;
    const durationMin = typeof tel.durationMin === 'number' ? Math.round(tel.durationMin) : 0;
    const avgHr = typeof tel.avgHr === 'number' ? Math.round(tel.avgHr) : 0;
    const maxHr = typeof tel.maxHr === 'number' ? Math.round(tel.maxHr) : 0;
    const willpowerScore = typeof tel.willpowerScore === 'number' ? Math.round(tel.willpowerScore) : 0;
    const unbrokenStreak = typeof tel.unbrokenStreak === 'number' ? Math.round(tel.unbrokenStreak) : 0;
    const breakingPoints = typeof tel.breakingPoints === 'number' ? Math.round(tel.breakingPoints) : 0;
    const complaintsCount = typeof tel.complaintsCount === 'number' ? Math.round(tel.complaintsCount) : 0;
    const sleepHours = typeof tel.sleepHours === 'number' ? Number(tel.sleepHours.toFixed(1)) : 0;
    const excuseCount = typeof tel.excuseCount === 'number' ? Math.round(tel.excuseCount) : 0;

    const drillInstruction = `
تۆ ڕاهێنەری سەربازیی توند و ڕاستەوخۆی "کوردفیت"یت (AI Drill Sergeant).
هەموو وەڵامەکانت تەنها بە زمانی کوردیی ناوەندی (سۆرانی) بنووسە — بە شێوازێکی توند، ڕاستگۆ، بێ فێڵ و بێ شاردنەوەی ڕاستی، بەڵام سەلامەت و پشتبەستوو بە ژمارە ڕاستەقینەکانی بەکارهێنەر.
هەرگیز پێشەکیی نەرم یان بیانوو قبوڵ مەکە. ئەگەر خەو زۆر کەم بێت (< ٥ کاتژمێر) یان نیشانەی پێکان هەبێت، ڕێنمایی چاکبوونەوەی تاکتیکی بدە نەک زیانگەیاندن.
لە کۆتاییدا یەک فەرمانی کرداریی ئەمڕۆ بدە.
`.trim();

    const drillPrompt = `
تەلیمێتری و تۆمارە ڕاستەقینەکانی جەنگاوەر:
- دووری بڕدراو لە تەلیمێتریدا: ${distanceKm} کم (ماوە: ${durationMin} خولەک)
- لێدانی دڵ: ناوەند ${avgHr} / لوتکە ${maxHr} BPM
- خاڵی بردنەوەی دەروونی (Breaking Points): ${breakingPoints}
- زنجیرەی نەپچڕاو: ${unbrokenStreak} ڕۆژ | نمرەی ئیرادە: ${willpowerScore}/100
- خەوی دوا شەو: ${sleepHours} کاتژمێر
- گلەیی تۆمارکراو: ${complaintsCount} | هەوڵی بیانوو: ${excuseCount}

پەیام یان دۆخی ئێستای بەکارهێنەر:
${rawPrompt || 'هەڵسەنگاندنی تەواوی دۆخم بکە و فەرمانی ئەمڕۆم پێ بدە!'}
`.trim();

    try {
      const result = await executeWithModelAndKeyRotation(
        [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL],
        async (ai, model) => {
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: drillPrompt }] }],
            config: {
              systemInstruction: drillInstruction,
            },
          });
          const output = (response.text ?? '').trim();
          if (!output) {
            throw new Error('Empty model response');
          }
          return output;
        }
      );

      res.json({
        ok: true,
        text: result.data,
        keySlot: result.keySlot,
      });
    } catch (err) {
      const failure = buildApiFailurePayload(err, dialect);
      res.status(failure.status).json({
        ok: false,
        text: failure.text,
        allKeysFailed: err instanceof AllGeminiKeysFailedError,
      });
    }
  });

  if (!isProd) {
    // Serve a WebSocket-free Vite HMR client shim since HMR WebSockets are disabled in the preview iframe
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const styleSheets = new Map();
export function updateStyle(id, content) {
  let style = styleSheets.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    styleSheets.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = styleSheets.get(id);
  if (style) {
    style.remove();
    styleSheets.delete(id);
  }
}
export function injectQuery(id) { return id; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    const slots = getConfiguredKeySlots();
    console.info(
      `[KurdFit Server] Listening on http://0.0.0.0:${port} (configured Gemini key slots: ${
        slots.length > 0 ? slots.join(', ') : 'none'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('[KurdFit Server] Startup failed:', err instanceof Error ? err.message : 'unknown');
  process.exit(1);
});
