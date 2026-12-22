import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Search,
  SlidersHorizontal,
  Trash2,
  Volume2,
} from 'lucide-react';
import { OFFICIAL_LINKS } from '../data/defaults';
import type { IpaDialect, ReaderSettings, VocabEntry } from '../types/liturgy';
import { speakWord } from '../utils/speech';
import type { CacheStats } from '../utils/storage';
import { PWAInstallCard } from './PWAInstallCard';

interface VocabMoreViewProps {
  vocab: VocabEntry[];
  settings: ReaderSettings;
  cacheStats: CacheStats;
  preferredDialect: IpaDialect;
  onDeleteVocab: (id: string) => void;
  onOpenAppearance: () => void;
  onClearCache: () => void;
}

export function VocabMoreView({
  vocab,
  settings,
  cacheStats,
  preferredDialect,
  onDeleteVocab,
  onOpenAppearance,
  onClearCache,
}: VocabMoreViewProps) {
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cacheClearedMessage, setCacheClearedMessage] = useState<string | null>(null);

  const filtered = vocab.filter((entry) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.word.toLowerCase().includes(q) ||
      entry.lemma.toLowerCase().includes(q) ||
      entry.viLiturgical.toLowerCase().includes(q) ||
      entry.viEveryday.toLowerCase().includes(q)
    );
  });

  const handleClearCache = () => {
    onClearCache();
    setCacheClearedMessage('Cached readings, translations, and lookups cleared.');
    setTimeout(() => setCacheClearedMessage(null), 3000);
  };

  return (
    <div className="px-4 py-4 space-y-7 pb-8">
      {/* Header */}
      <div className="space-y-0.5">
        <p className="text-[12px] italic" style={{ color: 'var(--reader-rubric)', fontFamily: 'var(--reader-font-en)' }}>
          Lexicon et Instrumenta
        </p>
        <h1
          className="text-[26px] leading-tight font-semibold tracking-tight"
          style={{ fontFamily: 'var(--reader-font-en)' }}
        >
          Vocab &amp; More
        </h1>
      </div>

      {/* Saved Vocabulary Flashcards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
            Saved Vocabulary ({vocab.length})
          </h2>
        </div>

        {vocab.length > 0 && (
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--reader-secondary)' }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved words or Vietnamese meaning..."
              aria-label="Search saved vocabulary"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border text-[14px]"
              style={{
                backgroundColor: 'var(--reader-surface)',
                borderColor: 'var(--reader-border)',
                color: 'var(--reader-text)',
              }}
            />
          </div>
        )}

        {vocab.length === 0 ? (
          <div
            className="p-5 rounded-2xl border text-center space-y-1.5"
            style={{ backgroundColor: 'var(--reader-surface)', borderColor: 'var(--reader-border)' }}
          >
            <p className="text-[15px] font-medium" style={{ fontFamily: 'var(--reader-font-en)' }}>
              No saved words yet
            </p>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--reader-secondary)' }}>
              Tap any English word while praying the Hours or Mass Readings to see its IPA, Vietnamese meaning, and save it here for review.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-[13.5px] py-3 text-center" style={{ color: 'var(--reader-secondary)' }}>
            No words match “{query}”.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((entry) => {
              const isExpanded = expandedId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="rounded-2xl border overflow-hidden"
                  style={{
                    backgroundColor: 'var(--reader-surface)',
                    borderColor: 'var(--reader-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      aria-expanded={isExpanded}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span
                          className="text-[19px] font-semibold"
                          style={{ fontFamily: 'var(--reader-font-en)' }}
                        >
                          {entry.word}
                        </span>
                        <span className="text-[12px]" style={{ color: 'var(--reader-secondary)' }}>
                          {entry.partOfSpeech}
                        </span>
                      </div>
                      <p className="text-[13.5px] mt-0.5 leading-snug" style={{ color: 'var(--reader-rubric)' }}>
                        {entry.viLiturgical}
                      </p>
                    </button>

                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => speakWord(entry.word, 1.0, preferredDialect)}
                        aria-label={`Pronounce ${entry.word}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg cursor-pointer hover:opacity-75"
                        style={{ color: 'var(--reader-text)' }}
                      >
                        <Volume2 className="w-[18px] h-[18px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                        aria-label={isExpanded ? `Collapse ${entry.word}` : `Expand ${entry.word}`}
                        className="min-w-[36px] min-h-[40px] flex items-center justify-center rounded-lg cursor-pointer hover:opacity-75"
                        style={{ color: 'var(--reader-secondary)' }}
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      className="px-4 pb-3.5 pt-2.5 border-t space-y-2 text-[13.5px]"
                      style={{
                        backgroundColor: 'var(--reader-bg)',
                        borderColor: 'var(--reader-border)',
                      }}
                    >
                      <div
                        className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]"
                        style={{ fontFamily: '"IBM Plex Mono", monospace', color: 'var(--reader-secondary)' }}
                      >
                        {entry.ipaUs && <span>US {entry.ipaUs}</span>}
                        {entry.ipaUk && <span>UK {entry.ipaUk}</span>}
                      </div>
                      <p style={{ color: 'var(--reader-secondary)' }}>
                        Everyday: {entry.viEveryday}
                      </p>
                      {entry.example && (
                        <p className="italic" style={{ fontFamily: 'var(--reader-font-en)' }}>
                          “{entry.example}”
                        </p>
                      )}
                      {entry.note && (
                        <p className="text-[12.5px]" style={{ color: 'var(--reader-secondary)' }}>
                          {entry.note}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          onClick={() => speakWord(entry.word, 0.75, preferredDialect)}
                          className="text-[12.5px] font-medium underline cursor-pointer"
                          style={{ color: 'var(--reader-secondary)' }}
                        >
                          Listen slow (0.75x)
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVocab(entry.id)}
                          aria-label={`Delete '${entry.word}'`}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium cursor-pointer hover:opacity-75"
                          style={{ color: 'var(--reader-rubric)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Install on iPhone & Mobile */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
          Mobile App · iPhone &amp; Android
        </h2>
        <PWAInstallCard />
      </section>

      {/* Appearance & Typography Launcher */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
          Reader Appearance
        </h2>
        <button
          type="button"
          onClick={onOpenAppearance}
          className="w-full p-4 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-85 transition-opacity"
          style={{
            backgroundColor: 'var(--reader-surface)',
            borderColor: 'var(--reader-border)',
          }}
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-[15.5px] font-semibold" style={{ fontFamily: 'var(--reader-font-en)' }}>
              Typography, Font Size &amp; Colors
            </p>
            <p className="text-[12.5px] truncate" style={{ color: 'var(--reader-secondary)' }}>
              {settings.englishFont} · {settings.englishSize}px · {settings.secondaryFont}
            </p>
          </div>
          <SlidersHorizontal className="w-5 h-5 shrink-0" style={{ color: 'var(--reader-rubric)' }} />
        </button>
      </section>

      {/* Official Links */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
          Official Catholic Sources
        </h2>
        <div className="space-y-2">
          <a
            href={OFFICIAL_LINKS.divineOffice}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full p-3.5 rounded-2xl border flex items-center justify-between gap-3 hover:opacity-85 transition-opacity"
            style={{ borderColor: 'var(--reader-border)' }}
          >
            <div>
              <p className="text-[15px] font-medium">DivineOffice.org</p>
              <p className="text-[12px]" style={{ color: 'var(--reader-secondary)' }}>
                Official English Liturgy of the Hours &amp; audio recordings
              </p>
            </div>
            <ExternalLink className="w-4 h-4 shrink-0" style={{ color: 'var(--reader-rubric)' }} />
          </a>

          <a
            href={OFFICIAL_LINKS.iBreviary}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full p-3.5 rounded-2xl border flex items-center justify-between gap-3 hover:opacity-85 transition-opacity"
            style={{ borderColor: 'var(--reader-border)' }}
          >
            <div>
              <p className="text-[15px] font-medium">iBreviary Daily Readings</p>
              <p className="text-[12px]" style={{ color: 'var(--reader-secondary)' }}>
                Switch menu language to English if it opens in Italian
              </p>
            </div>
            <ExternalLink className="w-4 h-4 shrink-0" style={{ color: 'var(--reader-rubric)' }} />
          </a>
        </div>
      </section>

      {/* Offline Cache Management */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-semibold" style={{ color: 'var(--reader-secondary)' }}>
          Offline Cache
        </h2>
        <div
          className="p-4 rounded-2xl border space-y-3"
          style={{ borderColor: 'var(--reader-border)', backgroundColor: 'var(--reader-bg)' }}
        >
          <div className="flex items-center justify-between text-[13.5px]">
            <span style={{ color: 'var(--reader-secondary)' }}>Stored items</span>
            <span className="font-medium tabular-nums">
              {cacheStats.entryCount} items · {cacheStats.approxKB} KB
            </span>
          </div>
          <p className="text-[12px]" style={{ color: 'var(--reader-secondary)' }}>
            {cacheStats.liturgyCount} offices/masses · {cacheStats.translationCount} translations · {cacheStats.ipaCount} IPA · {cacheStats.lookupCount} word lookups. Saved vocabulary and appearance settings are preserved when clearing cache.
          </p>
          <button
            type="button"
            onClick={handleClearCache}
            className="w-full min-h-[42px] rounded-xl border text-[13.5px] font-medium cursor-pointer hover:opacity-80 transition-opacity"
            style={{
              borderColor: 'var(--reader-border)',
              backgroundColor: 'var(--reader-surface)',
              color: 'var(--reader-text)',
            }}
          >
            Clear Offline Cache
          </button>
          {cacheClearedMessage && (
            <p className="text-[12.5px] text-center" style={{ color: 'var(--reader-rubric)' }}>
              {cacheClearedMessage}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
