import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import { OFFICIAL_LINKS } from '../data/defaults';

interface AudioPlayerBarProps {
  isOpen: boolean;
  isPlaying: boolean;
  rate: number;
  title: string;
  audioUrl?: string;
  sourceUrl?: string;
  supported: boolean;
  onTogglePlay: () => void;
  onChangeRate: (rate: number) => void;
  onClose: () => void;
}

const RATES = [0.75, 0.8, 1, 1.15];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AudioPlayerBar({
  isOpen,
  isPlaying,
  rate,
  title,
  audioUrl,
  sourceUrl,
  supported,
  onTogglePlay,
  onChangeRate,
  onClose,
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [mp3Playing, setMp3Playing] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = rate;
  }, [rate, audioUrl]);

  useEffect(() => {
    // Reset audio state when switching Hours or closing
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setMp3Playing(false);
    setCurrentTime(0);
    setDuration(0);
  }, [audioUrl, isOpen]);

  if (!isOpen) return null;

  const nextRate = () => {
    const idx = RATES.indexOf(rate);
    onChangeRate(RATES[(idx + 1) % RATES.length]);
  };

  const handleToggleMp3 = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      try {
        el.playbackRate = rate;
        await el.play();
        setMp3Playing(true);
      } catch {
        setMp3Playing(false);
      }
    } else {
      el.pause();
      setMp3Playing(false);
    }
  };

  const handleSkip = (deltaSec: number) => {
    const el = audioRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(duration || 0, el.currentTime + deltaSec));
    el.currentTime = next;
    setCurrentTime(next);
  };

  const handleClose = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setMp3Playing(false);
    onClose();
  };

  // Official DivineOffice.org MP3 Audio Player mode
  if (audioUrl) {
    return (
      <div
        className="fixed bottom-[68px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[488px] z-35 rounded-2xl px-3.5 py-2.5 shadow-lg border space-y-2"
        style={{
          backgroundColor: 'var(--reader-surface)',
          borderColor: 'var(--reader-border)',
          color: 'var(--reader-text)',
        }}
        role="region"
        aria-label="Official Divine Office audio player"
      >
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          onEnded={() => setMp3Playing(false)}
          onPause={() => setMp3Playing(false)}
          onPlay={() => setMp3Playing(true)}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleToggleMp3()}
              aria-label={mp3Playing ? 'Pause official audio' : 'Play official audio'}
              className="w-[40px] h-[40px] shrink-0 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: 'var(--reader-rubric)', color: '#FFFFFF' }}
            >
              {mp3Playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => handleSkip(-20)}
              aria-label="Rewind 20 seconds"
              className="min-w-[38px] h-[36px] px-1.5 rounded-lg flex items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer hover:opacity-75"
              style={{ color: 'var(--reader-secondary)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>20</span>
            </button>
            <button
              type="button"
              onClick={() => handleSkip(30)}
              aria-label="Forward 30 seconds"
              className="min-w-[38px] h-[36px] px-1.5 rounded-lg flex items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer hover:opacity-75"
              style={{ color: 'var(--reader-secondary)' }}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>30</span>
            </button>
          </div>

          <div className="flex-1 min-w-0 text-center hidden sm:block">
            <p className="text-[12.5px] font-medium truncate">{title}</p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={nextRate}
              aria-label={`Change playback speed, currently ${rate}x`}
              className="min-w-[44px] min-h-[34px] px-2 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer"
              style={{ backgroundColor: 'var(--reader-bg)', color: 'var(--reader-text)' }}
            >
              {rate === 1 ? '1x' : `${rate}x`}
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close audio player"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg cursor-pointer hover:opacity-70"
              style={{ color: 'var(--reader-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] tabular-nums" style={{ color: 'var(--reader-secondary)' }}>
          <span>{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={1}
            value={currentTime}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (audioRef.current) audioRef.current.currentTime = next;
              setCurrentTime(next);
            }}
            aria-label="Seek official Divine Office audio"
            className="flex-1 h-1.5 liturgy-slider cursor-pointer"
          />
          <span>{duration > 0 ? formatTime(duration) : '--:--'}</span>
        </div>
      </div>
    );
  }

  // Web Speech API fallback (for Mass Readings or offline without MP3)
  return (
    <div
      className="fixed bottom-[68px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[488px] z-35 rounded-2xl px-3 py-2 shadow-lg border flex items-center gap-2.5"
      style={{
        backgroundColor: 'var(--reader-surface)',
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
          href={sourceUrl || OFFICIAL_LINKS.divineOffice}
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
        onClick={handleClose}
        aria-label="Close audio player"
        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg cursor-pointer hover:opacity-70"
        style={{ color: 'var(--reader-secondary)' }}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
