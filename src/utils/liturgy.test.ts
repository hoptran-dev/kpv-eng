import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractJsonFromText,
  flattenSectionsForSpeech,
  getSuggestedHour,
  isValidIsoDate,
  normalizeVestmentColor,
  shiftIsoDate,
} from './liturgy';

test('shiftIsoDate navigates forward and backward across month boundaries', () => {
  assert.equal(shiftIsoDate('2026-12-22', 1), '2026-12-23');
  assert.equal(shiftIsoDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftIsoDate('2026-03-01', -1), '2026-02-28');
});

test('isValidIsoDate rejects malformed dates', () => {
  assert.equal(isValidIsoDate('2026-12-22'), true);
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('22-12-2026'), false);
});

test('getSuggestedHour maps local time of day accurately', () => {
  assert.equal(getSuggestedHour(3), 'invitatory');
  assert.equal(getSuggestedHour(7), 'lauds');
  assert.equal(getSuggestedHour(12), 'daytime');
  assert.equal(getSuggestedHour(18), 'vespers');
  assert.equal(getSuggestedHour(22), 'compline');
});

test('normalizeVestmentColor maps synonyms and falls back to green', () => {
  assert.equal(normalizeVestmentColor('Violet'), 'purple');
  assert.equal(normalizeVestmentColor('Rose / Pink'), 'rose');
  assert.equal(normalizeVestmentColor('White or Gold'), 'gold');
  assert.equal(normalizeVestmentColor('Crimson Red'), 'red');
  assert.equal(normalizeVestmentColor('unknown'), 'green');
});

test('extractJsonFromText parses raw JSON and fenced JSON blocks', () => {
  assert.deepEqual(extractJsonFromText<{ ok: boolean }>('{"ok": true}'), { ok: true });
  assert.deepEqual(
    extractJsonFromText<{ title: string }>('Here is the result:\n```json\n{"title": "Lauds"}\n```'),
    { title: 'Lauds' }
  );
  assert.deepEqual(
    extractJsonFromText<{ n: number }>('Summary text {"n": 42} trailing note'),
    { n: 42 }
  );
});

test('flattenSectionsForSpeech skips rubrics and strips liturgical symbols', () => {
  const result = flattenSectionsForSpeech([
    {
      id: 'intro',
      title: 'Introduction',
      blocks: [
        { id: 'r1', kind: 'rubric', text: 'Stand and make the sign of the cross.' },
        { id: 'v1', kind: 'versicle', text: '℣. God, come to my assistance.' },
        { id: 'v2', kind: 'versicle', text: '℟. Lord, make haste to help me.' },
      ],
    },
  ]);
  assert.equal(
    result,
    'Introduction. . God, come to my assistance.. . Lord, make haste to help me.'
  );
});
