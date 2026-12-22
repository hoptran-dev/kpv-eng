import type { LiturgicalDay, VestmentColor } from '../types/liturgy';
import { parseIsoDate } from './liturgy';

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV'];

// Anonymous Gregorian Computus algorithm — returns Easter Sunday for any Gregorian year
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function diffDays(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / 86400000);
}

export function getFirstSundayOfAdvent(year: number): Date {
  const christmas = new Date(year, 11, 25);
  const christmasDow = christmas.getDay(); // 0=Sun..6=Sat
  const fourthSundayOffset = christmasDow === 0 ? 7 : christmasDow;
  const fourthSunday = addDays(christmas, -fourthSundayOffset);
  return addDays(fourthSunday, -21);
}

interface FixedCelebration {
  title: string;
  rank: string;
  vestmentColor: VestmentColor;
  saintBrief: string;
  reflection: string;
}

const FIXED_CELEBRATIONS: Record<string, FixedCelebration> = {
  '01-01': {
    title: 'Solemnity of Mary, the Holy Mother of God',
    rank: 'Solemnity',
    vestmentColor: 'gold',
    saintBrief:
      'On the Octave Day of Christmas, the Church honors Mary as Theotokos, the Mother of God, who treasured all these things and pondered them in her heart.',
    reflection:
      'Entrust the new year to God’s providence with Mary’s quiet, attentive faith.',
  },
  '01-06': {
    title: 'The Epiphany of the Lord',
    rank: 'Solemnity',
    vestmentColor: 'gold',
    saintBrief:
      'The manifestation of Christ the newborn King to the Magi reveals that salvation is offered to all nations.',
    reflection:
      'Seek the light of Christ with perseverance and offer Him the best of your heart.',
  },
  '03-19': {
    title: 'Solemnity of Saint Joseph, Spouse of the Blessed Virgin Mary',
    rank: 'Solemnity',
    vestmentColor: 'white',
    saintBrief:
      'Saint Joseph, righteous guardian of the Redeemer and chaste spouse of Mary, models silent obedience and faithful protection of the Holy Family.',
    reflection:
      'Practice quiet fidelity in daily duties, trusting God even when the path unfolds step by step.',
  },
  '03-25': {
    title: 'The Annunciation of the Lord',
    rank: 'Solemnity',
    vestmentColor: 'white',
    saintBrief:
      'At the greeting of the Archangel Gabriel, Mary gave her joyful fiat and the Eternal Word became flesh in her womb.',
    reflection:
      'Echo Mary’s readiness today: “May it be done to me according to your word.”',
  },
  '06-29': {
    title: 'Solemnity of Saints Peter and Paul, Apostles',
    rank: 'Solemnity',
    vestmentColor: 'red',
    saintBrief:
      'The Church celebrates the twin pillars of Rome: Peter, the rock of faith, and Paul, the tireless Apostle to the Gentiles.',
    reflection:
      'Pray for courage to profess Christ clearly and bear witness to the Gospel in charity.',
  },
  '08-15': {
    title: 'The Assumption of the Blessed Virgin Mary',
    rank: 'Solemnity',
    vestmentColor: 'gold',
    saintBrief:
      'At the completion of her earthly life, Mary was taken up body and soul into heavenly glory as a sign of sure hope for the Church.',
    reflection:
      'Lift your gaze toward heaven while serving those around you with humility and joy.',
  },
  '11-01': {
    title: 'Solemnity of All Saints',
    rank: 'Solemnity',
    vestmentColor: 'gold',
    saintBrief:
      'We honor the countless holy men and women in heaven who now behold the face of God and intercede for the pilgrim Church.',
    reflection:
      'Holiness is the quiet daily path of the Beatitudes lived in love.',
  },
  '11-02': {
    title: 'The Commemoration of All the Faithful Departed (All Souls’ Day)',
    rank: 'Commemoration',
    vestmentColor: 'purple',
    saintBrief:
      'The Church prays with tender mercy for all who have died in Christ, asking that they enter eternal light and peace.',
    reflection:
      'Remember your departed loved ones in prayer and give thanks for the hope of the resurrection.',
  },
  '12-08': {
    title: 'The Immaculate Conception of the Blessed Virgin Mary',
    rank: 'Solemnity',
    vestmentColor: 'white',
    saintBrief:
      'From the first moment of her conception, Mary was preserved free from original sin by the singular grace of God in view of the merits of Christ.',
    reflection:
      'Ask for a clean heart ready to welcome the Lord’s grace without hesitation.',
  },
  '12-12': {
    title: 'Feast of Our Lady of Guadalupe',
    rank: 'Feast',
    vestmentColor: 'white',
    saintBrief:
      'In 1531 Mary appeared to Saint Juan Diego on Tepeyac Hill, offering maternal tenderness and drawing the peoples of the Americas to Christ.',
    reflection:
      'Rest in the gentle assurance: “Am I not here, I who am your Mother?”',
  },
  '12-25': {
    title: 'The Nativity of the Lord (Christmas)',
    rank: 'Solemnity',
    vestmentColor: 'gold',
    saintBrief:
      'The Word became flesh and dwelt among us. In the stillness of Bethlehem, the Savior of the world is born to bring peace to all people of good will.',
    reflection:
      'Kneel in wonder before the manger and welcome Christ anew into your home.',
  },
  '12-26': {
    title: 'Feast of Saint Stephen, First Martyr',
    rank: 'Feast',
    vestmentColor: 'red',
    saintBrief:
      'Filled with grace and the Holy Spirit, the deacon Stephen bore fearless witness to Jesus and forgave his persecutors with his dying breath.',
    reflection:
      'Ask for strength to respond to misunderstanding with patience and forgiveness.',
  },
};

