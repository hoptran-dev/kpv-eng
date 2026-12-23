import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import type { HourId, LiturgicalHourData, MassData } from './src/types/liturgy.ts';
import { computeLiturgicalDay } from './src/utils/romanCalendar.ts';
import {
  fetchLiveDivineOfficeDayIndex,
  fetchLiveDivineOfficeHour,
  fetchLiveIBreviaryMass,
} from './src/utils/officialSources.ts';
import {
  isValidVietnameseTranslation,
  matchTraditionalVi,
  normalizeTranslatedText,
} from './src/utils/translationHelpers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-3.5-flash-lite';

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use('/api', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please check your Settings > Secrets panel.'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 500;
    err.code = 'MISSING_API_KEY';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface Citation {
  url: string;
  title?: string;
}

function extractCitations(interaction: { steps?: Array<Record<string, unknown>> }): Citation[] {
  const seen = new Set<string>();
  const citations: Citation[] = [];

  for (const step of interaction.steps ?? []) {
    if (step.type !== 'model_output') continue;
    const content = Array.isArray(step.content) ? step.content : [];
    for (const block of content) {
      if (!block || typeof block !== 'object' || (block as Record<string, unknown>).type !== 'text') {
        continue;
      }
      const annotations = Array.isArray((block as Record<string, unknown>).annotations)
        ? ((block as Record<string, unknown>).annotations as Array<Record<string, unknown>>)
        : [];
      for (const ann of annotations) {
        if (ann.type === 'url_citation' && typeof ann.url === 'string' && !seen.has(ann.url)) {
          seen.add(ann.url);
          citations.push({
            url: ann.url,
            title: typeof ann.title === 'string' ? ann.title : undefined,
          });
        }
      }
    }
  }

  return citations.slice(0, 6);
}

function parseJsonPayload<T>(raw: string): T {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    throw new Error('Model returned an empty response.');
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch?.[1]) {
      return JSON.parse(fenceMatch[1].trim()) as T;
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error('Unable to parse structured JSON from model response.');
  }
}

function isValidDateParam(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function handleApiError(res: Response, err: unknown, fallbackMessage: string) {
  const errorObj = err as { statusCode?: number; status?: number; code?: string; message?: string };
  const rawMessage = errorObj.message || fallbackMessage;
  const status = errorObj.statusCode || errorObj.status || (rawMessage.includes('429') ? 429 : 500);
  console.error(`[API Error] ${fallbackMessage}:`, rawMessage);

  let userMessage = rawMessage;
  let code = errorObj.code || 'API_ERROR';

  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('exceeded your current quota')) {
    userMessage = 'API quota reached for this key right now. Please try again shortly or switch to a billing-enabled key in Settings > Secrets.';
    code = 'QUOTA_EXCEEDED';
  } else if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    userMessage = 'Please verify your Gemini API key in the Settings > Secrets panel.';
    code = 'API_KEY_ERROR';
  }

  res.status(status >= 400 && status < 600 ? status : 500).json({
    error: userMessage,
    code,
  });
}

const hourMemoryCache = new Map<string, LiturgicalHourData>();
const massMemoryCache = new Map<string, MassData>();
const translationMemoryCache = new Map<string, string>();

// 1. Daily Liturgical Calendar Overview
app.post('/api/liturgy/day', async (req: Request, res: Response) => {
  try {
    const { date } = req.body ?? {};
    if (!isValidDateParam(date)) {
      res.status(400).json({ error: 'Valid ISO date (YYYY-MM-DD) is required.' });
      return;
    }
    const day = computeLiturgicalDay(date);
    let availableHours: HourId[] = ['invitatory', 'lauds', 'daytime', 'vespers', 'compline'];
    try {
      const indexMap = await fetchLiveDivineOfficeDayIndex(date);
      const ordered: HourId[] = ['about', 'invitatory', 'lauds', 'daytime', 'vespers', 'compline'];
      const present = ordered.filter((h) => Boolean(indexMap[h]));
      if (present.length > 0) {
        availableHours = present;
      }
    } catch {
      // Keep default hours if index check fails transiently
    }
    res.json({ ...day, availableHours });
  } catch (err) {
    handleApiError(res, err, 'Failed to fetch liturgical day information.');
  }
});

