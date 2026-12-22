import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDisplayDate } from '../utils/liturgy';

interface TopHeaderProps {
  selectedDate: string;
  scrollProgress: number;
  showQuickMode: boolean;
  displayMode: 'en' | 'en-vi' | 'en-ipa';
  onPrevDate: () => void;
  onNextDate: () => void;
  onPickDate: (isoDate: string) => void;
  onOpenAppearance: () => void;
  onCycleDisplayMode: () => void;
}

const MODE_BADGE: Record<'en' | 'en-vi' | 'en-ipa', string> = {
  en: 'EN',
  'en-vi': 'VI',
  'en-ipa': 'IPA',
};

export function TopHeader({
  selectedDate,
  scrollProgress,
  showQuickMode,
  displayMode,
  onPrevDate,
  onNextDate,
  onPickDate,
  onOpenAppearance,
  onCycleDisplayMode,
}: TopHeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 w-full backdrop-blur-md border-b"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--reader-bg) 92%, transparent)',
        borderColor: 'var(--reader-border)',
      }}
    >
      <div className="flex items-center justify-between h-[52px] px-2 gap-1">
        {/* Date navigation cluster */}
        <div className="flex items-center min-w-0">
          <button
            type="button"
            onClick={onPrevDate}
            aria-label="Previous day"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg transition-opacity hover:opacity-75 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--reader-rubric)]"
            style={{ color: 'var(--reader-text)' }}
          >
            <ChevronLeft className="w-[18px] h-[18px]" />
          </button>

          <label className="relative flex items-center justify-center min-h-[44px] px-1.5 rounded-lg cursor-pointer hover:opacity-75 transition-opacity">
            <span
              className="text-[14px] font-semibold tracking-tight whitespace-nowrap truncate"
              style={{
                fontFamily: 'var(--reader-font-en)',
                color: 'var(--reader-text)',
                fontSize: '17px',
              }}
            >
              {formatDisplayDate(selectedDate, true)}
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onPickDate(e.target.value);
              }}
              aria-label="Select liturgical date"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={onNextDate}
            aria-label="Next day"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg transition-opacity hover:opacity-75 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--reader-rubric)]"
            style={{ color: 'var(--reader-text)' }}
          >
            <ChevronRight className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Reader quick controls */}
        <div className="flex items-center shrink-0">
          {showQuickMode && (
            <button
              type="button"
              onClick={onCycleDisplayMode}
              aria-label={`Switch reading mode, currently ${MODE_BADGE[displayMode]}`}
              title="Cycle EN / EN+VI / EN+IPA"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[12px] font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--reader-rubric)]"
              style={{ color: 'var(--reader-rubric)' }}
            >
              {MODE_BADGE[displayMode]}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAppearance}
            aria-label="Appearance and typography settings"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg font-semibold transition-opacity hover:opacity-75 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--reader-rubric)]"
            style={{
              fontFamily: 'var(--reader-font-en)',
              fontSize: '18px',
              color: 'var(--reader-text)',
            }}
          >
            Aa
          </button>
        </div>
      </div>

      {/* Subtle reading progress hairline */}
      <div
        className="h-[2px] w-full overflow-hidden"
        style={{ backgroundColor: 'transparent' }}
        aria-hidden="true"
      >
        <div
          className="h-full origin-left transition-transform duration-150 ease-out"
          style={{
            backgroundColor: 'var(--reader-rubric)',
            transform: `scaleX(${Math.min(1, Math.max(0, scrollProgress))})`,
            opacity: scrollProgress > 0.01 ? 0.85 : 0,
          }}
        />
      </div>
    </header>
  );
}
