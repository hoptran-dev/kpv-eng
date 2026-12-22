import { tokenizeText } from '../utils/tokenizer';

interface TappableTextProps {
  text: string;
  tapEnabled: boolean;
  selectedWord?: string | null;
  onWordClick: (word: string, fullText: string) => void;
  className?: string;
  preserveNewlines?: boolean;
}

export function TappableText({
  text,
  tapEnabled,
  selectedWord,
  onWordClick,
  className = '',
  preserveNewlines = true,
}: TappableTextProps) {
  const lines = preserveNewlines ? text.split('\n') : [text];

  return (
    <span className={className}>
      {lines.map((line, lineIdx) => {
        if (preserveNewlines && line.trim() === '') {
          return <span key={lineIdx} className="block h-3" aria-hidden="true" />;
        }
        const isIndented = preserveNewlines && /^ {2,}/.test(line);
        const displayLine = isIndented ? line.replace(/^ +/, '') : line;
        const tokens = tokenizeText(displayLine);
        return (
          <span
            key={lineIdx}
            className={
              preserveNewlines
                ? `block${isIndented ? ' pl-5' : ''}`
                : undefined
            }
          >
            {tokens.map((tok, tokIdx) => {
              if (tok.type === 'symbol') {
                return (
                  <span
                    key={tokIdx}
                    className="rubric-text font-semibold mr-1 select-text"
                    aria-hidden={false}
                  >
                    {tok.value}
                  </span>
                );
              }
              if (tok.type === 'word' && tapEnabled && tok.cleanWord) {
                const isSelected =
                  selectedWord != null && selectedWord.toLowerCase() === tok.cleanWord;
                return (
                  <span
                    key={tokIdx}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onWordClick(tok.value, text);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        onWordClick(tok.value, text);
                      }
                    }}
                    className="inline cursor-pointer rounded-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--reader-rubric)] hover:bg-[var(--reader-rubric)]/10"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'rgba(139, 30, 36, 0.16)',
                            textDecoration: 'underline',
                            textDecorationColor: 'var(--reader-rubric)',
                            textUnderlineOffset: '3px',
                          }
                        : undefined
                    }
                  >
                    {tok.value}
                  </span>
                );
              }
              return <span key={tokIdx}>{tok.value}</span>;
            })}
          </span>
        );
      })}
    </span>
  );
}
