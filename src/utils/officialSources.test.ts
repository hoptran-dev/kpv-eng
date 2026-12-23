import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseDivineOfficeDayIndex,
  parseDivineOfficeHourHtml,
  parseIBreviaryMassHtml,
} from './officialSources';

test('parseDivineOfficeDayIndex maps About, Invitatory, Morning, Midday, Evening, and Night from daily index HTML', () => {
  const sampleHtml = `
    <a href="https://divineoffice.org/about-1225-christmas/?date=20261225">About Today</a>
    <a href="https://divineoffice.org/ip-1225-to-epiphany-psalm095/?date=20261225">Invitatory</a>
    <a href="https://divineoffice.org/1225-mp/?date=20261225">Morning Prayer</a>
    <a href="https://divineoffice.org/1225-dp2/?date=20261225">Midday Prayer</a>
    <a href="https://divineoffice.org/1225-ep2/?date=20261225">Evening Prayer II</a>
    <a href="https://divineoffice.org/ord-sun-np2-w2-w4/?date=20261225">Night Prayer II</a>
  `;
  const map = parseDivineOfficeDayIndex(sampleHtml, '2026-12-25');
  assert.equal(map.about, 'https://divineoffice.org/about-1225-christmas/?date=20261225');
  assert.equal(map.invitatory, 'https://divineoffice.org/ip-1225-to-epiphany-psalm095/?date=20261225');
  assert.equal(map.lauds, 'https://divineoffice.org/1225-mp/?date=20261225');
  assert.equal(map.daytime, 'https://divineoffice.org/1225-dp2/?date=20261225');
  assert.equal(map.vespers, 'https://divineoffice.org/1225-ep2/?date=20261225');
  assert.equal(map.compline, 'https://divineoffice.org/ord-sun-np2-w2-w4/?date=20261225');

  const weekdayHtml = `
    <a href="https://divineoffice.org/1222-ip-psalm95/?date=20261222">Invitatory</a>
    <a href="https://divineoffice.org/night-prayer-i/?date=20261222">Night Prayer I</a>
  `;
  const weekdayMap = parseDivineOfficeDayIndex(weekdayHtml, '2026-12-22');
  assert.equal(weekdayMap.about, undefined);
  assert.equal(weekdayMap.invitatory, 'https://divineoffice.org/1222-ip-psalm95/?date=20261222');
  assert.equal(weekdayMap.compline, 'https://divineoffice.org/night-prayer-i/?date=20261222');
});

