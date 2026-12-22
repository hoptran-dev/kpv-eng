import { Bookmark, BookmarkCheck, Volume2, X } from 'lucide-react';
import type { WordLookupResult } from '../types/liturgy';
import { speakWord } from '../utils/speech';

interface DictionarySheetProps {
  isOpen: boolean;
  word: string;
  contextSentence: string;
  result: WordLookupResult | null;
  loading: boolean;
  error: string | null;
  isSaved: boolean;
  preferredDialect: 'us' | 'uk';
  onClose: () => void;
  onRetry: () => void;
  onToggleSave: () => void;
}

export function DictionarySheet({
  isOpen,
  word,
  contextSentence,
  result,
  loading,
  error,
  isSaved,
  preferredDialect,
  onClose,
  onRetry,
  onToggleSave,
}: DictionarySheetProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Dictionary lookup for ${word}`}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close dictionary popup"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 cursor-pointer"
      />

      {/* Sheet */}
      <div
        className="relative w-full max-w-lg rounded-t-3xl px-5 pt-2.5 pb-6 shadow-xl border-t max-h-[82vh] overflow-y-auto animate-sheet-up"
        style={{
          backgroundColor: 'var(--reader-bg)',
          borderColor: 'var(--reader-border)',
          color: 'var(--reader-text)',
        }}
      >
        {/* Drag handle */}
        <div
          className="w-10 h-1 rounded-full mx-auto mb-3 opacity-25"
          style={{ backgroundColor: 'var(--reader-text)' }}
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--reader-border)' }}>
          <div className="min-w-0">
            <h2
              className="text-[26px] leading-tight font-semibold tracking-tight break-words"
              style={{ fontFamily: 'var(--reader-font-en)' }}
            >
              {result?.word || word}
            </h2>
            {result && (
              <p className="text-[13px] mt-0.5" style={{ color: 'var(--reader-secondary)' }}>
                <span>{result.partOfSpeech}</span>
                {result.lemma && result.lemma.toLowerCase() !== result.word.toLowerCase() && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>Base: {result.lemma}</span>
                  </>
                )}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dictionary"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-full hover:opacity-70 transition-opacity cursor-pointer"
            style={{ color: 'var(--reader-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="pt-4 space-y-4">
          {loading && (
            <div className="space-y-3" aria-label="Looking up definition">
              <div className="h-4 w-2/3 rounded shimmer-bar" />
              <div className="h-12 w-full rounded-xl shimmer-bar" />
              <div className="h-4 w-5/6 rounded shimmer-bar" />
              <div className="h-4 w-3/5 rounded shimmer-bar" />
            </div>
          )}

          {error && !loading && (
            <div className="space-y-3 py-2">
              <p className="text-[14px]" style={{ color: 'var(--reader-rubric)' }}>
                {error}
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[44px] px-4 rounded-xl text-[14px] font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--reader-rubric)',
                  color: '#FFFFFF',
                }}
              >
                Try Again
              </button>
            </div>
          )}

          {result && !loading && (
            <>
              {/* IPA + Audio Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 text-[13.5px]" style={{ fontFamily: '"IBM Plex Mono", monospace' }}>
                  {result.ipaUs && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase" style={{ color: 'var(--reader-rubric)' }}>
                        US
                      </span>
                      <span style={{ color: 'var(--reader-secondary)' }}>{result.ipaUs}</span>
                    </div>
                  )}
                  {result.ipaUk && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase" style={{ color: 'var(--reader-secondary)' }}>
                        UK
                      </span>
                      <span style={{ color: 'var(--reader-secondary)' }}>{result.ipaUk}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakWord(result.word, 1.0, preferredDialect)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-[13px] font-medium cursor-pointer transition-opacity hover:opacity-80"
                    style={{
                      backgroundColor: 'var(--reader-surface)',
                      color: 'var(--reader-text)',
                    }}
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>1.0x</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakWord(result.word, 0.75, preferredDialect)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-[13px] font-medium cursor-pointer transition-opacity hover:opacity-80"
                    style={{
                      backgroundColor: 'var(--reader-surface)',
                      color: 'var(--reader-secondary)',
                    }}
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>0.75x</span>
                  </button>
                </div>
              </div>

              {/* Vietnamese Meanings */}
              <div
                className="p-3.5 rounded-2xl space-y-2"
                style={{ backgroundColor: 'var(--reader-surface)' }}
              >
                <div>
                  <p className="text-[11.5px] font-semibold mb-0.5" style={{ color: 'var(--reader-rubric)' }}>
                    Liturgical / Contextual Meaning
                  </p>
                  <p className="text-[16px] font-medium leading-snug" style={{ color: 'var(--reader-text)' }}>
                    {result.viLiturgical}
                  </p>
                </div>
                <div className="pt-2 border-t" style={{ borderColor: 'var(--reader-border)' }}>
                  <p className="text-[11.5px] mb-0.5" style={{ color: 'var(--reader-secondary)' }}>
                    Everyday Meaning
                  </p>
                  <p className="text-[14.5px] leading-snug" style={{ color: 'var(--reader-secondary)' }}>
                    {result.viEveryday}
                  </p>
                </div>
              </div>

              {/* Example & Note */}
              {result.example && (
                <div>
                  <p className="text-[12px] font-medium mb-1" style={{ color: 'var(--reader-secondary)' }}>
                    Example
                  </p>
                  <p
                    className="text-[15.5px] italic leading-relaxed"
                    style={{ fontFamily: 'var(--reader-font-en)' }}
                  >
                    “{result.example}”
                  </p>
                </div>
              )}

              {result.note && (
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--reader-secondary)' }}>
                  {result.note}
                </p>
              )}

              {contextSentence && (
                <p className="text-[12.5px] leading-relaxed pt-1 border-t" style={{ borderColor: 'var(--reader-border)', color: 'var(--reader-secondary)' }}>
                  Context: “{contextSentence}”
                </p>
              )}

              {/* Save to Vocab */}
              <button
                type="button"
                onClick={onToggleSave}
                className="w-full min-h-[46px] rounded-xl flex items-center justify-center gap-2 text-[14.5px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
                style={
                  isSaved
                    ? {
                        backgroundColor: 'var(--reader-surface)',
                        color: 'var(--reader-rubric)',
                      }
                    : {
                        backgroundColor: 'var(--reader-rubric)',
                        color: '#FFFFFF',
                      }
                }
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-[18px] h-[18px]" />
                    <span>Saved to Vocab</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-[18px] h-[18px]" />
                    <span>Save to Vocab</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
