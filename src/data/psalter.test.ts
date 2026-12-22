import test from 'node:test';
import assert from 'node:assert/strict';
import { getHourPsalterSelection } from './psalter';

test('Tuesday Week IV Evening Prayer uses Psalm 137, Psalm 138, and Revelation 4-5 Canticle', () => {
  const sel = getHourPsalterSelection({
    hour: 'vespers',
    psalterWeekLabel: 'Psalter Week IV',
    dayOfWeek: 2, // Tuesday
    season: 'Advent',
    month: 12,
    dayOfMonth: 22,
  });

  assert.equal(sel.psalterDayLabel, 'Tuesday, Week IV');
  assert.deepEqual(
    sel.psalms.map((p) => p.label),
    ['Psalm 137:1-6', 'Psalm 138', 'Canticle (Revelation 4:11; 5:9, 10, 12)']
  );
  assert.ok(sel.hymn.startsWith('My soul doth magnify the Lord'));
});

test('Night Prayer (Compline) follows official 7-day Roman Psalter (Tuesday = Psalm 143, Sunday = Psalm 91)', () => {
  const tue = getHourPsalterSelection({
    hour: 'compline',
    psalterWeekLabel: 'Psalter Week IV',
    dayOfWeek: 2,
    season: 'Advent',
    month: 12,
    dayOfMonth: 22,
  });
  assert.equal(tue.psalms[0].label, 'Psalm 143:1-11');

  const sun = getHourPsalterSelection({
    hour: 'compline',
    psalterWeekLabel: 'Psalter Week I',
    dayOfWeek: 0,
    season: 'Ordinary Time',
    month: 7,
    dayOfMonth: 5,
  });
  assert.equal(sun.psalms[0].label, 'Psalm 91');
});

test('Saturday Evening Prayer transitions to Evening Prayer I of next Sunday Psalter Week', () => {
  const sat = getHourPsalterSelection({
    hour: 'vespers',
    psalterWeekLabel: 'Psalter Week I',
    dayOfWeek: 6,
    season: 'Ordinary Time',
    month: 7,
    dayOfMonth: 4,
  });
  assert.equal(sat.isEveningPrayerI, true);
  assert.equal(sat.psalterDayLabel, 'Evening Prayer I · Sunday, Week II');
});
