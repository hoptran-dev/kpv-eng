import { ExternalLink, RefreshCw } from 'lucide-react';
import { HOUR_OPTIONS, OFFICIAL_LINKS } from '../data/defaults';
import type {
  BilingualLayout,
  DisplayMode,
  HourId,
  IpaBlockMap,
  IpaDialect,
  LiturgicalHourData,
  TranslationMap,
} from '../types/liturgy';
import { LiturgyBlockView } from './LiturgyBlockView';
import { ReadingToolbar } from './ReadingToolbar';

interface HoursViewProps {
  selectedHour: HourId;
  hourData: LiturgicalHourData | null;
  loading: boolean;
  error: string | null;
  displayMode: DisplayMode;
  bilingualLayout: BilingualLayout;
  ipaDialect: IpaDialect;
  tapToLookup: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  isAudioOpen: boolean;
  selectedWord: string | null;
  translations: TranslationMap;
  translationLoadingIds: Set<string>;
  ipaMap: IpaBlockMap;
  ipaLoadingIds: Set<string>;
  subError: string | null;
  onSelectHour: (hour: HourId) => void;
  onRefresh: () => void;
  onRetrySubMode: () => void;
  onChangeMode: (mode: DisplayMode) => void;
  onChangeLayout: (layout: BilingualLayout) => void;
  onChangeDialect: (dialect: IpaDialect) => void;
  onToggleLookup: () => void;
  onToggleWakeLock: () => void;
  onToggleAudio: () => void;
  onWordClick: (word: string, fullText: string) => void;
}

