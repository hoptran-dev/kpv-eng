import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSentenceContext, hashShort, tokenizeText } from './tokenizer';

test('tokenizeText preserves liturgical symbols and punctuation separately from tappable words', () => {
  const tokens = tokenizeText("℣. Lord, make haste to help me.");
  assert.deepEqual(tokens[0], { type: 'symbol', value: '℣.' });
  assert.deepEqual(tokens[2], { type: 'word', value: 'Lord', cleanWord: 'lord' });
  assert.deepEqual(tokens[3], { type: 'separator', value: ', ' });
  assert.deepEqual(tokens[4], { type: 'word', value: 'make', cleanWord: 'make' });
  assert.equal(tokens[tokens.length - 1].value, '.');
});

test('tokenizeText preserves contractions and hyphenated words', () => {
  const tokens = tokenizeText("God’s loving-kindness endures forever");
  const words = tokens.filter((t) => t.type === 'word').map((t) => t.cleanWord);
  assert.deepEqual(words, ["god's", 'loving-kindness', 'endures', 'forever']);
});

test('tokenizeText recognizes Gospel cross symbol ✠ and response ℟.', () => {
  const tokens = tokenizeText('✠ A reading from Luke ℟. Praise to you.');
  const symbols = tokens.filter((t) => t.type === 'symbol').map((t) => t.value);
  assert.deepEqual(symbols, ['✠', '℟.']);
});

test('extractSentenceContext returns matching sentence for long blocks', () => {
  const longText =
    'In the beginning God created the heavens and the earth. '.repeat(3) +
    'Let us praise the merciful Redeemer who dwells in eternal light. ' +
    'His steadfast love endures through every generation of the faithful. '.repeat(2);
  const ctx = extractSentenceContext(longText, 'Redeemer');
  assert.ok(ctx.includes('Redeemer'));
  assert.ok(ctx.length <= 260);
});

test('hashShort produces stable compact identifiers', () => {
  assert.equal(hashShort('hello'), hashShort('hello'));
  assert.notEqual(hashShort('hello'), hashShort('world'));
});
