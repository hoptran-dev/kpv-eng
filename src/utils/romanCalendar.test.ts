import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLiturgicalDay,
  getEasterSunday,
  getFirstSundayOfAdvent,
} from './romanCalendar';
import { formatIsoDate } from './liturgy';

test('getEasterSunday computes accurate Gregorian Easter dates', () => {
  assert.equal(formatIsoDate(getEasterSunday(2025)), '2025-04-20');
  assert.equal(formatIsoDate(getEasterSunday(2026)), '2026-04-05');
  assert.equal(formatIsoDate(getEasterSunday(2027)), '2027-03-28');
});

test('getFirstSundayOfAdvent computes accurate Advent start dates', () => {
  assert.equal(formatIsoDate(getFirstSundayOfAdvent(2026)), '2026-11-29');
  assert.equal(formatIsoDate(getFirstSundayOfAdvent(2025)), '2025-11-30');
});

test('computeLiturgicalDay identifies Dec 22, 2026 as Fourth Week of Advent with O Rex Gentium', () => {
  const day = computeLiturgicalDay('2026-12-22');
  assert.equal(day.season, 'Advent');
  assert.equal(day.vestmentColor, 'purple');
  assert.ok(day.title.includes('Fourth Week of Advent'));
  assert.ok(day.saintBrief.includes('O Rex Gentium'));
});

test('computeLiturgicalDay identifies Christmas and Gaudete Sunday vestment colors', () => {
  const christmas = computeLiturgicalDay('2026-12-25');
  assert.equal(christmas.vestmentColor, 'gold');
  assert.equal(christmas.rank, 'Solemnity');

  const gaudete = computeLiturgicalDay('2026-12-13');
  assert.equal(gaudete.vestmentColor, 'rose');
  assert.ok(gaudete.title.includes('Third Sunday of Advent'));
});
