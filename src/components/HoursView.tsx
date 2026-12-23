import { ExternalLink, RefreshCw } from 'lucide-react';
import { HOUR_OPTIONS, OFFICIAL_LINKS } from '../data/defaults';
import type {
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
  availableHours?: HourId[];
  hourData: LiturgicalHourData | null;
  loading: boolean;
  error: string | null;
  displayMode: DisplayMode;
  ipaDialect: IpaDialect;
  tapToLookup: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  isAudioOpen: boolean;
  isLandscapeReading: boolean;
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
  onChangeDialect: (dialect: IpaDialect) => void;
  onToggleLookup: () => void;
  onToggleWakeLock: () => void;
  onToggleAudio: () => void;
  onEnterLandscapeReading: () => void;
  onWordClick: (word: string, fullText: string) => void;
}

export function HoursView({
  selectedHour,
  availableHours,
  hourData,
  loading,
  error,
  displayMode,
  ipaDialect,
  tapToLookup,
  wakeLockActive,
  wakeLockSupported,
  isAudioOpen,
  isLandscapeReading,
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
  onChangeDialect,
  onToggleLookup,
  onToggleWakeLock,
  onToggleAudio,
  onEnterLandscapeReading,
  onWordClick,
}: HoursViewProps) {
  const currentMeta = HOUR_OPTIONS.find((h) => h.id === selectedHour) ?? HOUR_OPTIONS[2];
  const visibleHours = HOUR_OPTIONS.filter(
    (opt) => !opt.optional || Boolean(availableHours?.includes(opt.id))
  );

  return (
    <div
      className={
        isLandscapeReading
          ? 'landscape-reading-content space-y-4'
          : 'px-4 py-3 space-y-4'
      }
    >
      {/* Hour Selector Chips (hidden in landscape reading mode) */}
      {!isLandscapeReading && (
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Choose canonical Hour"
        >
          {visibleHours.map((opt) => {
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
      )}

      {/* Reading Display Mode & Utility Bar (hidden in landscape reading mode) */}
      {!isLandscapeReading && (
        <ReadingToolbar
          displayMode={displayMode}
          ipaDialect={ipaDialect}
          tapToLookup={tapToLookup}
          wakeLockActive={wakeLockActive}
          wakeLockSupported={wakeLockSupported}
          isRefreshing={loading}
          isAudioOpen={isAudioOpen}
          onChangeMode={onChangeMode}
          onChangeDialect={onChangeDialect}
          onToggleLookup={onToggleLookup}
          onToggleWakeLock={onToggleWakeLock}
          onToggleAudio={onToggleAudio}
          onEnterLandscapeReading={onEnterLandscapeReading}
          onRefresh={onRefresh}
        />
      )}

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

      {/* Centered Breviary Title & Tapered Divider */}
      <header className={`${isLandscapeReading ? 'pt-0.5 pb-0.5 space-y-1.5' : 'pt-2 pb-1 space-y-2.5'} text-center`}>
        <h1
          className={`${isLandscapeReading ? 'text-[23px]' : 'text-[28px]'} leading-tight font-normal tracking-tight`}
          style={{ fontFamily: 'var(--reader-font-en)', color: 'var(--reader-text)' }}
        >
          {hourData?.hourTitle || currentMeta.title}
        </h1>
        <div className="flex justify-center" aria-hidden="true">
          <svg
            width="180"
            height="6"
            viewBox="0 0 180 6"
            fill="none"
            className="opacity-70"
          >
            <path
              d="M2 3C42 1.2 138 1.2 178 3C138 4.8 42 4.8 2 3Z"
              fill="var(--reader-secondary)"
            />
          </svg>
        </div>
      </header>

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
        <article className={isLandscapeReading ? 'space-y-7 pb-6' : 'space-y-9 pb-8'}>
          {/* Ribbon Placement (Divine Office style) */}
          {hourData.ribbonPlacement && hourData.ribbonPlacement.length > 0 && (
            <div
              className="space-y-0.5 text-[15.5px] leading-[1.42]"
              style={{ fontFamily: 'var(--reader-font-en)' }}
            >
              <p style={{ color: 'var(--reader-rubric)' }}>Ribbon Placement:</p>
              {hourData.ribbonPlacement.map((line, i) =>
                line === '' ? (
                  <div key={i} className="h-3" aria-hidden="true" />
                ) : (
                  <p key={i} style={{ color: 'var(--reader-text)' }}>
                    {line}
                  </p>
                )
              )}
            </div>
          )}

          {/* Liturgical Day Red Heading */}
          {(hourData.liturgicalHeading || hourData.liturgicalDayTitle) && (
            <p
              className="text-[17.5px] leading-snug font-normal"
              style={{ fontFamily: 'var(--reader-font-en)', color: 'var(--reader-rubric)' }}
            >
              {hourData.liturgicalHeading || `${hourData.hourTitle} · ${hourData.liturgicalDayTitle}`}
            </p>
          )}

          {hourData.sections.map((section) => (
            <section key={section.id} className="space-y-4">
              {section.title && (
                <div className="pt-1 space-y-0.5">
                  <h2
                    className="text-[16px] font-medium tracking-[0.06em] uppercase"
                    style={{ fontFamily: 'var(--reader-font-en)', color: 'var(--reader-rubric)' }}
                  >
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p
                      className="text-[13.5px] italic"
                      style={{ color: 'var(--reader-secondary)', fontFamily: 'var(--reader-font-en)' }}
                    >
                      {section.subtitle}
                    </p>
                  )}
                </div>
              )}

              <div className={displayMode === 'en-vi' ? 'space-y-7' : 'space-y-6'}>
                {section.blocks.map((block) => (
                  <LiturgyBlockView
                    key={block.id}
                    block={block}
                    displayMode={displayMode}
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

          {/* Official Source Footer (hidden in landscape reading mode) */}
          {!isLandscapeReading && (
            <footer
              className="pt-5 border-t space-y-3"
              style={{ borderColor: 'var(--reader-border)' }}
            >
              {hourData.copyrightNote && (
                <p
                  className="text-[12px] leading-relaxed"
                  style={{ color: 'var(--reader-secondary)' }}
                >
                  {hourData.copyrightNote}
                </p>
              )}

              <a
                href={hourData.sourcePageUrl || OFFICIAL_LINKS.divineOffice}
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
          )}
        </article>
      )}
    </div>
  );
}
