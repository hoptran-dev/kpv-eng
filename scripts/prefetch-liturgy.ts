import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import type { HourId, LiturgicalSection, TranslationMap } from '../src/types/liturgy.ts';
import { formatIsoDate, shiftIsoDate } from '../src/utils/liturgy.ts';
import { fetchLiveDivineOfficeHour, fetchLiveIBreviaryMass } from '../src/utils/officialSources.ts';
import { computeLiturgicalDay } from '../src/utils/romanCalendar.ts';
import {
  isValidVietnameseTranslation,
  matchTraditionalVi,
  normalizeTranslatedText,
  parseGoogleGtxResponse,
  splitTextForTranslation,
} from '../src/utils/translationHelpers.ts';

const HOURS: HourId[] = ['about', 'invitatory', 'lauds', 'daytime', 'vespers', 'compline'];
const MODEL = 'gemini-3.5-flash-lite';

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;
let geminiRateLimited = false;

const scriptTextViCache = new Map<string, string>();

function collectTranslatableBlocks(
  sections: LiturgicalSection[]
): Array<{ id: string; text: string }> {
  const out: Array<{ id: string; text: string }> = [];
  for (const s of sections) {
    for (const b of s.blocks) {
      if (b.kind === 'rubric' || b.kind === 'note') continue;
      if (b.text.trim()) {
        out.push({ id: b.id, text: b.text });
      }
    }
  }
  return out;
}