// 2. Liturgy of the Hours — Live original text & audio from DivineOffice.org
app.post('/api/liturgy/hour', async (req: Request, res: Response) => {
  try {
    const { date, hour, liturgicalDayTitle, forceRefresh } = req.body ?? {};
    const validHours = new Set(['about', 'invitatory', 'lauds', 'daytime', 'vespers', 'compline']);
    if (!isValidDateParam(date) || typeof hour !== 'string' || !validHours.has(hour)) {
      res.status(400).json({ error: 'Valid date and hour id are required.' });
      return;
    }

    const cacheKey = `${date}:${hour}`;
    if (!forceRefresh && hourMemoryCache.has(cacheKey)) {
      res.json(hourMemoryCache.get(cacheKey));
      return;
    }

    const day = computeLiturgicalDay(date);
    const data = await fetchLiveDivineOfficeHour(
      date,
      hour as HourId,
      typeof liturgicalDayTitle === 'string' && liturgicalDayTitle ? liturgicalDayTitle : day.title
    );
    hourMemoryCache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    handleApiError(res, err, 'Failed to fetch original Hour from DivineOffice.org.');
  }
});

// 3. Daily Mass Readings — Live original English readings from iBreviary.com
app.post('/api/liturgy/mass', async (req: Request, res: Response) => {
  try {
    const { date, liturgicalDayTitle, forceRefresh } = req.body ?? {};
    if (!isValidDateParam(date)) {
      res.status(400).json({ error: 'Valid ISO date (YYYY-MM-DD) is required.' });
      return;
    }

    if (!forceRefresh && massMemoryCache.has(date)) {
      res.json(massMemoryCache.get(date));
      return;
    }

    const day = computeLiturgicalDay(date);
    const data = await fetchLiveIBreviaryMass(
      date,
      typeof liturgicalDayTitle === 'string' && liturgicalDayTitle ? liturgicalDayTitle : day.title
    );
    massMemoryCache.set(date, data);
    res.json(data);
  } catch (err) {
    handleApiError(res, err, 'Failed to fetch Daily Mass Readings from iBreviary.');
  }
});

// 4. Parallel Vietnamese Translation (per block ID)
app.post('/api/translate', async (req: Request, res: Response) => {
  try {
    const { blocks } = req.body ?? {};
    if (!Array.isArray(blocks) || blocks.length === 0) {
      res.status(400).json({ error: 'Array of { id, text } blocks is required.' });
      return;
    }

    const sanitizedBlocks = blocks
      .slice(0, 40)
      .map((b: Record<string, unknown>) => ({
        id: String(b.id || ''),
        text: String(b.text || '').slice(0, 2200),
      }))
      .filter((b) => b.id && b.text.trim());

    const map: Record<string, string> = {};
    const pending: Array<{ id: string; text: string }> = [];

    for (const block of sanitizedBlocks) {
      const traditional = matchTraditionalVi(block.text);
      if (traditional) {
        map[block.id] = traditional;
        continue;
      }
      const cacheKey = block.text.trim();
      const cached = translationMemoryCache.get(cacheKey);
      if (cached) {
        map[block.id] = cached;
        continue;
      }
      pending.push(block);
    }

    if (pending.length > 0) {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        system_instruction:
          'You are an expert Catholic liturgical translator from English to Vietnamese. Produce reverent, natural, standard Vietnamese Catholic phrasing (e.g., "Chúa", "Đức Giêsu Kitô", "Thánh Vịnh", "Đáp Ca", "Amen", "Sáng danh Đức Chúa Cha", "Lạy Chúa Trời, xin tới giúp con"). CRITICAL: Whenever an English input block contains line breaks (\\n), you MUST preserve matching line breaks (\\n) in the Vietnamese translation so poetic stanzas, psalms, hymns, and versicles align line-by-line (never collapse multi-line verses into a single paragraph, and never add extra blank lines). Return exact 1-to-1 matching block IDs for every input item.',
        input: `Translate each English liturgical block below into reverent Catholic Vietnamese, keeping \\n line breaks intact. Return JSON with key "translations" containing objects { id, vi }:\n\n${JSON.stringify(pending)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    vi: { type: 'string' },
                  },
                  required: ['id', 'vi'],
                },
              },
            },
            required: ['translations'],
          },
        },
      });

      const parsed = parseJsonPayload<{ translations: Array<{ id: string; vi: string }> }>(
        interaction.output_text || '{}'
      );

      const pendingById = new Map(pending.map((p) => [p.id, p.text]));
      for (const item of parsed.translations ?? []) {
        const sourceEn = pendingById.get(item.id);
        if (!sourceEn || !item.vi) continue;
        const normalizedVi = normalizeTranslatedText(sourceEn, item.vi);
        if (isValidVietnameseTranslation(sourceEn, normalizedVi)) {
          map[item.id] = normalizedVi;
          translationMemoryCache.set(sourceEn.trim(), normalizedVi);
        }
      }
    }

    res.json({ translations: map });
  } catch (err) {
    handleApiError(res, err, 'Failed to translate liturgical section.');
  }
});

// 5. Interlinear IPA Transcription (US or UK)
app.post('/api/ipa', async (req: Request, res: Response) => {
  try {
    const { blocks, dialect } = req.body ?? {};
    if (!Array.isArray(blocks) || blocks.length === 0) {
      res.status(400).json({ error: 'Array of { id, text } blocks is required.' });
      return;
    }

    const accent = dialect === 'uk' ? 'uk' : 'us';
    const accentLabel =
      accent === 'uk'
        ? 'Received Pronunciation (British English / UK IPA)'
        : 'General American (US English IPA)';

    const sanitizedBlocks = blocks.slice(0, 40).map((b: Record<string, unknown>) => ({
      id: String(b.id || ''),
      text: String(b.text || '').slice(0, 1800),
    })).filter((b) => b.id && b.text);

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction: `You are a careful English phonetician specializing in ${accentLabel}. Break each input block into readable short lines (respecting existing line breaks for psalms/hymns, and splitting long prose sentences into natural breath/phrase lines of ~6-14 words). Provide accurate IPA enclosed in forward slashes /.../ directly for each line. Strip liturgical symbols like ℣., ℟., ✠ from the spoken IPA or leave them untouched in "en" and omit them from pronunciation.`,
      input: `Transcribe these English liturgical blocks into line-by-line ${accentLabel}. Preserve the exact block IDs:\n\n${JSON.stringify(sanitizedBlocks)}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            blocks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  blockId: { type: 'string' },
                  lines: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        en: { type: 'string' },
                        ipa: { type: 'string' },
                      },
                      required: ['id', 'en', 'ipa'],
                    },
                  },
                },
                required: ['blockId', 'lines'],
              },
            },
          },
          required: ['blocks'],
        },
      },
    });

    const parsed = parseJsonPayload<{
      blocks: Array<{ blockId: string; lines: Array<{ id: string; en: string; ipa: string }> }>;
    }>(interaction.output_text || '{}');

    const map: Record<string, Array<{ id: string; en: string; ipa: string }>> = {};
    for (const item of parsed.blocks ?? []) {
      if (item.blockId && Array.isArray(item.lines)) {
        map[item.blockId] = item.lines;
      }
    }
    res.json({ ipa: map, dialect: accent });
  } catch (err) {
    handleApiError(res, err, 'Failed to generate IPA transcription.');
  }
});

