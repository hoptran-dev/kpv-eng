// Shared pure helpers for reverent Catholic Vietnamese liturgical translation
// Used by both the Express/Gemini server and the standalone GitHub Pages static client.

const TRADITIONAL_VI_PAIRS: Array<[string, string]> = [
  [
    'God, come to my assistance.\n— Lord, make haste to help me.',
    'Lạy Chúa Trời, xin tới giúp con.\n— Muôn lạy Chúa, xin mau phù trợ.',
  ],
  [
    '℣. God, come to my assistance.\n℟. Lord, make haste to help me.',
    '℣. Lạy Chúa Trời, xin tới giúp con.\n℟. Muôn lạy Chúa, xin mau phù trợ.',
  ],
  [
    'Lord, open my lips.\n— And my mouth will proclaim your praise.',
    'Lạy Chúa, xin mở miệng con.\n— Cho con cất tiếng ngợi khen Ngài.',
  ],
  [
    '℣. Lord, open my lips.\n℟. And my mouth will proclaim your praise.',
    '℣. Lạy Chúa, xin mở miệng con.\n℟. Cho con cất tiếng ngợi khen Ngài.',
  ],
  [
    'Glory to the Father, and to the Son, and to the Holy Spirit:\n— as it was in the beginning, is now, and will be for ever. Amen. Alleluia.',
    'Sáng danh Đức Chúa Cha, và Đức Chúa Con, và Đức Chúa Thánh Thần:\n— như đã có trước vô cùng, và bây giờ, và hằng có, và đời đời chẳng cùng. Amen. Halêluia.',
  ],
  [
    'Glory to the Father, and to the Son, and to the Holy Spirit:\n— as it was in the beginning, is now, and will be for ever. Amen.',
    'Sáng danh Đức Chúa Cha, và Đức Chúa Con, và Đức Chúa Thánh Thần:\n— như đã có trước vô cùng, và bây giờ, và hằng có, và đời đời chẳng cùng. Amen.',
  ],
  [
    'Glory to the Father, and to the Son, and to the Holy Spirit:\nas it was in the beginning, is now, and will be for ever. Amen.',
    'Sáng danh Đức Chúa Cha, và Đức Chúa Con, và Đức Chúa Thánh Thần:\nnhư đã có trước vô cùng, và bây giờ, và hằng có, và đời đời chẳng cùng. Amen.',
  ],
  [
    'Our Father, who art in heaven,\nhallowed be thy name;\nthy kingdom come,\nthy will be done\non earth as it is in heaven.\nGive us this day our daily bread,\nand forgive us our trespasses,\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
    'Lạy Cha chúng con ở trên trời,\nchúng con nguyện danh Cha cả sáng,\nnước Cha trị đến,\ný Cha thể hiện dưới đất cũng như trên trời.\nXin Cha cho chúng con hôm nay lương thực hằng ngày,\nvà tha nợ chúng con\nnhư chúng con cũng tha kẻ có nợ chúng con.\nXin chớ để chúng con sa chước cám dỗ,\nnhưng cứu chúng con cho khỏi sự dữ. Amen.',
  ],
  [
    'May the Lord bless us, protect us from all evil, and bring us to everlasting life.\n— Amen.',
    'Xin Chúa chúc lành cho chúng ta, gìn giữ chúng ta khỏi mọi sự dữ, và dẫn đưa chúng ta đến sự sống muôn đời.\n— Amen.',
  ],
  [
    'May the Lord bless us, protect us from all evil, and bring us to everlasting life.\n℟. Amen.',
    'Xin Chúa chúc lành cho chúng ta, gìn giữ chúng ta khỏi mọi sự dữ, và dẫn đưa chúng ta đến sự sống muôn đời.\n℟. Amen.',
  ],
  [
    'May the all-powerful Lord grant us a restful night and a peaceful death.\n— Amen.',
    'Xin Chúa toàn năng ban cho chúng ta một đêm bình an và một giờ lâm chung hạnh phúc.\n— Amen.',
  ],
  [
    'May the all-powerful Lord grant us a restful night and a peaceful death.\n℟. Amen.',
    'Xin Chúa toàn năng ban cho chúng ta một đêm bình an và một giờ lâm chung hạnh phúc.\n℟. Amen.',
  ],
  ['The word of the Lord.', 'Đó là lời Chúa.'],
  ['Thanks be to God.', 'Tạ ơn Chúa.'],
  ['℟. Thanks be to God.', '℟. Tạ ơn Chúa.'],
  ['The Word of the Lord.\n℟. Thanks be to God.', 'Đó là lời Chúa.\n℟. Tạ ơn Chúa.'],
  ['The Gospel of the Lord.', 'Đó là lời Chúa.'],
  ['Praise to you, Lord Jesus Christ.', 'Lạy Chúa Kitô, ngợi khen Chúa.'],
  ['℟. Praise to you, Lord Jesus Christ.', '℟. Lạy Chúa Kitô, ngợi khen Chúa.'],
  [
    'Praise to you, Lord Jesus Christ, King of endless glory!',
    'Lạy Chúa Kitô, là Vua vinh hiển muôn đời, ngợi khen Chúa!',
  ],
  [
    '℟. Praise to you, Lord Jesus Christ, King of endless glory!',
    '℟. Lạy Chúa Kitô, là Vua vinh hiển muôn đời, ngợi khen Chúa!',
  ],
  [
    'The Gospel of the Lord.\n℟. Praise to you, Lord Jesus Christ.',
    'Đó là lời Chúa.\n℟. Lạy Chúa Kitô, ngợi khen Chúa.',
  ],
  ['Glory to you, O Lord.', 'Lạy Chúa, vinh danh Chúa.'],
  ['℟. Glory to you, O Lord.', '℟. Lạy Chúa, vinh danh Chúa.'],
  ['The Lord be with you.', 'Chúa ở cùng anh chị em.'],
  ['And with your spirit.', 'Và ở cùng cha.'],
  ['℟. And with your spirit.', '℟. Và ở cùng cha.'],
  ['— Amen.', '— Amen.'],
  ['℟. Amen.', '℟. Amen.'],
  ['R. Amen.', '℟. Amen.'],
  ['Amen.', 'Amen.'],
  ['Alleluia.', 'Halêluia.'],
  ['℟. Alleluia.', '℟. Halêluia.'],
  ['R. Alleluia.', '℟. Halêluia.'],
  ['Alleluia, alleluia.', 'Halêluia, halêluia.'],
  ['℟. Alleluia, alleluia.', '℟. Halêluia, halêluia.'],
  ['R. Alleluia, alleluia.', '℟. Halêluia, halêluia.'],
];

function canonicalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/\r?\n+/g, ' ')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

const CANONICAL_TRADITIONAL_MAP = new Map<string, string>(
  TRADITIONAL_VI_PAIRS.map(([en, vi]) => [canonicalizeForMatch(en), vi])
);

export function matchTraditionalVi(englishText: string): string | null {
  const key = canonicalizeForMatch(englishText);
  return CANONICAL_TRADITIONAL_MAP.get(key) ?? null;
}

const INVALID_TRANSLATION_PATTERNS = [
  /MYMEMORY WARNING/i,
  /QUERY LENGTH LIMIT EXCEEDED/i,
  /PLEASE SELECT TWO DISTINCT LANGUAGES/i,
  /INVALID SOURCE LANGUAGE/i,
  /YOU USED ALL AVAILABLE FREE TRANSLATIONS/i,
  /<!doctype html/i,
  /<html[\s>]/i,
];

const UNIVERSAL_LITURGICAL_ACCLAMATION =
  /^(?:[℣℟rv]\.\s*|—\s*)?(?:(?:amen|alleluia|halêluia)(?:[\s,.;:!–—-]+|$))+$/i;

/**
 * Validates that a Vietnamese translation candidate is genuine and not an upstream
 * error banner, HTML page, or untranslated English fallback.
 */