function parseJsonSafe<T>(raw: string): T | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function translateBatchGemini(
  batch: Array<{ id: string; text: string }>
): Promise<TranslationMap> {
  if (!aiClient || geminiRateLimited || batch.length === 0) return {};
  try {
    const interaction = await aiClient.interactions.create({
      model: MODEL,
      store: false,
      system_instruction:
        'You are an expert Catholic liturgical translator from English to Vietnamese. Produce reverent, natural, standard Vietnamese Catholic phrasing (e.g., "Chúa", "Đức Giêsu Kitô", "Thánh Vịnh", "Đáp Ca", "Amen", "Sáng danh Đức Chúa Cha"). CRITICAL: Whenever an English input block contains line breaks (\\n), you MUST preserve matching line breaks (\\n) in Vietnamese so poetic stanzas, psalms, hymns, and versicles align line-by-line. Return exact 1-to-1 matching block IDs.',
      input: `Translate each English liturgical block below into reverent Catholic Vietnamese, keeping \\n line breaks intact. Return JSON with key "translations" containing objects { id, vi }:\n\n${JSON.stringify(batch)}`,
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

    const parsed = parseJsonSafe<{ translations?: Array<{ id: string; vi: string }> }>(
      interaction.output_text || '{}'
    );
    const out: TranslationMap = {};
    const byId = new Map(batch.map((b) => [b.id, b.text]));
    for (const item of parsed?.translations ?? []) {
      const sourceEn = byId.get(item.id);
      if (!sourceEn || !item.vi) continue;
      const norm = normalizeTranslatedText(sourceEn, item.vi);
      if (isValidVietnameseTranslation(sourceEn, norm)) {
        out[item.id] = norm;
      }
    }
    return out;
  } catch (err) {
    const msg = (err as Error).message || '';
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Rate limit')) {
      geminiRateLimited = true;
    }
    console.warn('    ! Gemini batch translate failed:', msg.slice(0, 180));
    return {};
  }
}

let gtxBlocked = false;
let mmBlocked = false;

async function translateSinglePublic(text: string): Promise<string | null> {
  // Try Google Translate GTX first (works cleanly on GitHub Actions runners)
  if (!gtxBlocked) {
    const gtxChunks = splitTextForTranslation(text, 1100);
    const gtxOut: string[] = [];
    let gtxOk = gtxChunks.length > 0;
    for (const chunk of gtxChunks) {
      try {
        const res = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(chunk)}`,
          { signal: AbortSignal.timeout(6000) }
        );
        if (res.status === 429 || res.status === 403) {
          gtxBlocked = true;
          gtxOk = false;
          break;
        }
        if (!res.ok) {
          gtxOk = false;
          break;
        }
        const parsed = parseGoogleGtxResponse(await res.json());
        if (!parsed || !isValidVietnameseTranslation(chunk, parsed)) {
          gtxOk = false;
          break;
        }
        gtxOut.push(parsed);
      } catch {
        gtxOk = false;
        break;
      }
    }
    if (gtxOk && gtxOut.length > 0) {
      return normalizeTranslatedText(text, gtxOut.join('\n'));
    }
  }

  // Fallback to MyMemory in safe 360-char chunks
  if (mmBlocked) return null;
  const mmChunks = splitTextForTranslation(text, 360);
  const mmOut: string[] = [];
  for (const chunk of mmChunks) {
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|vi`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (res.status === 429) {
        mmBlocked = true;
        return null;
      }
      if (!res.ok) return null;
      const data = (await res.json()) as {
        responseStatus?: number | string;
        quotaFinished?: boolean;
        responseData?: { translatedText?: string };
      };
      if (data.quotaFinished || Number(data.responseStatus) === 429) {
        mmBlocked = true;
        return null;
      }
      if (data.responseStatus && Number(data.responseStatus) !== 200) {
        return null;
      }
      const translated = data.responseData?.translatedText || '';
      if (!isValidVietnameseTranslation(chunk, translated)) return null;
      mmOut.push(translated);
    } catch {
      return null;
    }
  }
  return mmOut.length > 0 ? normalizeTranslatedText(text, mmOut.join('\n')) : null;
}

async function generateVietnameseFile(
  outFile: string,
  sections: LiturgicalSection[]
): Promise<number> {
  const blocks = collectTranslatableBlocks(sections);
  if (blocks.length === 0) return 0;

  let existing: TranslationMap = {};
  if (fs.existsSync(outFile)) {
    try {
      existing = JSON.parse(fs.readFileSync(outFile, 'utf8')) as TranslationMap;
    } catch {
      existing = {};
    }
  }

  const map: TranslationMap = {};
  const missing: Array<{ id: string; text: string }> = [];

  for (const b of blocks) {
    const prev = existing[b.id];
    if (prev && isValidVietnameseTranslation(b.text, prev)) {
      map[b.id] = prev;
      scriptTextViCache.set(b.text.trim(), prev);
      continue;
    }
    const trad = matchTraditionalVi(b.text);
    if (trad) {
      map[b.id] = trad;
      continue;
    }
    const cached = scriptTextViCache.get(b.text.trim());
    if (cached) {
      map[b.id] = cached;
      continue;
    }
    missing.push(b);
  }

  if (missing.length > 0) {
    if (aiClient) {
      for (let i = 0; i < missing.length; i += 24) {
        const batch = missing.slice(i, i + 24);
        const translated = await translateBatchGemini(batch);
        for (const b of batch) {
          const vi = translated[b.id];
          if (vi) {
            map[b.id] = vi;
            scriptTextViCache.set(b.text.trim(), vi);
          }
        }
      }
    }

    // Fill any still-missing blocks via public fallback
    const stillMissing = missing.filter((b) => !map[b.id]);
    for (let i = 0; i < stillMissing.length; i += 3) {
      const slice = stillMissing.slice(i, i + 3);
      const results = await Promise.all(
        slice.map(async (b) => ({ id: b.id, text: b.text, vi: await translateSinglePublic(b.text) }))
      );
      for (const r of results) {
        if (r.vi) {
          map[r.id] = r.vi;
          scriptTextViCache.set(r.text.trim(), r.vi);
        }
      }
    }
  }

  const count = Object.keys(map).length;
  if (count > 0) {
    fs.writeFileSync(outFile, JSON.stringify(map), 'utf8');
  }
  return count;
}

async function main() {
  const outRoot = path.resolve(process.cwd(), 'public', 'liturgy-data');
  fs.mkdirSync(outRoot, { recursive: true });

  const todayIso = process.env.PREFETCH_DATE || formatIsoDate(new Date());
  const daysBack = Number(process.env.PREFETCH_DAYS_BACK ?? 1);
  const daysForward = Number(process.env.PREFETCH_DAYS_FORWARD ?? 4);
  const prefetchVi = process.env.PREFETCH_VI !== '0';

  const dates: string[] = [];
  for (let offset = -daysBack; offset <= daysForward; offset += 1) {
    dates.push(shiftIsoDate(todayIso, offset));
  }

  console.log(
    `Prefetching authentic DivineOffice.org & iBreviary liturgy${prefetchVi ? ' (+ Vietnamese)' : ''} for ${dates.join(', ')}...`
  );

  for (const isoDate of dates) {
    const dayDir = path.join(outRoot, isoDate);
    fs.mkdirSync(dayDir, { recursive: true });
    const day = computeLiturgicalDay(isoDate);
    const forceRefetch = process.env.FORCE_REFETCH === '1';

    // Fetch all 5 Hours from DivineOffice.org gently (reusing existing valid files unless FORCE_REFETCH=1)
    const hourResults: Array<{ hour: HourId; sections: LiturgicalSection[] } | null> = [];
    for (const hour of HOURS) {
      const targetFile = path.join(dayDir, `hour-${hour}.json`);
      if (!forceRefetch && fs.existsSync(targetFile)) {
        try {
          const existing = JSON.parse(fs.readFileSync(targetFile, 'utf8')) as {
            sections?: LiturgicalSection[];
          };
          if (Array.isArray(existing.sections) && existing.sections.length > 0) {
            console.log(`  • ${isoDate} hour-${hour} (reused ${existing.sections.length} sections)`);
            hourResults.push({ hour, sections: existing.sections });
            continue;
          }
        } catch {
          // fall through to live fetch
        }
      }

      try {
        const data = await fetchLiveDivineOfficeHour(isoDate, hour, day.title);
        if (!Array.isArray(data.sections) || data.sections.length === 0) {
          console.warn(`  ! Ignored empty ${isoDate} hour-${hour} (0 sections)`);
          hourResults.push(null);
          continue;
        }
        fs.writeFileSync(targetFile, JSON.stringify(data), 'utf8');
        console.log(`  ✓ ${isoDate} hour-${hour} (${data.sections.length} sections)`);
        hourResults.push({ hour, sections: data.sections });
      } catch (err) {
        console.warn(`  ! Skipped ${isoDate} hour-${hour}:`, (err as Error).message);
        hourResults.push(null);
      }
      await new Promise((r) => setTimeout(r, 250));
    }

    // Write lightweight index.json so GitHub Pages knows which Hours (especially optional About) exist
    const availableHours = hourResults
      .filter((r): r is { hour: HourId; sections: LiturgicalSection[] } => Boolean(r))
      .map((r) => r.hour);
    fs.writeFileSync(
      path.join(dayDir, 'index.json'),
      JSON.stringify({ date: isoDate, availableHours }),
      'utf8'
    );

    // Fetch Daily Mass Readings from iBreviary.com (English)
    let massSections: LiturgicalSection[] | null = null;
    const massFile = path.join(dayDir, 'mass.json');
    if (!forceRefetch && fs.existsSync(massFile)) {
      try {
        const existing = JSON.parse(fs.readFileSync(massFile, 'utf8')) as {
          sections?: LiturgicalSection[];
        };
        if (Array.isArray(existing.sections) && existing.sections.length > 0) {
          console.log(`  • ${isoDate} mass (reused ${existing.sections.length} sections)`);
          massSections = existing.sections;
        }
      } catch {
        // fall through to live fetch
      }
    }

    if (!massSections) {
      try {
        const mass = await fetchLiveIBreviaryMass(isoDate, day.title);
        if (Array.isArray(mass.sections) && mass.sections.length > 0) {
          fs.writeFileSync(massFile, JSON.stringify(mass), 'utf8');
          console.log(`  ✓ ${isoDate} mass (${mass.sections.length} sections)`);
          massSections = mass.sections;
        } else {
          console.warn(`  ! Ignored empty ${isoDate} mass (0 sections)`);
        }
      } catch (err) {
        console.warn(`  ! Skipped ${isoDate} mass:`, (err as Error).message);
      }
    }

    if (prefetchVi) {
      for (const hr of hourResults) {
        if (!hr) continue;
        const n = await generateVietnameseFile(
          path.join(dayDir, `vi-hour-${hr.hour}.json`),
          hr.sections
        );
        console.log(`    ↳ vi-hour-${hr.hour} (${n} blocks)`);
      }
      if (massSections) {
        const n = await generateVietnameseFile(path.join(dayDir, 'vi-mass.json'), massSections);
        console.log(`    ↳ vi-mass (${n} blocks)`);
      }
    }
  }

  console.log('Prefetch complete.');
}

main().catch((err) => {
  console.error('Prefetch error:', err);
  process.exit(0); // Do not fail CI build if upstream website has transient downtime
});
