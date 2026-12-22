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

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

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
  const raw = await postJson<Omit<LiturgicalDay, 'vestmentColor'> & { vestmentColor: string }>(
    '/api/liturgy/day',
    { date },
    signal
  );
  return {
    ...raw,
    vestmentColor: normalizeVestmentColor(raw.vestmentColor),
  };
}

export async function fetchLiturgicalHour(
  date: string,
  hour: HourId,
  liturgicalDayTitle?: string,
  signal?: AbortSignal
): Promise<LiturgicalHourData> {
  return postJson<LiturgicalHourData>(
    '/api/liturgy/hour',
    { date, hour, liturgicalDayTitle },
    signal
  );
}

export async function fetchMassReadings(
  date: string,
  liturgicalDayTitle?: string,
  signal?: AbortSignal
): Promise<MassData> {
  return postJson<MassData>('/api/liturgy/mass', { date, liturgicalDayTitle }, signal);
}

export async function fetchVietnameseTranslations(
  blocks: Array<{ id: string; text: string }>,
  signal?: AbortSignal
): Promise<TranslationMap> {
  const res = await postJson<{ translations: TranslationMap }>(
    '/api/translate',
    { blocks },
    signal
  );
  return res.translations ?? {};
}

export async function fetchIpaTranscriptions(
  blocks: Array<{ id: string; text: string }>,
  dialect: IpaDialect,
  signal?: AbortSignal
): Promise<IpaBlockMap> {
  const res = await postJson<{ ipa: IpaBlockMap }>('/api/ipa', { blocks, dialect }, signal);
  return res.ipa ?? {};
}

export async function fetchWordLookup(
  word: string,
  context: string,
  signal?: AbortSignal
): Promise<WordLookupResult> {
  return postJson<WordLookupResult>('/api/lookup', { word, context }, signal);
}
