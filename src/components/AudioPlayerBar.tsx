import { ExternalLink, Pause, Play, X } from 'lucide-react';
import { OFFICIAL_LINKS } from '../data/defaults';

interface AudioPlayerBarProps {
  isOpen: boolean;
  isPlaying: boolean;
  rate: number;
  title: string;
  supported: boolean;
  onTogglePlay: () => void;
  onChangeRate: (rate: number) => void;
  onClose: () => void;
}

const RATES = [0.75, 0.8, 1, 1.15];

export function AudioPlayerBar({
  isOpen,
  isPlaying,
  rate,
  title,
  supported,
  onTogglePlay,
  onChangeRate,
  onClose,
}: AudioPlayerBarProps) {
  if (!isOpen) return null;

  const nextRate = () => {
    const idx = RATES.indexOf(rate);
    onChangeRate(RATES[(idx + 1) % RATES.length]);
  };

  return (
    <div
      className="fixed bottom-[68px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[488px] z-35 rounded-2xl px-3 py-2 shadow-lg border flex items-center gap-2.5 backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--reader-surface) 95%, transparent)',
        borderColor: 'var(--reader-border)',
        color: 'var(--reader-text)',
      }}
      role="region"
      aria-label="Audio read-aloud controls"
    >
      <button
        type="button"
        onClick={onTogglePlay}
        disabled={!supported}
        aria-label={isPlaying ? 'Pause reading aloud' : 'Play reading aloud'}
        className="w-[40px] h-[40px] shrink-0 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-40"
        style={{ backgroundColor: 'var(--reader-rubric)', color: '#FFFFFF' }}
      >
        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium truncate">{title}</p>
        <a
          href={OFFICIAL_LINKS.divineOffice}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11.5px] hover:underline"
          style={{ color: 'var(--reader-secondary)' }}
        >
          <span>Official audio on DivineOffice.org</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <button
        type="button"
        onClick={nextRate}
        aria-label={`Change playback speed, currently ${rate}x`}
        className="min-w-[44px] min-h-[36px] px-2 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer"
        style={{ backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }}
      >
        {rate === 1 ? '1x' : `${rate}x`}
      </button>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close audio player"
        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg cursor-pointer hover:opacity-70"
        style={{ color: 'var(--reader-secondary)' }}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
