import { BookA, Headphones, RefreshCw, SunMedium } from 'lucide-react';
import type {
  BilingualLayout,
  DisplayMode,
  IpaDialect,
} from '../types/liturgy';

interface ReadingToolbarProps {
  displayMode: DisplayMode;
  bilingualLayout: BilingualLayout;
  ipaDialect: IpaDialect;
  tapToLookup: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  isRefreshing: boolean;
  isAudioOpen: boolean;
  onChangeMode: (mode: DisplayMode) => void;
  onChangeLayout: (layout: BilingualLayout) => void;
  onChangeDialect: (dialect: IpaDialect) => void;
  onToggleLookup: () => void;
  onToggleWakeLock: () => void;
  onToggleAudio: () => void;
  onRefresh: () => void;
}

const MODES: Array<{ id: DisplayMode; label: string }> = [
  { id: 'en', label: 'EN' },
  { id: 'en-vi', label: 'EN + VI' },
  { id: 'en-ipa', label: 'EN + IPA' },
];

export function ReadingToolbar({
  displayMode,
  bilingualLayout,
  ipaDialect,
  tapToLookup,
  wakeLockActive,
  wakeLockSupported,
  isRefreshing,
  isAudioOpen,
  onChangeMode,
  onChangeLayout,
  onChangeDialect,
  onToggleLookup,
  onToggleWakeLock,
  onToggleAudio,
  onRefresh,
}: ReadingToolbarProps) {
  return (
    <div className="space-y-2.5 pb-3 border-b" style={{ borderColor: 'var(--reader-border)' }}>
      {/* Primary segmented toggle */}
      <div
        role="tablist"
        aria-label="Reading display mode"
        className="grid grid-cols-3 gap-1 p-1 rounded-xl"
        style={{ backgroundColor: 'var(--reader-surface)' }}
      >
        {MODES.map((m) => {
          const active = displayMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeMode(m.id)}
              className="min-h-[38px] px-2 rounded-lg text-[13px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--reader-rubric)]"
              style={
                active
                  ? {
                      backgroundColor: 'var(--reader-bg)',
                      color: 'var(--reader-rubric)',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                    }
                  : {
                      color: 'var(--reader-secondary)',
                    }
              }
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Contextual sub-controls row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          {displayMode === 'en-vi' && (
            <div
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg"
              style={{ backgroundColor: 'var(--reader-surface)' }}
            >
              <button
                type="button"
                onClick={() => onChangeLayout('stacked')}
                className="min-h-[32px] px-2.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={
                  bilingualLayout === 'stacked'
                    ? { backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }
                    : { color: 'var(--reader-secondary)' }
                }
              >
                Stacked
              </button>
              <button
                type="button"
                onClick={() => onChangeLayout('side-by-side')}
                className="min-h-[32px] px-2.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={
                  bilingualLayout === 'side-by-side'
                    ? { backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }
                    : { color: 'var(--reader-secondary)' }
                }
              >
                Side-by-Side
              </button>
            </div>
          )}

          {displayMode === 'en-ipa' && (
            <div
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg"
              style={{ backgroundColor: 'var(--reader-surface)' }}
            >
              <button
                type="button"
                onClick={() => onChangeDialect('us')}
                className="min-h-[32px] px-2.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={
                  ipaDialect === 'us'
                    ? { backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }
                    : { color: 'var(--reader-secondary)' }
                }
              >
                US IPA
              </button>
              <button
                type="button"
                onClick={() => onChangeDialect('uk')}
                className="min-h-[32px] px-2.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={
                  ipaDialect === 'uk'
                    ? { backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }
                    : { color: 'var(--reader-secondary)' }
                }
              >
                UK IPA
              </button>
            </div>
          )}

          {displayMode === 'en' && (
            <button
              type="button"
              onClick={onToggleLookup}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: tapToLookup ? 'var(--reader-surface)' : 'transparent',
                color: tapToLookup ? 'var(--reader-text)' : 'var(--reader-secondary)',
              }}
              aria-pressed={tapToLookup}
            >
              <BookA className="w-3.5 h-3.5" />
              <span>{tapToLookup ? 'Tap-to-Lookup On' : 'Lookup Off'}</span>
            </button>
          )}
        </div>

        {/* Right utility actions */}
        <div className="flex items-center gap-0.5">
          {displayMode !== 'en' && (
            <button
              type="button"
              onClick={onToggleLookup}
              aria-pressed={tapToLookup}
              aria-label={tapToLookup ? 'Turn off tap-to-lookup' : 'Turn on tap-to-lookup'}
              title={tapToLookup ? 'Tap-to-Lookup On' : 'Tap-to-Lookup Off'}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg transition-colors cursor-pointer"
              style={{
                color: tapToLookup ? 'var(--reader-rubric)' : 'var(--reader-secondary)',
              }}
            >
              <BookA className="w-[17px] h-[17px]" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={isAudioOpen ? 'Hide audio player' : 'Read aloud with audio player'}
            aria-pressed={isAudioOpen}
            title="Read aloud"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg transition-colors cursor-pointer"
            style={{
              color: isAudioOpen ? 'var(--reader-rubric)' : 'var(--reader-secondary)',
            }}
          >
            <Headphones className="w-[17px] h-[17px]" />
          </button>
          {wakeLockSupported && (
            <button
              type="button"
              onClick={onToggleWakeLock}
              aria-label={wakeLockActive ? 'Allow screen to dim' : 'Keep screen awake while praying'}
              aria-pressed={wakeLockActive}
              title={wakeLockActive ? 'Screen wake lock on' : 'Keep screen awake'}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg transition-colors cursor-pointer"
              style={{
                color: wakeLockActive ? 'var(--reader-rubric)' : 'var(--reader-secondary)',
              }}
            >
              <SunMedium className="w-[17px] h-[17px]" />
            </button>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh liturgical content"
            title="Refresh from Google Search"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-40"
            style={{ color: 'var(--reader-secondary)' }}
          >
            <RefreshCw className={`w-[16px] h-[16px] ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
