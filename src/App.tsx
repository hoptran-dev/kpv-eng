import { Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppearanceDrawer } from './components/AppearanceDrawer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { BottomNav } from './components/BottomNav';
import { DictionarySheet } from './components/DictionarySheet';
import { HoursView } from './components/HoursView';
import { MassView } from './components/MassView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TodayView } from './components/TodayView';
import { TopHeader } from './components/TopHeader';
import { VocabMoreView } from './components/VocabMoreView';
import { DEFAULT_SETTINGS, getFontCssStack } from './data/defaults';
import type {
  AppTab,
  DisplayMode,
  HourId,
  IpaBlockMap,
  IpaDialect,
  LiturgicalDay,
  LiturgicalHourData,
  LiturgicalSection,
  MassData,
  ReaderSettings,
  TranslationMap,
  VocabEntry,
  WordLookupResult,
} from './types/liturgy';
import {
  fetchIpaTranscriptions,
  fetchLiturgicalDay,
  fetchLiturgicalHour,
  fetchMassReadings,
  fetchVietnameseTranslations,
  fetchWordLookup,
} from './utils/api';
import {
  flattenSectionsForSpeech,
  formatIsoDate,
  getSuggestedHour,
  shiftIsoDate,
} from './utils/liturgy';
import { isSpeechSupported, stopSpeaking } from './utils/speech';
import {
  clearLiturgyCache,
  getCacheStats,
  loadCachedDay,
  loadCachedHour,
  loadCachedIpa,
  loadCachedLookup,
  loadCachedMass,
  loadCachedTranslations,
  loadSettings,
  loadVocabList,
  mergeCachedIpa,
  mergeCachedTranslations,
  saveCachedDay,
  saveCachedHour,
  saveCachedLookup,
  saveCachedMass,
  saveSettings,
  saveVocabList,
  type CacheStats,
} from './utils/storage';
import { extractSentenceContext } from './utils/tokenizer';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