// 6. Instant Tap-to-Lookup Dictionary
app.post('/api/lookup', async (req: Request, res: Response) => {
  try {
    const { word, context } = req.body ?? {};
    if (typeof word !== 'string' || !word.trim()) {
      res.status(400).json({ error: 'Word is required for lookup.' });
      return;
    }

    const cleanWord = word.trim().slice(0, 64);
    const cleanContext = typeof context === 'string' ? context.trim().slice(0, 400) : '';

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction:
        'You are a concise, accurate English-Vietnamese dictionary editor with expertise in Catholic liturgical and biblical vocabulary. Provide accurate US and UK IPA, a crisp Vietnamese liturgical/contextual meaning first, then a common everyday meaning, plus one short natural example sentence and optional brief etymology/root note.',
      input: `Look up the English word "${cleanWord}" as used in this Catholic liturgical context:\n"${cleanContext}"\nReturn structured dictionary JSON.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            word: { type: 'string' },
            lemma: { type: 'string' },
            partOfSpeech: { type: 'string' },
            ipaUs: { type: 'string' },
            ipaUk: { type: 'string' },
            viLiturgical: { type: 'string', description: 'Concise Vietnamese meaning in this liturgical/scriptural context' },
            viEveryday: { type: 'string', description: 'Common everyday Vietnamese meaning' },
            example: { type: 'string', description: 'Short natural usage example in English' },
            note: { type: 'string', description: 'Optional brief root, Latin origin, or grammar note' },
          },
          required: ['word', 'lemma', 'partOfSpeech', 'ipaUs', 'ipaUk', 'viLiturgical', 'viEveryday', 'example'],
        },
      },
    });

    const parsed = parseJsonPayload<Record<string, unknown>>(interaction.output_text || '{}');
    res.json({
      word: String(parsed.word || cleanWord),
      lemma: String(parsed.lemma || cleanWord.toLowerCase()),
      partOfSpeech: String(parsed.partOfSpeech || 'word'),
      ipaUs: String(parsed.ipaUs || ''),
      ipaUk: String(parsed.ipaUk || ''),
      viLiturgical: String(parsed.viLiturgical || ''),
      viEveryday: String(parsed.viEveryday || ''),
      example: String(parsed.example || ''),
      note: parsed.note ? String(parsed.note) : undefined,
    });
  } catch (err) {
    handleApiError(res, err, 'Failed to look up word definition.');
  }
});

// Mount Vite in dev or serve built dist/ in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Horae & Verbum server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
