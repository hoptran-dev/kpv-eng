import { ExternalLink, RefreshCw } from 'lucide-react';
import { OFFICIAL_LINKS } from '../data/defaults';
import type {
  DisplayMode,
  IpaBlockMap,
  IpaDialect,
  MassData,
  TranslationMap,
} from '../types/liturgy';
import { LiturgyBlockView } from './LiturgyBlockView';
import { ReadingToolbar } from './ReadingToolbar';

interface MassViewProps {
  massData: MassData | null;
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

export function MassView({
  massData,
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
  onRefresh,
  onRetrySubMode,
  onChangeMode,
  onChangeDialect,
  onToggleLookup,
  onToggleWakeLock,
  onToggleAudio,
  onEnterLandscapeReading,
  onWordClick,
}: MassViewProps) {
  return (
    <div
      className={
        isLandscapeReading
          ? 'landscape-reading-content space-y-4'
          : 'px-4 py-3 space-y-4'
      }
    >
      <div className={isLandscapeReading ? 'space-y-0.5 text-center' : 'space-y-0.5'}>
        {!isLandscapeReading && (
          <p className="text-[12px] italic" style={{ color: 'var(--reader-rubric)', fontFamily: 'var(--reader-font-en)' }}>
            Ordo Lectionum Missae
          </p>
        )}
        <h1
          className={`${isLandscapeReading ? 'text-[23px]' : 'text-[26px]'} leading-tight font-semibold tracking-tight`}
          style={{ fontFamily: 'var(--reader-font-en)' }}
        >
          Daily Mass Readings
        </h1>
      </div>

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

      {loading && !massData && (
        <div className="space-y-5 py-4" aria-label="Loading Daily Mass Readings">
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-2">
              <div className="h-4 w-40 rounded shimmer-bar" />
              <div className="h-4 w-full rounded shimmer-bar" />
              <div className="h-4 w-5/6 rounded shimmer-bar" />
              <div className="h-4 w-3/4 rounded shimmer-bar" />
            </div>
          ))}
        </div>
      )}

      {error && !massData && !loading && (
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

      {massData && (
        <article className={isLandscapeReading ? 'space-y-8 pb-6' : 'space-y-10 pb-8'}>
          {massData.sections.map((section) => (
            <section key={section.id} className="space-y-4">
              <div className="pb-1.5 border-b" style={{ borderColor: 'var(--reader-border)' }}>
                <h2
                  className="text-[19px] font-semibold tracking-tight"
                  style={{ fontFamily: 'var(--reader-font-en)', color: 'var(--reader-rubric)' }}
                >
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-[12.5px] mt-0.5 tabular-nums" style={{ color: 'var(--reader-secondary)' }}>
                    {section.subtitle}
                  </p>
                )}
              </div>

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
              className="pt-4 border-t space-y-2.5"
              style={{ borderColor: 'var(--reader-border)' }}
            >
              {massData.copyrightNote && (
                <p className="text-[12px] leading-relaxed" style={{ color: 'var(--reader-secondary)' }}>
                  {massData.copyrightNote}
                </p>
              )}
              <a
                href={OFFICIAL_LINKS.iBreviary}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 rounded-xl border flex items-center justify-center gap-2 text-[14px] font-medium hover:opacity-80 transition-opacity"
                style={{
                  backgroundColor: 'var(--reader-surface)',
                  borderColor: 'var(--reader-border)',
                  color: 'var(--reader-rubric)',
                }}
              >
                <span>Open Official Source · iBreviary</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <p className="text-[12px] leading-relaxed text-center" style={{ color: 'var(--reader-secondary)' }}>
                If iBreviary opens in Italian, open its side menu and switch the language to English.
              </p>

              {massData.sources?.length > 0 && (
                <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11.5px] pt-1">
                  {massData.sources.slice(0, 4).map((src) => (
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