export function isValidVietnameseTranslation(sourceEn: string, candidateVi: string): boolean {
  const cleaned = (candidateVi || '').trim();
  if (!cleaned) return false;

  for (const pattern of INVALID_TRANSLATION_PATTERNS) {
    if (pattern.test(cleaned)) return false;
  }

  const normEn = canonicalizeForMatch(sourceEn);
  const normVi = canonicalizeForMatch(cleaned);

  if (UNIVERSAL_LITURGICAL_ACCLAMATION.test(normEn)) {
    return true;
  }

  // Reject if upstream silently echoed the English input verbatim (for texts > 12 chars)
  if (normEn.length > 12 && normEn === normVi) {
    return false;
  }

  return true;
}

/**
 * Splits a block into <= maxChars chunks while respecting poetic line breaks
 * AND long single-line prose sentences (so APIs with 500-char limits never fail).
 */
export function splitTextForTranslation(text: string, maxChars = 360): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];

  const rawLines = trimmed.split('\n');
  const pieces: string[] = [];

  for (const line of rawLines) {
    const cleanLine = line.trim();
    if (!cleanLine) continue;

    if (cleanLine.length <= maxChars) {
      pieces.push(cleanLine);
      continue;
    }

    // Split long prose line on sentence boundaries first
    const sentences = cleanLine.split(/(?<=[.!?;:])\s+/);
    let buf = '';
    for (const sentence of sentences) {
      if (sentence.length > maxChars) {
        if (buf) {
          pieces.push(buf);
          buf = '';
        }
        // Fallback word-level split for extremely long single sentences
        const words = sentence.split(/\s+/);
        let wordBuf = '';
        for (const w of words) {
          if (wordBuf && wordBuf.length + w.length + 1 > maxChars) {
            pieces.push(wordBuf);
            wordBuf = w;
          } else {
            wordBuf = wordBuf ? `${wordBuf} ${w}` : w;
          }
        }
        if (wordBuf) pieces.push(wordBuf);
      } else if (buf && buf.length + sentence.length + 1 > maxChars) {
        pieces.push(buf);
        buf = sentence;
      } else {
        buf = buf ? `${buf} ${sentence}` : sentence;
      }
    }
    if (buf) pieces.push(buf);
  }

  // Re-group short poetic lines into <= maxChars batches joined by \n
  const batches: string[] = [];
  let current = '';
  for (const piece of pieces) {
    if (current && current.length + piece.length + 1 > maxChars) {
      batches.push(current);
      current = piece;
    } else {
      current = current ? `${current}\n${piece}` : piece;
    }
  }
  if (current) batches.push(current);

  return batches;
}

/**
 * Cleans translated Vietnamese text so stray double newlines never appear inside a stanza
 * when the English source uses single newlines.
 */
export function normalizeTranslatedText(sourceEn: string, translatedVi: string): string {
  const sourceHasBlankLines = /\n\s*\n/.test(sourceEn);
  let cleaned = translatedVi.replace(/\r\n/g, '\n').trim();
  if (!sourceHasBlankLines) {
    cleaned = cleaned.replace(/\n{2,}/g, '\n');
  } else {
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  }
  return cleaned
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n');
}

/**
 * Extracts translated text from Google Translate GTX JSON payload:
 * [ [ ["translated segment", "source segment", ...], ... ], ... ]
 */
export function parseGoogleGtxResponse(payload: unknown): string | null {
  if (!Array.isArray(payload) || !Array.isArray(payload[0])) return null;
  const parts: string[] = [];
  for (const segment of payload[0]) {
    if (Array.isArray(segment) && typeof segment[0] === 'string') {
      parts.push(segment[0]);
    }
  }
  const joined = parts.join('');
  return joined.trim() ? joined : null;
}
