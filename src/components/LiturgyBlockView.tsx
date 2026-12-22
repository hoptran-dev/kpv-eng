import type {
  BilingualLayout,
  DisplayMode,
  IpaLineItem,
  LiturgicalBlock,
} from '../types/liturgy';
import { TappableText } from './TappableText';

interface LiturgyBlockViewProps {
  block: LiturgicalBlock;
  displayMode: DisplayMode;
  bilingualLayout: BilingualLayout;
  viText?: string;
  viLoading?: boolean;
  ipaLines?: IpaLineItem[];
  ipaLoading?: boolean;
  tapToLookup: boolean;
  selectedWord?: string | null;
  onWordClick: (word: string, fullText: string) => void;
}

export function LiturgyBlockView({
  block,
  displayMode,
  bilingualLayout,
  viText,
  viLoading,
  ipaLines,
  ipaLoading,
  tapToLookup,
  selectedWord,
  onWordClick,
}: LiturgyBlockViewProps) {
  const isRubric = block.kind === 'rubric';
  const isNote = block.kind === 'note';
  const isAntiphon = block.kind === 'antiphon';
  const isPoetic = block.kind === 'psalm' || block.kind === 'hymn' || block.kind === 'canticle';

  if (isRubric) {
    return (
      <p
        className="text-[13.5px] italic leading-relaxed"
        style={{ color: 'var(--reader-rubric)', fontFamily: 'var(--reader-font-en)' }}
      >
        {block.label ? <span className="font-semibold not-italic mr-1.5">{block.label}</span> : null}
        {block.text}
      </p>
    );
  }

  if (isNote) {
    return (
      <p
        className="text-[13px] leading-relaxed italic py-2 px-3 rounded-xl"
        style={{
          color: 'var(--reader-secondary)',
          backgroundColor: 'var(--reader-surface)',
        }}
      >
        {block.text}
      </p>
    );
  }

  const labelEl =
    block.label || block.reference ? (
      <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 mb-1">
        {block.label && (
          <span
            className="text-[12.5px] font-semibold tracking-wide"
            style={{ color: 'var(--reader-rubric)', fontFamily: 'var(--reader-font-en)' }}
          >
            {block.label}
          </span>
        )}
        {block.reference && (
          <span
            className="text-[12px] tabular-nums"
            style={{ color: 'var(--reader-secondary)' }}
          >
            {block.reference}
          </span>
        )}
      </div>
    ) : null;

  // EN + IPA Interlinear mode
  if (displayMode === 'en-ipa') {
    if (ipaLoading && !ipaLines) {
      return (
        <div className="space-y-2">
          {labelEl}
          <div className="reader-text-en">
            <TappableText
              text={block.text}
              tapEnabled={tapToLookup}
              selectedWord={selectedWord}
              onWordClick={onWordClick}
              preserveNewlines={isPoetic || block.text.includes('\n')}
            />
          </div>
          <div className="space-y-1.5 pt-1" aria-label="Loading phonetic transcription">
            <div className="h-3 w-4/5 rounded shimmer-bar" />
            <div className="h-3 w-3/5 rounded shimmer-bar" />
          </div>
        </div>
      );
    }

    if (ipaLines && ipaLines.length > 0) {
      return (
        <div className="space-y-1">
          {labelEl}
          <div className="space-y-2.5">
            {ipaLines.map((line) => (
              <div key={line.id} className="space-y-0.5">
                <div className={`reader-text-en ${isAntiphon ? 'italic' : ''}`}>
                  <TappableText
                    text={line.en}
                    tapEnabled={tapToLookup}
                    selectedWord={selectedWord}
                    onWordClick={onWordClick}
                    preserveNewlines={false}
                  />
                </div>
                <div className="reader-text-ipa break-words">{line.ipa}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }
  }

  // EN + VI Parallel mode
  if (displayMode === 'en-vi') {
    const englishContent = (
      <div className={`reader-text-en ${isAntiphon ? 'italic' : ''}`}>
        <TappableText
          text={block.text}
          tapEnabled={tapToLookup}
          selectedWord={selectedWord}
          onWordClick={onWordClick}
          preserveNewlines={isPoetic || block.text.includes('\n')}
        />
      </div>
    );

    const vietnameseContent =
      viLoading && !viText ? (
        <div className="space-y-1.5 pt-1" aria-label="Loading Vietnamese translation">
          <div className="h-3.5 w-11/12 rounded shimmer-bar" />
          <div className="h-3.5 w-3/4 rounded shimmer-bar" />
        </div>
      ) : viText ? (
        <div className="reader-text-vi whitespace-pre-line">{viText}</div>
      ) : null;

    if (bilingualLayout === 'side-by-side') {
      return (
        <div>
          {labelEl}
          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-1 pb-2 border-b"
            style={{ borderColor: 'color-mix(in srgb, var(--reader-border) 60%, transparent)' }}
          >
            <div>{englishContent}</div>
            <div>{vietnameseContent}</div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        {labelEl}
        {englishContent}
        {vietnameseContent && (
          <div
            className="pt-1.5 pb-2 border-b"
            style={{ borderColor: 'color-mix(in srgb, var(--reader-border) 55%, transparent)' }}
          >
            {vietnameseContent}
          </div>
        )}
      </div>
    );
  }

  // Pure EN mode
  return (
    <div className={isPoetic ? 'space-y-1' : ''}>
      {labelEl}
      <div className={`reader-text-en ${isAntiphon ? 'italic' : ''}`}>
        <TappableText
          text={block.text}
          tapEnabled={tapToLookup}
          selectedWord={selectedWord}
          onWordClick={onWordClick}
          preserveNewlines={isPoetic || block.text.includes('\n')}
        />
      </div>
    </div>
  );
}