export const O_ANTIPHONS: Record<number, { latin: string; english: string }> = {
  17: {
    latin: 'O Sapientia',
    english:
      'O Wisdom of our God Most High, guiding creation with power and love: come to teach us the path of knowledge.',
  },
  18: {
    latin: 'O Adonai',
    english:
      'O Leader of the House of Israel, giver of the Law to Moses on Sinai: come to rescue us with your mighty power.',
  },
  19: {
    latin: 'O Radix Jesse',
    english:
      'O Root of Jesse’s stem, sign of God’s love for all his people: come to save us without delay.',
  },
  20: {
    latin: 'O Clavis David',
    english:
      'O Key of David, opening the gates of God’s eternal Kingdom: come and free the prisoners of darkness.',
  },
  21: {
    latin: 'O Oriens',
    english:
      'O Radiant Dawn, splendor of eternal light, sun of justice: come and shine on those who dwell in darkness and in the shadow of death.',
  },
  22: {
    latin: 'O Rex Gentium',
    english:
      'O King of all nations and keystone of the Church: come and save man, whom you formed from the dust.',
  },
  23: {
    latin: 'O Emmanuel',
    english:
      'O Emmanuel, our King and Giver of Law: come to save us, Lord our God.',
  },
};

export function computeLiturgicalDay(isoDate: string): LiturgicalDay {
  const date = parseIsoDate(isoDate);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const dayNum = date.getDate();
  const dow = date.getDay();
  const weekdayName = WEEKDAYS[dow];
  const mmdd = `${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

  const easter = getEasterSunday(year);
  const ashWednesday = addDays(easter, -46);
  const palmSunday = addDays(easter, -7);
  const holyThursday = addDays(easter, -3);
  const goodFriday = addDays(easter, -2);
  const holySaturday = addDays(easter, -1);
  const pentecost = addDays(easter, 49);
  const advent1 = getFirstSundayOfAdvent(year);
  const christmas = new Date(year, 11, 25);

  // Determine season, week number, vestment color
  let season = 'Ordinary Time';
  let weekNum = 1;
  let weekLabel = 'Ordinary Time';
  let rank = dow === 0 ? 'Sunday' : 'Weekday';
  let title = `${weekdayName} in Ordinary Time`;
  let vestmentColor: VestmentColor = 'green';
  let saintBrief =
    'Today the Church walks in the quiet rhythm of the liturgical year, sanctifying the hours through the Psalms and the proclamation of Scripture.';
  let dailyReflection =
    'Pause amid the work of the day to unite your heart with the Church’s unceasing prayer of praise and thanksgiving.';

  const daysSinceAdvent = diffDays(date, advent1);
  const daysSinceAsh = diffDays(date, ashWednesday);
  const daysSinceEaster = diffDays(date, easter);

  if (daysSinceAdvent >= 0 && date < christmas) {
    season = 'Advent';
    weekNum = Math.floor(daysSinceAdvent / 7) + 1;
    const ordinal = ['First', 'Second', 'Third', 'Fourth'][Math.min(3, Math.max(0, weekNum - 1))];
    weekLabel = `Week ${ROMAN_NUMERALS[(weekNum - 1) % 4]} of Advent`;
    vestmentColor = weekNum === 3 && dow === 0 ? 'rose' : 'purple';
    title =
      dow === 0
        ? `${ordinal} Sunday of Advent`
        : `${weekdayName} of the ${ordinal} Week of Advent`;

    if (month === 12 && dayNum >= 17 && dayNum <= 23) {
      const oAnt = O_ANTIPHONS[dayNum];
      saintBrief = `Late Advent Feria (${oAnt.latin}): During the final days before Christmas, the Church sings the Great O Antiphons at Evening Prayer, longing for the coming of the Messiah.`;
      dailyReflection = oAnt.english;
    } else if (month === 12 && dayNum === 24) {
      title = 'Morning of December 24 · Vigil of Christmas';
      saintBrief =
        'On the eve of the Nativity, the Church keeps joyful watch as the long expectation of Advent reaches its fulfillment.';
      dailyReflection =
        'Prepare a quiet, grateful space in your heart to welcome Christ the Prince of Peace.';
    } else {
      saintBrief =
        'Advent is a season of watchful expectation and quiet hope as the Church prepares to celebrate the Nativity of the Lord and awaits His glorious return.';
      dailyReflection =
        'Keep watch in serenity today; the Lord draws near to every humble and open heart.';
    }
  } else if (date >= christmas || (month === 1 && dayNum <= 10)) {
    season = 'Christmas Time';
    weekNum = 1;
    weekLabel = 'Christmas Octave & Season';
    vestmentColor = 'gold';
    title =
      dow === 0
        ? 'Sunday within the Christmas Season'
        : `${weekdayName} of Christmas Time`;
    saintBrief =
      'During the Christmas season the Church contemplates the mystery of the Incarnation—the Eternal Word made visible in human tenderness.';
    dailyReflection =
      'Let the joy and peace of Bethlehem shape your words and kindness today.';
  } else if (daysSinceAsh >= 0 && date < holyThursday) {
    season = 'Lent';
    if (daysSinceAsh === 0) {
      title = 'Ash Wednesday';
      rank = 'Day of Fasting & Abstinence';
      weekNum = 4;
      weekLabel = 'Beginning of Lent';
      vestmentColor = 'purple';
      saintBrief =
        'Ash Wednesday opens the forty-day Lenten pilgrimage of prayer, fasting, and almsgiving in preparation for Easter.';
      dailyReflection = 'Turn back to the Lord with all your heart, for He is gracious and merciful.';
    } else if (date >= palmSunday) {
      weekNum = 2;
      weekLabel = 'Holy Week';
      vestmentColor = diffDays(date, palmSunday) === 0 ? 'red' : 'purple';
      title =
        diffDays(date, palmSunday) === 0
          ? 'Palm Sunday of the Passion of the Lord'
          : `${weekdayName} of Holy Week`;
      saintBrief =
        'During Holy Week the Church accompanies Christ in His final days in Jerusalem, pondering His steadfast love unto the Cross.';
      dailyReflection = 'Walk closely with Jesus today in silence, gratitude, and compassion.';
    } else {
      const firstSundayLent = addDays(ashWednesday, 4);
      const diffFromLent1 = diffDays(date, firstSundayLent);
      weekNum = diffFromLent1 < 0 ? 1 : Math.floor(diffFromLent1 / 7) + 1;
      const ordinal = ['First', 'Second', 'Third', 'Fourth', 'Fifth'][
        Math.min(4, Math.max(0, weekNum - 1))
      ];
      weekLabel = `Week ${ROMAN_NUMERALS[(weekNum - 1) % 4]} of Lent`;
      vestmentColor = weekNum === 4 && dow === 0 ? 'rose' : 'purple';
      title =
        diffFromLent1 < 0
          ? `${weekdayName} after Ash Wednesday`
          : dow === 0
            ? `${ordinal} Sunday of Lent`
            : `${weekdayName} of the ${ordinal} Week of Lent`;
      saintBrief =
        'Lent invites believers into deeper conversion through attentive listening to God’s Word, prayer, and works of mercy.';
      dailyReflection = 'Seek simplicity today so your heart can hear the gentle voice of God.';
    }
  } else if (date >= holyThursday && date <= holySaturday) {
    season = 'Paschal Triduum';
    weekNum = 1;
    weekLabel = 'Sacred Paschal Triduum';
    if (diffDays(date, holyThursday) === 0) {
      title = 'Holy Thursday · Evening Mass of the Lord’s Supper';
      vestmentColor = 'white';
    } else if (diffDays(date, goodFriday) === 0) {
      title = 'Good Friday of the Passion of the Lord';
      vestmentColor = 'red';
    } else {
      title = 'Holy Saturday';
      vestmentColor = 'purple';
    }
    rank = 'Sacred Triduum';
    saintBrief =
      'At the heart of the liturgical year, the Church celebrates the Passion, Death, and Resurrection of Jesus Christ.';
    dailyReflection = 'Remain in quiet adoration before the depth of Christ’s self-giving love.';
  } else if (daysSinceEaster >= 0 && date <= pentecost) {
    season = 'Easter Time';
    weekNum = Math.floor(daysSinceEaster / 7) + 1;
    const ordinal = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'][
      Math.min(6, Math.max(0, weekNum - 1))
    ];
    weekLabel = `Week ${weekNum} of Easter`;
    vestmentColor = diffDays(date, pentecost) === 0 ? 'red' : 'gold';
    if (daysSinceEaster === 0) {
      title = 'Easter Sunday of the Resurrection of the Lord';
      rank = 'Solemnity';
    } else if (diffDays(date, pentecost) === 0) {
      title = 'Pentecost Sunday';
      rank = 'Solemnity';
    } else if (daysSinceEaster < 7) {
      title = `${weekdayName} within the Octave of Easter`;
      rank = 'Solemnity (Octave)';
    } else {
      title =
        dow === 0
          ? `${ordinal} Sunday of Easter`
          : `${weekdayName} of the ${ordinal} Week of Easter`;
    }
    saintBrief =
      'Throughout the fifty days of Eastertide, the Church rejoices in the Risen Lord and sings Alleluia in newness of life.';
    dailyReflection = 'Live today as a witness of resurrection joy and unhurried peace.';
  } else {
    // Ordinary Time
    season = 'Ordinary Time';
    if (date < ashWednesday) {
      const jan10 = new Date(year, 0, 10);
      weekNum = Math.max(1, Math.floor(diffDays(date, jan10) / 7) + 1);
    } else {
      const weeksBeforeAdvent = Math.ceil(diffDays(advent1, date) / 7);
      weekNum = Math.max(6, Math.min(34, 35 - weeksBeforeAdvent));
    }
    weekLabel = `Week ${weekNum} in Ordinary Time`;
    vestmentColor = 'green';
    if (weekNum === 34 && dow === 0) {
      title = 'Solemnity of Our Lord Jesus Christ, King of the Universe';
      rank = 'Solemnity';
      vestmentColor = 'gold';
    } else if (diffDays(date, pentecost) === 7) {
      title = 'Solemnity of the Most Holy Trinity';
      rank = 'Solemnity';
      vestmentColor = 'white';
    } else if (diffDays(date, pentecost) === 14) {
      title = 'Solemnity of the Most Holy Body and Blood of Christ';
      rank = 'Solemnity';
      vestmentColor = 'white';
    } else {
      title =
        dow === 0
          ? `Sunday of Week ${weekNum} in Ordinary Time`
          : `${weekdayName} of Week ${weekNum} in Ordinary Time`;
    }
  }

  // Override with major fixed Solemnities/Feasts when not superseded by Triduum/Easter Octave
  const fixed = FIXED_CELEBRATIONS[mmdd];
  if (fixed && season !== 'Paschal Triduum' && !(season === 'Easter Time' && daysSinceEaster < 7)) {
    title = fixed.title;
    rank = fixed.rank;
    vestmentColor = fixed.vestmentColor;
    saintBrief = fixed.saintBrief;
    dailyReflection = fixed.reflection;
  }

  const psalterIdx = Math.max(0, (weekNum - 1) % 4);
  const psalterWeek = `Psalter Week ${ROMAN_NUMERALS[psalterIdx]}`;

  return {
    date: isoDate,
    title,
    rank,
    season,
    weekLabel,
    psalterWeek,
    vestmentColor,
    saintBrief,
    dailyReflection,
    sources: [
      { url: 'https://divineoffice.org/', title: 'DivineOffice.org' },
      { url: 'https://www.ibreviary.com/m/letture.php?s=letture', title: 'iBreviary' },
    ],
    fetchedAt: new Date().toISOString(),
  };
}