export function HoursView({
  selectedHour,
  hourData,
  loading,
  error,
  displayMode,
  bilingualLayout,
  ipaDialect,
  tapToLookup,
  wakeLockActive,
  wakeLockSupported,
  isAudioOpen,
  selectedWord,
  translations,
  translationLoadingIds,
  ipaMap,
  ipaLoadingIds,
  subError,
  onSelectHour,
  onRefresh,
  onRetrySubMode,
  onChangeMode,
  onChangeLayout,
  onChangeDialect,
  onToggleLookup,
  onToggleWakeLock,
  onToggleAudio,
  onWordClick,
}: HoursViewProps) {
  const currentMeta = HOUR_OPTIONS.find((h) => h.id === selectedHour) ?? HOUR_OPTIONS[1];

  return (
    <div className="px-4 py-3 space-y-4">
      {/* Hour Selector Chips */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="Choose canonical Hour"
      >
        {HOUR_OPTIONS.map((opt) => {
          const active = opt.id === selectedHour;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectHour(opt.id)}
              className="min-h-[38px] px-3.5 rounded-xl text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors"
              style={
                active
                  ? {
                      backgroundColor: 'var(--reader-rubric)',
                      borderColor: 'var(--reader-rubric)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--reader-surface)',
                      borderColor: 'var(--reader-border)',
                      color: 'var(--reader-text)',
                    }
              }
            >
              {opt.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Title Heading */}
      <div className="space-y-0.5">
        <p className="text-[12px] italic" style={{ color: 'var(--reader-rubric)', fontFamily: 'var(--reader-font-en)' }}>
          {currentMeta.latinTitle}
        </p>
        <h1
          className="text-[26px] leading-tight font-semibold tracking-tight"
          style={{ fontFamily: 'var(--reader-font-en)' }}
        >
          {currentMeta.title}
        </h1>
      </div>

      {/* Reading Display Mode & Utility Bar */}
      <ReadingToolbar
        displayMode={displayMode}
        bilingualLayout={bilingualLayout}
        ipaDialect={ipaDialect}
        tapToLookup={tapToLookup}
        wakeLockActive={wakeLockActive}
        wakeLockSupported={wakeLockSupported}
        isRefreshing={loading}
        isAudioOpen={isAudioOpen}
        onChangeMode={onChangeMode}
        onChangeLayout={onChangeLayout}
        onChangeDialect={onChangeDialect}
        onToggleLookup={onToggleLookup}
        onToggleWakeLock={onToggleWakeLock}
        onToggleAudio={onToggleAudio}
        onRefresh={onRefresh}
      />

      {subError && (
        <div
          className="p-3 rounded-xl flex items-center justify-between gap-3 text-[13px]"
          style={{ backgroundColor: 'var(--reader-surface)', color: 'var(--reader-rubric)' }}
          role="alert"
        >
          <span>{subError}</span>
          <button
            type="button"
            onClick={onRetrySubMode}
            className="font-semibold underline shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !hourData && (
        <div className="space-y-5 py-4" aria-label={`Loading ${currentMeta.title}`}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-2">
              <div className="h-4 w-36 rounded shimmer-bar" />
              <div className="h-4 w-full rounded shimmer-bar" />
              <div className="h-4 w-5/6 rounded shimmer-bar" />
              <div className="h-4 w-2/3 rounded shimmer-bar" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {error && !hourData && !loading && (
        <div
          className="p-5 rounded-2xl border space-y-3 text-center"
          style={{ backgroundColor: 'var(--reader-surface)', borderColor: 'var(--reader-border)' }}
          role="alert"
        >
          <p className="text-[14.5px]" style={{ color: 'var(--reader-rubric)' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl text-[14px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--reader-rubric)', color: '#FFFFFF' }}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* Liturgical Sections */}
      {hourData && (
        <article className="space-y-7 pb-6">
          {hourData.copyrightNote && (
            <p
              className="text-[12.5px] leading-relaxed p-3 rounded-xl"
              style={{
                backgroundColor: 'var(--reader-surface)',
                color: 'var(--reader-secondary)',
              }}
            >
              {hourData.copyrightNote}
            </p>
          )}

          {hourData.sections.map((section) => (
            <section key={section.id} className="space-y-3">
              <div className="pb-1 border-b" style={{ borderColor: 'var(--reader-border)' }}>
                <h2
                  className="text-[19px] font-semibold tracking-tight"
                  style={{ fontFamily: 'var(--reader-font-en)', color: 'var(--reader-rubric)' }}
                >
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--reader-secondary)' }}>
                    {section.subtitle}
                  </p>
                )}
              </div>

              <div className="space-y-4">
                {section.blocks.map((block) => (
                  <LiturgyBlockView
                    key={block.id}
                    block={block}
                    displayMode={displayMode}
                    bilingualLayout={bilingualLayout}
                    viText={translations[block.id]}
                    viLoading={translationLoadingIds.has(block.id)}
                    ipaLines={ipaMap[block.id]}
                    ipaLoading={ipaLoadingIds.has(block.id)}
                    tapToLookup={tapToLookup}
                    selectedWord={selectedWord}
                    onWordClick={onWordClick}
                  />
                ))}
              </div>
            </section>
          ))}

          {/* Official Source Footer */}
          <footer
            className="pt-4 border-t space-y-3"
            style={{ borderColor: 'var(--reader-border)' }}
          >
            <a
              href={OFFICIAL_LINKS.divineOffice}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[46px] px-4 rounded-xl border flex items-center justify-center gap-2 text-[14px] font-medium hover:opacity-80 transition-opacity"
              style={{
                backgroundColor: 'var(--reader-surface)',
                borderColor: 'var(--reader-border)',
                color: 'var(--reader-rubric)',
              }}
            >
              <span>Open Official Source · DivineOffice.org</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            {hourData.sources?.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">
                {hourData.sources.slice(0, 4).map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:opacity-75 truncate max-w-[240px]"
                    style={{ color: 'var(--reader-secondary)' }}
                  >
                    {src.title || new URL(src.url).hostname}
                  </a>
                ))}
              </div>
            )}
          </footer>
        </article>
      )}
    </div>
  );
}
