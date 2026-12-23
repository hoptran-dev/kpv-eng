import { DEFAULT_SETTINGS } from '../data/defaults';
import type {
  HourId,
  IpaBlockMap,
  IpaDialect,
  LiturgicalDay,
  LiturgicalHourData,
  MassData,
  ReaderSettings,
  TranslationMap,
  VocabEntry,
  WordLookupResult,
} from '../types/liturgy';
import { hashShort } from './tokenizer';

const SETTINGS_PREFIX = 'horae_v1:';
const CACHE_PREFIX = 'horae_v6:';
const KEYS = {
  settings: `${SETTINGS_PREFIX}settings`,
  vocab: `${SETTINGS_PREFIX}vocab`,
  day: (date: string) => `${CACHE_PREFIX}day:${date}`,
  hour: (date: string, hour: HourId) => `${CACHE_PREFIX}hour:${date}:${hour}`,
  mass: (date: string) => `${CACHE_PREFIX}mass:${date}`,
  vi: (scopeKey: string) => `${CACHE_PREFIX}vi:${scopeKey}`,
  ipa: (scopeKey: string, dialect: IpaDialect) => `${CACHE_PREFIX}ipa:${dialect}:${scopeKey}`,
  lookup: (word: string, context: string) =>
    `${CACHE_PREFIX}lookup:${word.toLowerCase()}:${hashShort(context.toLowerCase().slice(0, 120))}`,
};

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

export function loadSettings(): ReaderSettings {
  const stored = readJson<Partial<ReaderSettings>>(KEYS.settings);
  if (!stored) return { ...DEFAULT_SETTINGS };
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings: ReaderSettings): void {
  writeJson(KEYS.settings, settings);
}

export function loadCachedDay(date: string): LiturgicalDay | null {
  return readJson<LiturgicalDay>(KEYS.day(date));
}

export function saveCachedDay(day: LiturgicalDay): void {
  writeJson(KEYS.day(day.date), day);
}

export function loadCachedHour(date: string, hour: HourId): LiturgicalHourData | null {
  return readJson<LiturgicalHourData>(KEYS.hour(date, hour));
}

export function saveCachedHour(data: LiturgicalHourData): void {
  writeJson(KEYS.hour(data.date, data.hour), data);
}

export function loadCachedMass(date: string): MassData | null {
  return readJson<MassData>(KEYS.mass(date));
}

export function saveCachedMass(data: MassData): void {
  writeJson(KEYS.mass(data.date), data);
}

export function loadCachedTranslations(scopeKey: string): TranslationMap {
  return readJson<TranslationMap>(KEYS.vi(scopeKey)) ?? {};
}

export function mergeCachedTranslations(scopeKey: string, additions: TranslationMap): TranslationMap {
  const current = loadCachedTranslations(scopeKey);
  const merged = { ...current, ...additions };
  writeJson(KEYS.vi(scopeKey), merged);
  return merged;
}

export function loadCachedIpa(scopeKey: string, dialect: IpaDialect): IpaBlockMap {
  return readJson<IpaBlockMap>(KEYS.ipa(scopeKey, dialect)) ?? {};
}

export function mergeCachedIpa(
  scopeKey: string,
  dialect: IpaDialect,
  additions: IpaBlockMap
): IpaBlockMap {
  const current = loadCachedIpa(scopeKey, dialect);
  const merged = { ...current, ...additions };
  writeJson(KEYS.ipa(scopeKey, dialect), merged);
  return merged;
}

export function loadCachedLookup(word: string, context: string): WordLookupResult | null {
  return readJson<WordLookupResult>(KEYS.lookup(word, context));
}

export function saveCachedLookup(word: string, context: string, result: WordLookupResult): void {
  writeJson(KEYS.lookup(word, context), result);
}

export function loadVocabList(): VocabEntry[] {
  return readJson<VocabEntry[]>(KEYS.vocab) ?? [];
}

export function saveVocabList(entries: VocabEntry[]): void {
  writeJson(KEYS.vocab, entries);
}

export interface CacheStats {
  entryCount: number;
  approxKB: number;
  liturgyCount: number;
  translationCount: number;
  ipaCount: number;
  lookupCount: number;
}

export function getCacheStats(): CacheStats {
  let entryCount = 0;
  let bytes = 0;
  let liturgyCount = 0;
  let translationCount = 0;
  let ipaCount = 0;
  let lookupCount = 0;

  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (
        !k ||
        (!k.startsWith(CACHE_PREFIX) && !k.startsWith(SETTINGS_PREFIX)) ||
        k === KEYS.settings ||
        k === KEYS.vocab
      ) {
        continue;
      }
      const val = window.localStorage.getItem(k) || '';
      entryCount += 1;
      bytes += k.length + val.length;
      if (k.includes(':day:') || k.includes(':hour:') || k.includes(':mass:')) liturgyCount += 1;
      else if (k.includes(':vi:')) translationCount += 1;
      else if (k.includes(':ipa:')) ipaCount += 1;
      else if (k.includes(':lookup:')) lookupCount += 1;
    }
  } catch {
    // ignore
  }

  return {
    entryCount,
    approxKB: Math.round((bytes / 1024) * 10) / 10,
    liturgyCount,
    translationCount,
    ipaCount,
    lookupCount,
  };
}

export function clearLiturgyCache(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (
        k &&
        (k.startsWith(CACHE_PREFIX) || k.startsWith(SETTINGS_PREFIX)) &&
        k !== KEYS.settings &&
        k !== KEYS.vocab
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}