test('parseDivineOfficeHourHtml extracts ribbon placement, heading, audioUrl, and preserves exact line breaks', () => {
  const sampleHtml = `
    <div class="entry mb-40">
      <div class="powerpress_player"><audio><source type="audio/mpeg" src="https://media.blubrry.com/divineoffice/divine-1222-ep2-tue.mp3?_=1" /></audio></div>
      <p><span style="color: #ff0000;">Ribbon Placement:</span><br />Liturgy of the Hours Vol. I:<br />Ordinary: 667<br />Psalter: Tuesday, Week IV, 1094</p>
      <p>Christian Prayer:<br />Ordinary: 694</p>
      <p><span style="color: #ff0000;">Evening Prayer for December 22, Tuesday in the 4th Week of Advent</span></p>
      <p>God, come to my assistance.<br />
<span style="color: #ff0000;">&#8212;</span> Lord, make haste to help me.</p>
      <p><span style="color: #ff0000;">HYMN</span></p>
      <p>My soul doth magnify the Lord<br />
and my spirit rejoiced in God my Saviour.</p>
      <p><span style="color: #ff0000;">PSALMODY</span></p>
      <p><span style="color: #ff0000;">Ant. 1 </span> The Lord will come from his holy place to save his people.</p>
      <p style="text-align: center;"><span style="color: #ff0000;">Psalm 137:1-6<br />
By the rivers of Babylon</span><br />
<em>The Babylonian captivity...</em></p>
      <p>By the rivers of Babylon<br />
there we sat and wept,</p>
      <p><span style="color: #ff0000;">READING </span> James 5:7-8, 9b</p>
      <p>Be patient, my brothers, until the coming of the Lord.</p>
      <!--[googlesitekit-end-of-content]-->
      <div id="stc-content-filter-campaign-12"><p>Donate now</p></div>
    </div>
  `;

  const parsed = parseDivineOfficeHourHtml(
    sampleHtml,
    '2026-12-22',
    'vespers',
    'https://divineoffice.org/1222-adv-w04-tue-ep/?date=20261222'
  );

  assert.equal(parsed.audioUrl, 'https://media.blubrry.com/divineoffice/divine-1222-ep2-tue.mp3');
  assert.equal(
    parsed.liturgicalHeading,
    'Evening Prayer for December 22, Tuesday in the 4th Week of Advent'
  );
  assert.ok(parsed.ribbonPlacement?.includes('Psalter: Tuesday, Week IV, 1094'));
  assert.ok(parsed.ribbonPlacement?.includes('Christian Prayer:'));
  const openingSec = parsed.sections.find((s) => s.id === 'opening');
  assert.equal(
    openingSec?.blocks[0].text,
    'God, come to my assistance.\n— Lord, make haste to help me.'
  );
  const hymnSec = parsed.sections.find((s) => s.title === 'HYMN');
  assert.ok(hymnSec);
  assert.equal(
    hymnSec.blocks[0].text,
    'My soul doth magnify the Lord\nand my spirit rejoiced in God my Saviour.'
  );
  assert.ok(!hymnSec.blocks[0].text.includes('\n\n'));
  const readingSec = parsed.sections.find((s) => s.title === 'READING');
  assert.equal(readingSec?.subtitle, 'James 5:7-8, 9b');
  // Donation banner after end-of-content must be excluded
  assert.ok(!JSON.stringify(parsed.sections).includes('Donate now'));
});

test('parseIBreviaryMassHtml extracts First Reading, Responsorial Psalm, Acclamation, and Gospel cleanly', () => {
  const sampleHtml = `
    <div id="contenuto">
      <h1>Readings</h1>
      <p><span class="sezione">Readings</span></p>
      <p><span class="titolo">First Reading</span><br /><span class="citazione">1 Sm 1:24-28</span></p>
      <p><strong>A reading from the first Book of Samuel</strong><br /><br /><span class="capolettera_grande">I</span>n those days,<br />&nbsp; &nbsp;Hannah brought Samuel with her.<br /><br /><strong>The word of the Lord.</strong></p>
      <hr />
      <p><span class="titolo">Responsorial Psalm</span><br /><span class="citazione">1 Samuel 2:1, 4-5</span></p>
      <p>R. :</p>
      <p><span class="rubrica">℟. (see 1a)</span> <strong>My heart exults in the Lord, my Savior.</strong></p>
      <hr />
      <p><span class="titolo">Gospel</span><br /><span class="citazione">Lk 1:46-56</span></p>
      <p><span class="rubrica">✠</span> <strong>A reading from the holy Gospel according to Luke</strong><br /><br /><span class="capolettera_grande">M</span>ary said:</p>
      <p><a href="#menu">- Menu -</a></p>
    </div>
  `;

  const mass = parseIBreviaryMassHtml(sampleHtml, '2026-12-22', 'Tuesday of the Fourth Week of Advent');
  assert.equal(mass.sections.length, 3);
  assert.equal(mass.sections[0].title, 'First Reading');
  assert.equal(mass.sections[0].subtitle, '1 Sm 1:24-28');
  assert.ok(mass.sections[0].blocks.some((b) => b.text.includes('In those days,\n   Hannah brought Samuel')));
  assert.equal(mass.sections[1].title, 'Responsorial Psalm');
  assert.equal(mass.sections[2].title, 'Gospel');
  assert.equal(mass.sections[2].subtitle, 'Lk 1:46-56');
  assert.ok(!JSON.stringify(mass.sections).includes('- Menu -'));
});