function getTranslatableBlocks(sections: LiturgicalSection[]): Array<{ id: string; text: string }> {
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

export default function App() {
  const [settings, setSettings] = useState<ReaderSettings>(() => loadSettings());
  const [vocab, setVocab] = useState<VocabEntry[]>(() => loadVocabList());
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => formatIsoDate(new Date()));
  const suggestedHour = useMemo<HourId>(() => getSuggestedHour(new Date().getHours()), []);
  const [selectedHour, setSelectedHour] = useState<HourId>(suggestedHour);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('en');

  // Liturgical data
  const [dayData, setDayData] = useState<LiturgicalDay | null>(null);
  const [dayLoading, setDayLoading] = useState(false);
  const [dayError, setDayError] = useState<string | null>(null);

  const [hourData, setHourData] = useState<LiturgicalHourData | null>(null);
  const [hourLoading, setHourLoading] = useState(false);
  const [hourError, setHourError] = useState<string | null>(null);

  const [massData, setMassData] = useState<MassData | null>(null);
  const [massLoading, setMassLoading] = useState(false);
  const [massError, setMassError] = useState<string | null>(null);

  // Lazy EN+VI and EN+IPA state
  const [translations, setTranslations] = useState<TranslationMap>({});
  const [translationLoadingIds, setTranslationLoadingIds] = useState<Set<string>>(new Set());
  const [ipaMap, setIpaMap] = useState<IpaBlockMap>({});
  const [ipaLoadingIds, setIpaLoadingIds] = useState<Set<string>>(new Set());
  const [subError, setSubError] = useState<string | null>(null);
  const translationAbortRef = useRef<AbortController | null>(null);
  const translationRunIdRef = useRef(0);
  const ipaAbortRef = useRef<AbortController | null>(null);
  const ipaRunIdRef = useRef(0);

  // Modals / Drawers
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupWord, setLookupWord] = useState('');
  const [lookupContext, setLookupContext] = useState('');
  const [lookupResult, setLookupResult] = useState<WordLookupResult | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Cache stats
  const [cacheStats, setCacheStats] = useState<CacheStats>(() => getCacheStats());

  // Reading progress
  const [scrollProgress, setScrollProgress] = useState(0);

  // Wake Lock
  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  // Audio player
  const speechSupported = isSpeechSupported();
  const [audioOpen, setAudioOpen] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioRate, setAudioRate] = useState(1);

  // Landscape full-screen reading mode (auto on rotated phones + manual toggle)
  const [isAutoLandscape, setIsAutoLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth > window.innerHeight && window.innerHeight <= 560;
  });
  const [manualLandscapeRead, setManualLandscapeRead] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const checkLandscape = () => {
      const mobileLandscape = window.innerWidth > window.innerHeight && window.innerHeight <= 560;
      setIsAutoLandscape(mobileLandscape);
    };
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 560px)');
    checkLandscape();
    mq.addEventListener?.('change', checkLandscape);
    window.addEventListener('resize', checkLandscape);
    window.addEventListener('orientationchange', checkLandscape);
    return () => {
      mq.removeEventListener?.('change', checkLandscape);
      window.removeEventListener('resize', checkLandscape);
      window.removeEventListener('orientationchange', checkLandscape);
    };
  }, []);

  useEffect(() => {
    if (!manualLandscapeRead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setManualLandscapeRead(false);
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setManualLandscapeRead(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [manualLandscapeRead]);

  const handleEnterLandscapeReading = useCallback(async () => {
    setManualLandscapeRead(true);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = screen.orientation as unknown as {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // iOS Safari and some browsers do not support Fullscreen/Orientation Lock API;
      // full-width distraction-free reading mode still activates smoothly.
    }
  }, []);

  const handleExitLandscapeReading = useCallback(async () => {
    setManualLandscapeRead(false);
    try {
      const orientation = screen.orientation as unknown as { unlock?: () => void };
      orientation?.unlock?.();
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  }, []);

  const isLandscapeReading =
    (activeTab === 'hours' || activeTab === 'mass') &&
    (isAutoLandscape || manualLandscapeRead);

  const refreshCacheStats = useCallback(() => {
    setCacheStats(getCacheStats());
  }, []);

  // Apply ReaderSettings CSS variables live
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--reader-bg', settings.bgColor);
    root.style.setProperty('--reader-surface', settings.surfaceColor);
    root.style.setProperty('--reader-text', settings.textColor);
    root.style.setProperty('--reader-secondary', settings.secondaryColor);
    root.style.setProperty('--reader-rubric', settings.rubricColor);
    root.style.setProperty(
      '--reader-border',
      settings.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(34, 31, 29, 0.1)'
    );
    root.style.setProperty('--desk-bg', settings.isDark ? '#0B0B0D' : '#E9E3D8');
    root.style.setProperty('--reader-font-en', getFontCssStack(settings.englishFont));
    root.style.setProperty('--reader-font-sub', getFontCssStack(settings.secondaryFont));
    root.style.setProperty('--reader-size-en', `${settings.englishSize}px`);
    root.style.setProperty('--reader-size-sub-ratio', String(settings.secondarySizeRatio));
    root.style.setProperty('--reader-line-height', String(settings.lineHeight));
    root.style.setProperty('--reader-letter-spacing', `${settings.letterSpacing}em`);
    root.style.setProperty('--reader-weight-en', String(settings.textWeight));
    root.style.setProperty('--reader-align', settings.textAlign);
    root.style.setProperty('--reader-ipa-opacity', String(settings.ipaOpacity));

    if (settings.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    saveSettings(settings);
  }, [settings]);

  // Persist vocab list
  useEffect(() => {
    saveVocabList(vocab);
  }, [vocab]);

  // Track scroll progress
  useEffect(() => {
    const handleScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      if (scrollable <= 16) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / scrollable)));
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeTab, selectedHour, hourData, massData]);

  // Clean up audio & wake lock on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      // Infer dark mode when background hex is changed manually
      if (patch.bgColor && patch.isDark === undefined && /^#[0-9a-fA-F]{6}$/.test(patch.bgColor)) {
        const r = parseInt(patch.bgColor.slice(1, 3), 16);
        const g = parseInt(patch.bgColor.slice(3, 5), 16);
        const b = parseInt(patch.bgColor.slice(5, 7), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        next.isDark = luminance < 0.45;
      }
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
  }, []);

  // Load daily liturgical calendar
  const loadDay = useCallback(
    async (date: string, force = false) => {
      if (!force) {
        const cached = loadCachedDay(date);
        if (cached) {
          setDayData(cached);
          setDayError(null);
          return cached;
        }
      }
      setDayLoading(true);
      setDayError(null);
      try {
        const fetched = await fetchLiturgicalDay(date);
        saveCachedDay(fetched);
        setDayData(fetched);
        refreshCacheStats();
        return fetched;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load liturgical calendar.';
        setDayError(msg);
        return null;
      } finally {
        setDayLoading(false);
      }
    },
    [refreshCacheStats]
  );

  useEffect(() => {
    setDayData(loadCachedDay(selectedDate));
    setHourData(loadCachedHour(selectedDate, selectedHour));
    setMassData(loadCachedMass(selectedDate));
    setDayError(null);
    setHourError(null);
    setMassError(null);
    setSubError(null);
    stopSpeaking();
    setAudioPlaying(false);
    void loadDay(selectedDate, false);
  }, [selectedDate, loadDay]); // eslint-disable-line react-hooks/exhaustive-deps

  // If user is on optional "About" and switches to a date that has no About page, fall back to Invitatory
  useEffect(() => {
    if (
      selectedHour === 'about' &&
      dayData?.date === selectedDate &&
      Array.isArray(dayData.availableHours) &&
      !dayData.availableHours.includes('about')
    ) {
      setSelectedHour('invitatory');
    }
  }, [selectedHour, dayData, selectedDate]);

  // Load selected Hour when Hours tab active
  const loadHour = useCallback(
    async (date: string, hour: HourId, force = false) => {
      if (!force) {
        const cached = loadCachedHour(date, hour);
        if (cached) {
          setHourData(cached);
          setHourError(null);
          return;
        }
      }
      setHourLoading(true);
      setHourError(null);
      try {
        const title = dayData?.date === date ? dayData.title : undefined;
        const fetched = await fetchLiturgicalHour(date, hour, title);
        saveCachedHour(fetched);
        setHourData(fetched);
        refreshCacheStats();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load this Hour right now.';
        setHourError(msg);
      } finally {
        setHourLoading(false);
      }
    },
    [dayData, refreshCacheStats]
  );

  useEffect(() => {
    if (activeTab === 'hours') {
      void loadHour(selectedDate, selectedHour, false);
    }
  }, [activeTab, selectedDate, selectedHour, loadHour]);

  // Load Daily Mass Readings when Mass tab active
  const loadMass = useCallback(
    async (date: string, force = false) => {
      if (!force) {
        const cached = loadCachedMass(date);
        if (cached) {
          setMassData(cached);
          setMassError(null);
          return;
        }
      }
      setMassLoading(true);
      setMassError(null);
      try {
        const title = dayData?.date === date ? dayData.title : undefined;
        const fetched = await fetchMassReadings(date, title);
        saveCachedMass(fetched);
        setMassData(fetched);
        refreshCacheStats();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load Daily Mass Readings.';
        setMassError(msg);
      } finally {
        setMassLoading(false);
      }
    },
    [dayData, refreshCacheStats]
  );

  useEffect(() => {
    if (activeTab === 'mass') {
      void loadMass(selectedDate, false);
    }
  }, [activeTab, selectedDate, loadMass]);

  // Current active reader scope key & sections
  const activeScopeKey = useMemo(() => {
    if (activeTab === 'hours') return `hour:${selectedDate}:${selectedHour}`;
    if (activeTab === 'mass') return `mass:${selectedDate}`;
    return null;
  }, [activeTab, selectedDate, selectedHour]);

  const activeSections = useMemo<LiturgicalSection[]>(() => {
    if (activeTab === 'hours' && hourData?.date === selectedDate && hourData?.hour === selectedHour) {
      return hourData.sections;
    }
    if (activeTab === 'mass' && massData?.date === selectedDate) {
      return massData.sections;
    }
    return [];
  }, [activeTab, hourData, massData, selectedDate, selectedHour]);

  // Hydrate cached translations & IPA whenever scope changes, and abort in-flight sub-mode fetches
  useEffect(() => {
    translationAbortRef.current?.abort();
    ipaAbortRef.current?.abort();
    setTranslationLoadingIds(new Set());
    setIpaLoadingIds(new Set());
    if (!activeScopeKey) return;
    setTranslations(loadCachedTranslations(activeScopeKey));
    setIpaMap(loadCachedIpa(activeScopeKey, settings.ipaDialect));
    setSubError(null);
  }, [activeScopeKey, settings.ipaDialect]);

  // Ensure EN+VI translations lazily with cancellation & staleness protection
  const ensureTranslations = useCallback(async () => {
    if (!activeScopeKey || activeSections.length === 0) return;
    const cached = loadCachedTranslations(activeScopeKey);
    const allBlocks = getTranslatableBlocks(activeSections);
    const missing = allBlocks.filter((b) => !cached[b.id]);
    if (missing.length === 0) {
      setTranslations(cached);
      setTranslationLoadingIds(new Set());
      setSubError(null);
      return;
    }

    translationAbortRef.current?.abort();
    const controller = new AbortController();
    translationAbortRef.current = controller;
    const runId = ++translationRunIdRef.current;

    setSubError(null);
    const missingIds = new Set(missing.map((b) => b.id));
    setTranslationLoadingIds(new Set(missingIds));

    let failedCount = 0;

    try {
      // Translate in responsive 12-block batches so the first visible stanzas appear rapidly
      for (let i = 0; i < missing.length; i += 12) {
        if (controller.signal.aborted || translationRunIdRef.current !== runId) return;
        const chunk = missing.slice(i, i + 12);
        const result = await fetchVietnameseTranslations(chunk, controller.signal, activeScopeKey);
        if (controller.signal.aborted || translationRunIdRef.current !== runId) return;

        const validAdditions: TranslationMap = {};
        for (const item of chunk) {
          const translated = result[item.id];
          if (typeof translated === 'string' && translated.trim()) {
            validAdditions[item.id] = translated;
          } else {
            failedCount += 1;
          }
        }

        if (Object.keys(validAdditions).length > 0) {
          const merged = mergeCachedTranslations(activeScopeKey, validAdditions);
          setTranslations({ ...merged });
        }

        setTranslationLoadingIds((prev) => {
          const next = new Set(prev);
          for (const item of chunk) next.delete(item.id);
          return next;
        });
      }

      if (translationRunIdRef.current === runId) {
        refreshCacheStats();
        if (failedCount > 0) {
          setSubError(
            failedCount === missing.length
              ? 'Không thể tải bản dịch tiếng Việt lúc này. Vui lòng thử lại.'
              : `Còn ${failedCount} đoạn chưa dịch được sang tiếng Việt. Chạm Thử lại.`
          );
        }
      }
    } catch (err) {
      if (controller.signal.aborted || translationRunIdRef.current !== runId) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể tải bản dịch tiếng Việt lúc này. Vui lòng thử lại.';
      setSubError(msg);
      setTranslationLoadingIds(new Set());
    }
  }, [activeScopeKey, activeSections, refreshCacheStats]);

  // Ensure EN+IPA transcriptions lazily with cancellation & staleness protection
  const ensureIpa = useCallback(async () => {
    if (!activeScopeKey || activeSections.length === 0) return;
    const dialect = settings.ipaDialect;
    const cached = loadCachedIpa(activeScopeKey, dialect);
    const allBlocks = getTranslatableBlocks(activeSections);
    const missing = allBlocks.filter((b) => !cached[b.id]);
    if (missing.length === 0) {
      setIpaMap(cached);
      setIpaLoadingIds(new Set());
      return;
    }

    ipaAbortRef.current?.abort();
    const controller = new AbortController();
    ipaAbortRef.current = controller;
    const runId = ++ipaRunIdRef.current;

    setSubError(null);
    const missingIds = new Set(missing.map((b) => b.id));
    setIpaLoadingIds(new Set(missingIds));

    try {
      for (let i = 0; i < missing.length; i += 10) {
        if (controller.signal.aborted || ipaRunIdRef.current !== runId) return;
        const chunk = missing.slice(i, i + 10);
        const result = await fetchIpaTranscriptions(chunk, dialect, controller.signal);
        if (controller.signal.aborted || ipaRunIdRef.current !== runId) return;
        const merged = mergeCachedIpa(activeScopeKey, dialect, result);
        setIpaMap({ ...merged });
        setIpaLoadingIds((prev) => {
          const next = new Set(prev);
          for (const item of chunk) next.delete(item.id);
          return next;
        });
      }
      if (ipaRunIdRef.current === runId) {
        refreshCacheStats();
      }
    } catch (err) {
      if (controller.signal.aborted || ipaRunIdRef.current !== runId) return;
      const msg = err instanceof Error ? err.message : 'IPA transcription failed.';
      setSubError(msg);
      setIpaLoadingIds(new Set());
    }
  }, [activeScopeKey, activeSections, settings.ipaDialect, refreshCacheStats]);

  useEffect(() => {
    if (displayMode === 'en-vi' && activeSections.length > 0) {
      void ensureTranslations();
    } else if (displayMode === 'en-ipa' && activeSections.length > 0) {
      void ensureIpa();
    } else {
      translationAbortRef.current?.abort();
      ipaAbortRef.current?.abort();
    }
    return () => {
      translationAbortRef.current?.abort();
      ipaAbortRef.current?.abort();
    };
  }, [displayMode, activeSections, ensureTranslations, ensureIpa]);

  // Tap-to-lookup word handler
  const performLookup = useCallback(
    async (word: string, contextSentence: string) => {
      setLookupWord(word);
      setLookupContext(contextSentence);
      setLookupOpen(true);
      setLookupError(null);

      const cached = loadCachedLookup(word, contextSentence);
      if (cached) {
        setLookupResult(cached);
        setLookupLoading(false);
        return;
      }

      setLookupResult(null);
      setLookupLoading(true);
      try {
        const res = await fetchWordLookup(word, contextSentence);
        saveCachedLookup(word, contextSentence, res);
        setLookupResult(res);
        refreshCacheStats();
      } catch (err) {
        setLookupError(err instanceof Error ? err.message : 'Could not look up word.');
      } finally {
        setLookupLoading(false);
      }
    },
    [refreshCacheStats]
  );

  const handleWordClick = useCallback(
    (word: string, fullText: string) => {
      const context = extractSentenceContext(fullText, word);
      void performLookup(word, context);
    },
    [performLookup]
  );

  const isCurrentWordSaved = useMemo(() => {
    const key = (lookupResult?.lemma || lookupResult?.word || lookupWord).toLowerCase();
    return vocab.some((v) => v.lemma.toLowerCase() === key || v.word.toLowerCase() === key);
  }, [vocab, lookupResult, lookupWord]);

  const handleToggleSaveVocab = useCallback(() => {
    if (!lookupResult) return;
    const key = (lookupResult.lemma || lookupResult.word).toLowerCase();
    setVocab((prev) => {
      const exists = prev.some(
        (v) => v.lemma.toLowerCase() === key || v.word.toLowerCase() === key
      );
      if (exists) {
        return prev.filter(
          (v) => v.lemma.toLowerCase() !== key && v.word.toLowerCase() !== key
        );
      }
      const next: VocabEntry = {
        ...lookupResult,
        id: `${key}-${Date.now()}`,
        contextSentence: lookupContext,
        savedAt: new Date().toISOString(),
      };
      return [next, ...prev];
    });
  }, [lookupResult, lookupContext]);

  // Wake Lock toggle
  const handleToggleWakeLock = useCallback(async () => {
    if (!wakeLockSupported) return;
    if (wakeLockActive && wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }

    try {
      const nav = navigator as unknown as {
        wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener?.('release', () => {
        setWakeLockActive(false);
        wakeLockRef.current = null;
      });
    } catch {
      setWakeLockActive(false);
    }
  }, [wakeLockActive, wakeLockSupported]);

  // Floating Audio Read-Aloud
  const startAudioSpeech = useCallback(
    (rate: number) => {
      if (!speechSupported || activeSections.length === 0) return;
      const text = flattenSectionsForSpeech(activeSections);
      if (!text) return;

      stopSpeaking();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.lang = settings.ipaDialect === 'uk' ? 'en-GB' : 'en-US';
      utterance.onend = () => setAudioPlaying(false);
      utterance.onerror = () => setAudioPlaying(false);
      window.speechSynthesis.speak(utterance);
      setAudioPlaying(true);
    },
    [activeSections, speechSupported, settings.ipaDialect]
  );

  const handleToggleAudioPlay = useCallback(() => {
    if (!speechSupported) return;
    if (audioPlaying) {
      stopSpeaking();
      setAudioPlaying(false);
    } else {
      startAudioSpeech(audioRate);
    }
  }, [audioPlaying, audioRate, speechSupported, startAudioSpeech]);

  const handleChangeAudioRate = useCallback(
    (nextRate: number) => {
      setAudioRate(nextRate);
      if (audioPlaying) {
        startAudioSpeech(nextRate);
      }
    },
    [audioPlaying, startAudioSpeech]
  );

  const handleCycleDisplayMode = useCallback(() => {
    setDisplayMode((prev) => {
      if (prev === 'en') return 'en-vi';
      if (prev === 'en-vi') return 'en-ipa';
      return 'en';
    });
  }, []);

  const handleSelectHour = useCallback((hour: HourId) => {
    stopSpeaking();
    setAudioPlaying(false);
    setSelectedHour(hour);
    setHourData(loadCachedHour(selectedDate, hour));
    setActiveTab('hours');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedDate]);

  const handleOpenMass = useCallback(() => {
    stopSpeaking();
    setAudioPlaying(false);
    setMassData(loadCachedMass(selectedDate));
    setActiveTab('mass');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedDate]);

  const handleClearCache = useCallback(() => {
    clearLiturgyCache();
    setTranslations({});
    setIpaMap({});
    refreshCacheStats();
  }, [refreshCacheStats]);

  const audioTitle =
    activeTab === 'mass'
      ? 'Daily Mass Readings'
      : hourData?.hourTitle || 'Liturgy of the Hours';

  return (
    <div className="min-h-screen w-full flex justify-center">
      <div
        className={
          isLandscapeReading
            ? 'reader-shell landscape-reading-shell flex flex-col relative'
            : 'reader-shell w-full max-w-lg min-h-screen flex flex-col relative'
        }
        style={
          isLandscapeReading
            ? undefined
            : {
                boxShadow: settings.isDark
                  ? '0 0 0 1px rgba(255,255,255,0.06)'
                  : '0 8px 40px rgba(34,31,29,0.08)',
              }
        }
      >
        {/* Subtle 2px progress hairline in landscape reading mode */}
        {isLandscapeReading && (
          <div
            className="fixed top-0 inset-x-0 h-[2px] z-40 pointer-events-none"
            style={{ backgroundColor: 'transparent' }}
            aria-hidden="true"
          >
            <div
              className="h-full transition-[width] duration-150"
              style={{
                width: `${Math.round(scrollProgress * 100)}%`,
                backgroundColor: 'var(--reader-rubric)',
              }}
            />
          </div>
        )}

        {!isLandscapeReading && (
          <TopHeader
            selectedDate={selectedDate}
            scrollProgress={scrollProgress}
            showQuickMode={activeTab === 'hours' || activeTab === 'mass'}
            displayMode={displayMode}
            onPrevDate={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
            onNextDate={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
            onPickDate={(d) => setSelectedDate(d)}
            onOpenAppearance={() => setAppearanceOpen(true)}
            onCycleDisplayMode={handleCycleDisplayMode}
          />
        )}

        {!isLandscapeReading && <OfflineIndicator />}

        <main
          className={`flex-1 ${
            isLandscapeReading ? 'pb-4' : audioOpen ? 'pb-[168px]' : 'pb-[80px]'
          }`}
        >
          {activeTab === 'today' && (
            <TodayView
              selectedDate={selectedDate}
              day={dayData}
              loading={dayLoading}
              error={dayError}
              suggestedHour={suggestedHour}
              onRefresh={() => void loadDay(selectedDate, true)}
              onOpenHour={handleSelectHour}
              onOpenMass={handleOpenMass}
            />
          )}

          {activeTab === 'hours' && (
            <HoursView
              selectedHour={selectedHour}
              availableHours={dayData?.date === selectedDate ? dayData.availableHours : undefined}
              hourData={hourData}
              loading={hourLoading}
              error={hourError}
              displayMode={displayMode}
              ipaDialect={settings.ipaDialect}
              tapToLookup={settings.tapToLookup}
              wakeLockActive={wakeLockActive}
              wakeLockSupported={wakeLockSupported}
              isAudioOpen={audioOpen}
              isLandscapeReading={isLandscapeReading}
              selectedWord={lookupOpen ? lookupWord : null}
              translations={translations}
              translationLoadingIds={translationLoadingIds}
              ipaMap={ipaMap}
              ipaLoadingIds={ipaLoadingIds}
              subError={subError}
              onSelectHour={handleSelectHour}
              onRefresh={() => void loadHour(selectedDate, selectedHour, true)}
              onRetrySubMode={() =>
                displayMode === 'en-vi' ? void ensureTranslations() : void ensureIpa()
              }
              onChangeMode={setDisplayMode}
              onChangeDialect={(dialect: IpaDialect) =>
                updateSettings({ ipaDialect: dialect })
              }
              onToggleLookup={() =>
                updateSettings({ tapToLookup: !settings.tapToLookup })
              }
              onToggleWakeLock={() => void handleToggleWakeLock()}
              onToggleAudio={() => setAudioOpen((v) => !v)}
              onEnterLandscapeReading={() => void handleEnterLandscapeReading()}
              onWordClick={handleWordClick}
            />
          )}

          {activeTab === 'mass' && (
            <MassView
              massData={massData}
              loading={massLoading}
              error={massError}
              displayMode={displayMode}
              ipaDialect={settings.ipaDialect}
              tapToLookup={settings.tapToLookup}
              wakeLockActive={wakeLockActive}
              wakeLockSupported={wakeLockSupported}
              isAudioOpen={audioOpen}
              isLandscapeReading={isLandscapeReading}
              selectedWord={lookupOpen ? lookupWord : null}
              translations={translations}
              translationLoadingIds={translationLoadingIds}
              ipaMap={ipaMap}
              ipaLoadingIds={ipaLoadingIds}
              subError={subError}
              onRefresh={() => void loadMass(selectedDate, true)}
              onRetrySubMode={() =>
                displayMode === 'en-vi' ? void ensureTranslations() : void ensureIpa()
              }
              onChangeMode={setDisplayMode}
              onChangeDialect={(dialect: IpaDialect) =>
                updateSettings({ ipaDialect: dialect })
              }
              onToggleLookup={() =>
                updateSettings({ tapToLookup: !settings.tapToLookup })
              }
              onToggleWakeLock={() => void handleToggleWakeLock()}
              onToggleAudio={() => setAudioOpen((v) => !v)}
              onEnterLandscapeReading={() => void handleEnterLandscapeReading()}
              onWordClick={handleWordClick}
            />
          )}

          {activeTab === 'vocab' && (
            <VocabMoreView
              vocab={vocab}
              settings={settings}
              cacheStats={cacheStats}
              preferredDialect={settings.ipaDialect}
              onDeleteVocab={(id) =>
                setVocab((prev) => prev.filter((item) => item.id !== id))
              }
              onOpenAppearance={() => setAppearanceOpen(true)}
              onClearCache={handleClearCache}
            />
          )}
        </main>

        {/* Manual exit button only when entered via button (not when physically rotated to mobile landscape) */}
        {manualLandscapeRead && !isAutoLandscape && (activeTab === 'hours' || activeTab === 'mass') && (
          <button
            type="button"
            onClick={() => void handleExitLandscapeReading()}
            aria-label="Exit full-screen reading mode"
            title="Thoát chế độ đọc toàn màn hình"
            className="fixed bottom-4 right-4 z-40 w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer opacity-55 hover:opacity-100 transition-opacity shadow-sm"
            style={{
              backgroundColor: 'var(--reader-surface)',
              borderColor: 'var(--reader-border)',
              color: 'var(--reader-text)',
            }}
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        )}

        <AudioPlayerBar
          isOpen={!isLandscapeReading && audioOpen && (activeTab === 'hours' || activeTab === 'mass')}
          isPlaying={audioPlaying}
          rate={audioRate}
          title={audioTitle}
          audioUrl={activeTab === 'hours' ? hourData?.audioUrl : undefined}
          sourceUrl={activeTab === 'hours' ? hourData?.sourcePageUrl : massData?.sourcePageUrl}
          supported={Boolean(activeTab === 'hours' && hourData?.audioUrl) || (speechSupported && activeSections.length > 0)}
          onTogglePlay={handleToggleAudioPlay}
          onChangeRate={handleChangeAudioRate}
          onClose={() => {
            stopSpeaking();
            setAudioPlaying(false);
            setAudioOpen(false);
          }}
        />

        {!isLandscapeReading && (
          <BottomNav
            activeTab={activeTab}
            vocabCount={vocab.length}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              if (tab !== 'hours' && tab !== 'mass') {
                stopSpeaking();
                setAudioPlaying(false);
                setManualLandscapeRead(false);
              }
              window.scrollTo({ top: 0 });
            }}
          />
        )}

        <DictionarySheet
          isOpen={lookupOpen}
          word={lookupWord}
          contextSentence={lookupContext}
          result={lookupResult}
          loading={lookupLoading}
          error={lookupError}
          isSaved={isCurrentWordSaved}
          preferredDialect={settings.ipaDialect}
          onClose={() => setLookupOpen(false)}
          onRetry={() => void performLookup(lookupWord, lookupContext)}
          onToggleSave={handleToggleSaveVocab}
        />

        <AppearanceDrawer
          isOpen={appearanceOpen}
          settings={settings}
          onUpdate={updateSettings}
          onReset={resetSettings}
          onClose={() => setAppearanceOpen(false)}
        />
      </div>
    </div>
  );
}
