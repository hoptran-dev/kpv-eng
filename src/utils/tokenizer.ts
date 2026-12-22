import type { TextToken } from '../types/liturgy';

const LITURGICAL_SYMBOL_REGEX = /^([℣℟✠†*—]+)\.?$/;

// Matches liturgical symbols (with optional trailing dot or em-dash response marker), English words with internal apostrophes/hyphens, or separators
const TOKEN_PATTERN =
  /([℣℟✠†*]\.?|—|[A-Za-z]+(?:['’\-][A-Za-z]+)*|[^A-Za-z℣℟✠†*—]+)/g;

export function tokenizeText(input: string): TextToken[] {
  if (!input) return [];
  const matches = input.match(TOKEN_PATTERN);
  if (!matches) return [{ type: 'separator', value: input }];

  return matches.map((segment) => {
    if (LITURGICAL_SYMBOL_REGEX.test(segment)) {
      return { type: 'symbol', value: segment };
    }
    if (/^[A-Za-z]/.test(segment)) {
      const normalized = segment.replace(/’/g, "'").toLowerCase();
      return {
        type: 'word',
        value: segment,
        cleanWord: normalized,
      };
    }
    return { type: 'separator', value: segment };
  });
}

export function extractSentenceContext(fullText: string, word: string): string {
  const cleaned = fullText.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 220) return cleaned;

  const target = word.toLowerCase();
  const sentences = cleaned.split(/(?<=[.!?;\n])\s+/);
  const matching = sentences.find((s) => s.toLowerCase().includes(target));
  if (matching) {
    return matching.length > 260 ? `${matching.slice(0, 257).trim()}...` : matching;
  }

  return `${cleaned.slice(0, 220).trim()}...`;
}

export function hashShort(value: string): string {
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}
