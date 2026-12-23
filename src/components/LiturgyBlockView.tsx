import type {
  DisplayMode,
  IpaLineItem,
  LiturgicalBlock,
} from '../types/liturgy';
import { TappableText } from './TappableText';

interface LiturgyBlockViewProps {
  block: LiturgicalBlock;
  displayMode: DisplayMode;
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
  const isPoetic =
    block.kind === 'psalm' ||
    block.kind === 'hymn' ||
    block.kind === 'canticle' ||
    block.kind === 'responsory' ||
    block.kind === 'versicle';
  const keepOriginalLines = Boolean(block.preserveLines) || isPoetic || block.text.includes('\n');
  const enBaseClass = `reader-text-en ${keepOriginalLines ? 'liturgy-preserve-lines' : ''} ${
    isAntiphon ? 'italic' : ''
  }`;

  if (isRubric) {
    const lines = block.text.split('\n');
    return (
      <div
        className={`${block.centered ? 'text-center py-1' : 'text-left'} space-y-0.5 text-[14.5px] leading-snug`}
        style={{ fontFamily: 'var(--reader-font-en)' }}
      >
        {block.label && (
          <p className="font-medium" style={{ color: 'var(--reader-rubric)' }}>
            {block.label}
          </p>
        )}
        {lines.map((line, idx) => {
          const isSubEpigraph =
            block.centered && ((block.label && idx >= 1) || (!block.label && idx >= 2));
          return (
            <p
              key={idx}
              className={isSubEpigraph ? 'italic text-[13.5px]' : ''}
              style={{
                color: isSubEpigraph ? 'var(--reader-secondary)' : 'var(--reader-rubric)',
              }}
            >
              {line}
            </p>
          );
        })}
      </div>
    );
  }

  if (isNote) {
    return (
      <p
        className="text-[13.5px] leading-relaxed italic py-2 px-3 rounded-xl whitespace-pre-line"
        style={{
          color: 'var(--reader-secondary)',
          backgroundColor: 'var(--reader-surface)',
          fontFamily: 'var(--reader-font-en)',
        }}
      >
        {block.text}
      </p>
    );
  }

  const labelEl =
    block.label || block.reference ? (
      <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 mb-0.5">
        {block.label && (
          <span
            className="text-[13.5px] font-medium"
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
          <div className={enBaseClass}>
            <TappableText
              text={block.text}
              tapEnabled={tapToLookup}
              selectedWord={selectedWord}
              onWordClick={onWordClick}
              preserveNewlines={keepOriginalLines}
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
          <div className="space-y-2">
            {ipaLines.map((line) => (
              <div key={line.id} className="space-y-0.5">
                <div className={`reader-text-en liturgy-preserve-lines ${isAntiphon ? 'italic' : ''}`}>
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

  // EN + VI Parallel mode — always English on top, Vietnamese directly below (paragraph by paragraph)
  if (displayMode === 'en-vi') {
    const enParagraphs = block.text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const viParagraphs = viText
      ? viText
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
      : [];

    // If a block contains multiple paragraphs and Vietnamese has matching paragraphs, interleave per paragraph
    if (enParagraphs.length > 1 && viParagraphs.length === enParagraphs.length) {
      return (
        <div className="space-y-5">
          {labelEl}
          {enParagraphs.map((enPara, idx) => (
            <div key={idx} className="space-y-2">
              <div className={enBaseClass}>
                <TappableText
                  text={enPara}
                  tapEnabled={tapToLookup}
                  selectedWord={selectedWord}
                  onWordClick={onWordClick}
                  preserveNewlines={keepOriginalLines}
                />
              </div>
              <div
                className="pl-3 py-0.5 border-l-2"
                style={{
                  borderColor: 'color-mix(in srgb, var(--reader-rubric) 32%, transparent)',
                }}
              >
                <div className="reader-text-vi liturgy-preserve-lines">{viParagraphs[idx]}</div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    const englishContent = (
      <div className={enBaseClass}>
        <TappableText
          text={block.text}
          tapEnabled={tapToLookup}
          selectedWord={selectedWord}
          onWordClick={onWordClick}
          preserveNewlines={keepOriginalLines}
        />
      </div>
    );

    const vietnameseContent =
      viLoading && !viText ? (
        <div className="space-y-1.5 py-0.5" aria-label="Loading Vietnamese translation">
          <div className="h-3.5 w-11/12 rounded shimmer-bar" />
          <div className="h-3.5 w-3/4 rounded shimmer-bar" />
        </div>
      ) : viText ? (
        <div className="reader-text-vi liturgy-preserve-lines">{viText}</div>
      ) : null;

    return (
      <div className="space-y-2">
        {labelEl}
        {englishContent}
        {vietnameseContent && (
          <div
            className="pl-3 py-0.5 border-l-2"
            style={{
              borderColor: 'color-mix(in srgb, var(--reader-rubric) 32%, transparent)',
            }}
          >
            {vietnameseContent}
          </div>
        )}
      </div>
    );
  }

  // Pure EN mode
  return (
    <div>
      {labelEl}
      <div className={enBaseClass}>
        <TappableText
          text={block.text}
          tapEnabled={tapToLookup}
          selectedWord={selectedWord}
          onWordClick={onWordClick}
          preserveNewlines={keepOriginalLines}
        />
      </div>
    </div>
  );
}
