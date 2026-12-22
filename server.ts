import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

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

// 1. Daily Liturgical Calendar Overview
app.post('/api/liturgy/day', async (req: Request, res: Response) => {
  try {
    const { date } = req.body ?? {};
    if (!isValidDateParam(date)) {
      res.status(400).json({ error: 'Valid ISO date (YYYY-MM-DD) is required.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      tools: [{ type: 'google_search' }],
      store: false,
      system_instruction:
        'You are a Roman Catholic liturgical scholar. Verify the General Roman Calendar (and USCCB/universal calendar notes) for the requested date using Google Search. Output strictly a single valid JSON object with no markdown prose outside JSON.',
      input: `Find the accurate Catholic liturgical day for ${date}. Return ONLY valid JSON with these exact keys:
{
  "date": "${date}",
  "title": "Official liturgical day title (e.g., Tuesday of the Fourth Week of Advent, or Memorial of Saint ...)",
  "rank": "Solemnity | Feast | Memorial | Optional Memorial | Sunday | Weekday",
  "season": "Advent | Christmas | Lent | Triduum | Easter | Ordinary Time",
  "weekLabel": "e.g., Week IV of Advent",
  "psalterWeek": "e.g., Psalter Week IV",
  "vestmentColor": "green | purple | white | gold | red | rose",
  "saintBrief": "2-3 reverent sentences on the Saint of the Day or the liturgical theme of the feria/season.",
  "dailyReflection": "2 short sentences offering a contemplative spiritual takeaway for praying this day."
}`,
    });

    const parsed = parseJsonPayload<Record<string, unknown>>(interaction.output_text || '');
    const sources = extractCitations(interaction as unknown as { steps?: Array<Record<string, unknown>> });

    res.json({
      date,
      title: String(parsed.title || `Liturgical Day · ${date}`),
      rank: String(parsed.rank || 'Weekday'),
      season: String(parsed.season || 'Ordinary Time'),
      weekLabel: String(parsed.weekLabel || ''),
      psalterWeek: String(parsed.psalterWeek || ''),
      vestmentColor: String(parsed.vestmentColor || 'green'),
      saintBrief: String(parsed.saintBrief || ''),
      dailyReflection: String(parsed.dailyReflection || ''),
      sources,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleApiError(res, err, 'Failed to fetch liturgical day information.');
  }
});

// 2. Liturgy of the Hours (Divine Office)
app.post('/api/liturgy/hour', async (req: Request, res: Response) => {
  try {
    const { date, hour, liturgicalDayTitle } = req.body ?? {};
    const validHours = new Set(['readings', 'lauds', 'daytime', 'vespers', 'compline']);
    if (!isValidDateParam(date) || typeof hour !== 'string' || !validHours.has(hour)) {
      res.status(400).json({ error: 'Valid date and hour id are required.' });
      return;
    }

    const hourMeta: Record<string, { title: string; latin: string }> = {
      readings: { title: 'Office of Readings', latin: 'Officium Lectionis' },
      lauds: { title: 'Morning Prayer', latin: 'Laudes Matutinae' },
      daytime: { title: 'Daytime Prayer', latin: 'Hora Media' },
      vespers: { title: 'Evening Prayer', latin: 'Vesperae' },
      compline: { title: 'Night Prayer', latin: 'Completorium' },
    };

    const meta = hourMeta[hour];
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      tools: [{ type: 'google_search' }],
      store: false,
      system_instruction: `You are preparing a reverent, authentic Catholic Liturgy of the Hours (${meta.title}) guide in English.
CRITICAL COPYRIGHT RULE: Do NOT fabricate scripture verses or reproduce large copyrighted ICEL/NABRE/Grail translations verbatim.
- You MAY include traditional public-domain prayers (Lord's Prayer, Glory Be, Hail Mary, ancient Latin/English versicles ℣./℟., concise traditional antiphons).
- For copyrighted Scripture readings, modern psalmody, or hymns, provide exact scriptural citations (book, chapter, verses), accurate poetic/psalmic structure or faithful concise summaries/paraphrases (marked clearly as a summary/reference when paraphrased), and note that the complete official English liturgical text is linked at divineoffice.org and ibreviary.com.
Output strictly a single valid JSON object with no surrounding text.`,
      input: `Search and verify the exact Roman Catholic Liturgy of the Hours (${meta.title}) 4-Week Psalter psalms, antiphons, hymn, reading, responsory, canticle, and prayers for ${date}${liturgicalDayTitle ? ` (${liturgicalDayTitle})` : ''}.
Return ONLY valid JSON matching this shape:
{
  "liturgicalHeading": "e.g., Evening Prayer for December 22, Tuesday of the Fourth Week of Advent",
  "ribbonPlacement": [
    "Liturgy of the Hours · Ordinary & Proper of Seasons",
    "Proper of Seasons: ...",
    "Psalter: e.g., Tuesday, Week IV"
  ],
  "copyrightNote": "1 concise sentence noting citations, public-domain prayers, and official DivineOffice.org link.",
  "sections": [
    {
      "id": "unique-kebab-id",
      "title": "Empty string for the opening dialogue, then uppercase section titles: HYMN, PSALMODY, READING, RESPONSORY, CANTICLE OF MARY / ZECHARIAH / SIMEON, INTERCESSIONS, OUR FATHER, CONCLUDING PRAYER, DISMISSAL",
      "subtitle": "Optional subtitle or biblical citation",
      "blocks": [
        {
          "id": "unique-block-id",
          "kind": "rubric | versicle | antiphon | hymn | psalm | reading | responsory | canticle | intercession | prayer | note",
          "label": "Optional short label like Ant. 1, Psalm 137:1-6",
          "reference": "Optional citation like 1 Thess 5:23-24",
          "text": "Clean English text using real line breaks (\\n) and em-dash (— ) for responses, matching DivineOffice.org style."
        }
      ]
    }
  ]
}
Include authentic Divine Office structure for ${meta.title}:
- Opening section (title: ""): God, come to my assistance. / — Lord, make haste to help me. + Glory to the Father, and to the Son, and to the Holy Spirit: / — as it was in the beginning, is now, and will be for ever. Amen. Alleluia. (omit Alleluia during Lent)
- HYMN
- PSALMODY (exact 4-Week Roman Psalter psalms and canticle for this weekday and Psalter Week, with Ant. 1, 2, 3 and Glory to the Father... after each)
- READING
- RESPONSORY (with — response lines)
- ${hour === 'lauds' ? 'CANTICLE OF ZECHARIAH' : hour === 'vespers' ? 'CANTICLE OF MARY' : hour === 'compline' ? 'CANTICLE OF SIMEON' : 'SECOND READING / MEDITATION'}
- INTERCESSIONS
- OUR FATHER
- CONCLUDING PRAYER
- DISMISSAL`,
    });

    const parsed = parseJsonPayload<Record<string, unknown>>(interaction.output_text || '');
    const sources = extractCitations(interaction as unknown as { steps?: Array<Record<string, unknown>> });

    res.json({
      date,
      hour,
      hourTitle: meta.title,
      latinTitle: meta.latin,
      liturgicalDayTitle: String(liturgicalDayTitle || `Liturgical Day · ${date}`),
      liturgicalHeading:
        typeof parsed.liturgicalHeading === 'string' ? parsed.liturgicalHeading : undefined,
      ribbonPlacement: Array.isArray(parsed.ribbonPlacement)
        ? parsed.ribbonPlacement.map((line) => String(line))
        : undefined,
      copyrightNote: String(
        parsed.copyrightNote ||
          'Includes exact liturgical citations, public-domain prayers, and reverent summaries. Use the official source links below for full licensed translations and audio.'
      ),
      sections: Array.isArray(parsed.sections) ? parsed.sections : [],
      sources,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleApiError(res, err, 'Failed to fetch Liturgy of the Hours content.');
  }
});

// 3. Daily Mass Readings
app.post('/api/liturgy/mass', async (req: Request, res: Response) => {
  try {
    const { date, liturgicalDayTitle } = req.body ?? {};
    if (!isValidDateParam(date)) {
      res.status(400).json({ error: 'Valid ISO date (YYYY-MM-DD) is required.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      tools: [{ type: 'google_search' }],
      store: false,
      system_instruction: `You are a Roman Catholic liturgical assistant preparing the Daily Mass Readings guide in English.
CRITICAL COPYRIGHT RULE: Do NOT fabricate scripture verses or reproduce large copyrighted NABRE/Lectionary/Roman Missal texts verbatim.
- Verify the EXACT scriptural citations for ${date} (First Reading, Responsorial Psalm, Second Reading if Sunday/Solemnity/Feast, Gospel Acclamation verse, Gospel).
- Provide reverent, accurate summaries/themes and key liturgical antiphons/responses (clearly labeled where paraphrased) alongside traditional short dialogue phrases (e.g., "The Word of the Lord. Thanks be to God.", "✠ A reading from the holy Gospel according to...").
Output strictly a single valid JSON object with no prose outside JSON.`,
      input: `Search and verify the exact Catholic Daily Mass Readings (USCCB / Roman Lectionary) for ${date}${liturgicalDayTitle ? ` (${liturgicalDayTitle})` : ''}.
Return ONLY valid JSON matching this shape:
{
  "copyrightNote": "1 concise sentence explaining that exact Lectionary citations and reverent summaries are shown here, with direct links below to iBreviary and official readings.",
  "sections": [
    {
      "id": "unique-section-id",
      "title": "Section title",
      "subtitle": "Optional scripture citation or liturgical note",
      "blocks": [
        {
          "id": "unique-block-id",
          "kind": "rubric | versicle | antiphon | reading | psalm | acclamation | prayer | note",
          "label": "Optional short label like ℟., ✠, Collect, Reading I",
          "reference": "Optional citation",
          "text": "Clean English text with \\n line breaks where poetic."
        }
      ]
    }
  ]
}
Include these authentic Mass parts in order:
1. Entrance Antiphon & Collect (Opening Prayer theme/summary + citation)
2. First Reading (exact book/chapter:verses + faithful summary/key message + "The Word of the Lord. / Thanks be to God.")
3. Responsorial Psalm (exact Psalm number + ℟. response refrain summary + stanza themes)
4. Second Reading (ONLY include if applicable for this date's Sunday/Solemnity/Feast; otherwise omit)
5. Gospel Acclamation (Alleluia / Lenten acclamation + verse reference)
6. Gospel (✠ introduction with exact Evangelist & citation + faithful narrative summary + concluding dialogue)
7. Prayer over the Offerings & Preface (theme/summary)
8. Communion Antiphon & Prayer after Communion (theme/citation)`,
    });

    const parsed = parseJsonPayload<Record<string, unknown>>(interaction.output_text || '');
    const sources = extractCitations(interaction as unknown as { steps?: Array<Record<string, unknown>> });

    res.json({
      date,
      liturgicalDayTitle: String(liturgicalDayTitle || `Liturgical Day · ${date}`),
      copyrightNote: String(
        parsed.copyrightNote ||
          'Exact Lectionary citations, liturgical structure, and reverent summaries are displayed here. Open iBreviary below for the complete official readings.'
      ),
      sections: Array.isArray(parsed.sections) ? parsed.sections : [],
      sources,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleApiError(res, err, 'Failed to fetch Daily Mass Readings.');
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

    const sanitizedBlocks = blocks.slice(0, 60).map((b: Record<string, unknown>) => ({
      id: String(b.id || ''),
      text: String(b.text || '').slice(0, 2000),
    })).filter((b) => b.id && b.text);

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      system_instruction:
        'You are an expert Catholic liturgical translator from English to Vietnamese. Produce reverent, natural, standard Vietnamese Catholic phrasing (e.g., "Chúa", "Đức Giêsu Kitô", "Thánh Vịnh", "Đáp Ca", "Amen", "Vinh danh Chúa Cha", "Lạy Chúa xin mau phù giúp con"). Preserve line breaks (\\n) where poetic. Return exact 1-to-1 matching block IDs.',
      input: `Translate each English liturgical block below into reverent Catholic Vietnamese. Return JSON with key "translations" containing objects { id, vi }:\n\n${JSON.stringify(sanitizedBlocks)}`,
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

    const map: Record<string, string> = {};
    for (const item of parsed.translations ?? []) {
      if (item.id && item.vi) {
        map[item.id] = item.vi;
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
