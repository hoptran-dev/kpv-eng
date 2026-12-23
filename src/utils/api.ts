import type {
  HourId,
  IpaBlockMap,
  IpaDialect,
  LiturgicalDay,
  LiturgicalHourData,
  MassData,
  TranslationMap,
  WordLookupResult,
} from '../types/liturgy';
import { normalizeVestmentColor } from './liturgy';
import {
  fetchStaticIpaTranscriptions,
  fetchStaticLiturgicalDay,
  fetchStaticLiturgicalHour,
  fetchStaticMassReadings,
  fetchStaticVietnameseTranslations,
  fetchStaticWordLookup,
  loadPrefetchedViMap,
} from './staticClient';
import { isValidVietnameseTranslation } from './translationHelpers';

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(
  /\/+$/,
  ''
);

// Detect static file hosts (e.g. GitHub Pages) immediately or when /api/* returns 405/HTML
let staticHostDetected =
  typeof window !== 'undefined' &&
  window.location.hostname.endsWith('.github.io') &&
  !API_BASE;

class StaticHostUnavailableError extends Error {
  constructor() {
    super('STATIC_HOST_NO_BACKEND');
  }
}

async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  if (staticHostDetected) {
    throw new StaticHostUnavailableError();
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const contentType = res.headers.get('content-type') || '';

  // Static hosts like GitHub Pages reject POST /api/* with 405 or serve HTML instead of JSON
  if (res.status === 405 || !contentType.includes('application/json')) {
    staticHostDetected = true;
    throw new StaticHostUnavailableError();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null) || `Request failed (${res.status}).`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchLiturgicalDay(
  date: string,
  signal?: AbortSignal
): Promise<LiturgicalDay> {
  try {
    const raw = await postJson<Omit<LiturgicalDay, 'vestmentColor'> & { vestmentColor: string }>(
      '/api/liturgy/day',
      { date },
      signal
    );
    return {
      ...raw,
      vestmentColor: normalizeVestmentColor(raw.vestmentColor),
    };
  } catch (err) {
    if (err instanceof StaticHostUnavailableError) {
      return fetchStaticLiturgicalDay(date);
    }
    throw err;
  }
}

export async function fetchLiturgicalHour(
  date: string,
  hour: HourId,
  liturgicalDayTitle?: string,
  signal?: AbortSignal
): Promise<LiturgicalHourData> {
  try {
    return await postJson<LiturgicalHourData>(
      '/api/liturgy/hour',
      { date, hour, liturgicalDayTitle },
      signal
    );
  } catch (err) {
    if (err instanceof StaticHostUnavailableError) {
      return fetchStaticLiturgicalHour(date, hour, liturgicalDayTitle);
    }
    throw err;
  }
}

export async function fetchMassReadings(
  date: string,
  liturgicalDayTitle?: string,
  signal?: AbortSignal
): Promise<MassData> {
  try {
    return await postJson<MassData>('/api/liturgy/mass', { date, liturgicalDayTitle }, signal);
  } catch (err) {
    if (err instanceof StaticHostUnavailableError) {
      return fetchStaticMassReadings(date, liturgicalDayTitle);
    }
    throw err;
  }
}

export async function fetchVietnameseTranslations(
  blocks: Array<{ id: string; text: string }>,
  signal?: AbortSignal,
  scopeKey?: string
): Promise<TranslationMap> {
  const prefetched = await loadPrefetchedViMap(scopeKey);
  const resolved: TranslationMap = {};
  const missing: Array<{ id: string; text: string }> = [];

  for (const b of blocks) {
    const pre = prefetched?.[b.id];
    if (pre && isValidVietnameseTranslation(b.text, pre)) {
      resolved[b.id] = pre;
    } else {
      missing.push(b);
    }
  }

  if (missing.length === 0) {
    return resolved;
  }

  try {
    const res = await postJson<{ translations: TranslationMap }>(
      '/api/translate',
      { blocks: missing },
      signal
    );
    const merged = { ...resolved, ...(res.translations ?? {}) };
    const stillMissing = missing.filter((b) => !merged[b.id]);
    if (stillMissing.length > 0 && !signal?.aborted) {
      const fallback = await fetchStaticVietnameseTranslations(stillMissing, signal);
      return { ...merged, ...fallback };
    }
    return merged;
  } catch (err) {
    if (signal?.aborted) throw err;
    const fallback = await fetchStaticVietnameseTranslations(missing, signal, scopeKey);
    return { ...resolved, ...fallback };
  }
}

export async function fetchIpaTranscriptions(
  blocks: Array<{ id: string; text: string }>,
  dialect: IpaDialect,
  signal?: AbortSignal
): Promise<IpaBlockMap> {
  try {
    const res = await postJson<{ ipa: IpaBlockMap }>('/api/ipa', { blocks, dialect }, signal);
    return res.ipa ?? {};
  } catch (err) {
    if (err instanceof StaticHostUnavailableError) {
      return fetchStaticIpaTranscriptions(blocks, dialect);
    }
    throw err;
  }
}

export async function fetchWordLookup(
  word: string,
  context: string,
  signal?: AbortSignal
): Promise<WordLookupResult> {
  try {
    return await postJson<WordLookupResult>('/api/lookup', { word, context }, signal);
  } catch (err) {
    if (err instanceof StaticHostUnavailableError) {
      return fetchStaticWordLookup(word, context);
    }
    throw err;
  }
}
