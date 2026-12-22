import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isValidVietnameseTranslation,
  matchTraditionalVi,
  normalizeTranslatedText,
  splitTextForTranslation,
} from './translationHelpers';

test('matchTraditionalVi matches standard prayers regardless of extra blank lines', () => {
  assert.equal(
    matchTraditionalVi('God, come to my assistance.\n\n— Lord, make haste to help me.'),
    'Lạy Chúa Trời, xin tới giúp con.\n— Muôn lạy Chúa, xin mau phù trợ.'
  );
  assert.equal(matchTraditionalVi('The word of the Lord.'), 'Đó là lời Chúa.');
  assert.equal(matchTraditionalVi('Praise to you, Lord Jesus Christ.'), 'Lạy Chúa Kitô, ngợi khen Chúa.');
});

test('isValidVietnameseTranslation rejects MyMemory warnings, HTML errors, and echoed English', () => {
  assert.equal(
    isValidVietnameseTranslation(
      'By the rivers of Babylon there we sat and wept.',
      'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.'
    ),
    false
  );
  assert.equal(
    isValidVietnameseTranslation(
      'Be patient, my brothers, until the coming of the Lord.',
      'QUERY LENGTH LIMIT EXCEEDED. MAX ALLOWED QUERY : 500 CHARS'
    ),
    false
  );
  assert.equal(
    isValidVietnameseTranslation(
      'Be patient, my brothers, until the coming of the Lord.',
      'Be patient, my brothers, until the coming of the Lord.'
    ),
    false
  );
  assert.equal(
    isValidVietnameseTranslation(
      'Be patient, my brothers, until the coming of the Lord.',
      'Anh em hãy kiên nhẫn cho tới ngày Chúa quang lâm.'
    ),
    true
  );
  assert.equal(isValidVietnameseTranslation('Amen.', 'Amen.'), true);
});

test('splitTextForTranslation keeps every chunk under maxChars even for long single-line prose', () => {
  const longProse =
    'O God, who seeing the human race fallen into death willed to redeem it by the coming of your Only Begotten Son, grant, we pray, that those who confess his Incarnation with humble fervor may merit his company as their Redeemer. Who lives and reigns with you in the unity of the Holy Spirit, God, for ever and ever. May your people rejoice always in the light of your truth and walk in peace all the days of their lives.';
  const chunks = splitTextForTranslation(longProse, 200);
  assert.ok(chunks.length >= 2);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 200, `Chunk exceeded limit: ${chunk.length}`);
  }
});

test('normalizeTranslatedText collapses stray double newlines when source uses single newlines', () => {
  const en = 'Line one\nLine two\nLine three';
  const vi = 'Dòng một\n\nDòng hai\n\nDòng ba';
  assert.equal(normalizeTranslatedText(en, vi), 'Dòng một\nDòng hai\nDòng ba');
});
