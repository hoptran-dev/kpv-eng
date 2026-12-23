import type { HourId } from '../types/liturgy';

export interface PsalmEntry {
  ref: string;
  label: string;
  antiphon: string;
  fallback: string;
}

export interface HourPsalterSelection {
  psalms: PsalmEntry[];
  readingRef: string;
  readingFallback: string;
  responsory: string;
  hymn: string;
  isEveningPrayerI?: boolean;
  psalterDayLabel: string;
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const ROMAN_WEEKS = ['I', 'II', 'III', 'IV'];

// Official Roman Liturgy of the Hours — 4-Week Psalter for Morning Prayer (Lauds)
// Indexed by [weekIndex 0..3][dayOfWeek 0=Sun..6=Sat]
const LAUDS_PSALTER: Array<Array<[PsalmEntry, PsalmEntry, PsalmEntry]>> = [
  // WEEK I
  [
    // Sun I
    [
      { ref: 'Psalm 63:1-8', label: 'Psalm 63:2-9', antiphon: 'O God, you are my God; for you I long at the break of dawn.', fallback: 'God, you are my God. I will earnestly seek you.\nMy soul thirsts for you.\nMy flesh longs for you, in a dry and weary land, where there is no water.' },
      { ref: 'Psalm 148:1-14', label: 'Canticle (Daniel 3:57-88, 56)', antiphon: 'Bless the Lord, all you works of the Lord; praise and exalt him above all forever.', fallback: 'Praise the Lord from the heavens! Praise him in the heights!\nPraise him, all his angels! Praise him, sun and moon!' },
      { ref: 'Psalm 149:1-9', label: 'Psalm 149', antiphon: 'Sing to the Lord a new song; praise him in the assembly of the faithful.', fallback: 'Praise the Lord! Sing to the Lord a new song,\nhis praise in the assembly of the saints.' },
    ],
    // Mon I
    [
      { ref: 'Psalm 5:1-12', label: 'Psalm 5:2-10, 12-13', antiphon: 'Listen to my voice in the morning, Lord, my King and my God.', fallback: 'Give ear to my words, Lord. Consider my meditation.\nListen to the voice of my cry, my King and my God; for I pray to you.' },
      { ref: '1 Chronicles 29:10-13', label: 'Canticle (1 Chronicles 29:10-13)', antiphon: 'We praise your glorious name, O Lord our God.', fallback: 'Blessed are you, Lord, the God of Israel our father, forever and ever.\nYours, Lord, is the greatness, the power, the glory, the victory, and the majesty.' },
      { ref: 'Psalm 29:1-11', label: 'Psalm 29', antiphon: 'Worship the Lord in his holy splendor.', fallback: 'Ascribe to the Lord, you sons of the mighty, ascribe to the Lord glory and strength.\nGive to the Lord the glory due to his name.' },
    ],
    // Tue I
    [
      { ref: 'Psalm 24:1-10', label: 'Psalm 24', antiphon: 'The man whose deeds are blameless and whose heart is pure will climb the mountain of the Lord.', fallback: 'The earth is the Lord’s, with its fullness;\nthe world, and those who dwell in it.' },
      { ref: 'Psalm 30:1-5', label: 'Canticle (Tobit 13:1-8)', antiphon: 'Praise the King of all ages in all that you do.', fallback: 'I will extol you, Lord, for you have raised me up.\nSing praise to the Lord, you saints of his, and give thanks to his holy name.' },
      { ref: 'Psalm 33:1-12', label: 'Psalm 33', antiphon: 'You righteous ones, praise the Lord; sing to him a new song.', fallback: 'Rejoice in the Lord, you righteous!\nPraise is fitting for the upright.' },
    ],
    // Wed I
    [
      { ref: 'Psalm 36:1-10', label: 'Psalm 36', antiphon: 'In your light, O Lord, we shall see light.', fallback: 'Your loving kindness, Lord, is in the heavens.\nYour faithfulness reaches to the skies.' },
      { ref: 'Exodus 15:1-6', label: 'Canticle (Judith 16:1-2, 13-15)', antiphon: 'The Lord is mighty and glorious; he has shown his strength.', fallback: 'I will sing to the Lord, for he has triumphed gloriously.\nThe Lord is my strength and song. He has become my salvation.' },
      { ref: 'Psalm 47:1-9', label: 'Psalm 47', antiphon: 'All you peoples, clap your hands; shout to God with cries of gladness.', fallback: 'Oh clap your hands, all you nations.\nShout to God with the voice of triumph!' },
    ],
    // Thu I
    [
      { ref: 'Psalm 57:1-11', label: 'Psalm 57', antiphon: 'Awake, lyre and harp; with praise let us awake the dawn.', fallback: 'Be merciful to me, God, be merciful to me,\nfor my soul takes refuge in you.' },
      { ref: 'Jeremiah 31:10-14', label: 'Canticle (Jeremiah 31:10-14)', antiphon: 'My people shall be filled with my blessings, says the Lord.', fallback: 'Hear the word of the Lord, you nations, and declare it in the islands afar off.\nHe who scattered Israel will gather him, and keep him, as a shepherd does his flock.' },
      { ref: 'Psalm 48:1-14', label: 'Psalm 48', antiphon: 'Great is the Lord and worthy of all praise in the city of our God.', fallback: 'Great is the Lord, and greatly to be praised,\nin the city of our God, in his holy mountain.' },
    ],
    // Fri I
    [
      { ref: 'Psalm 51:1-19', label: 'Psalm 51', antiphon: 'A humble, contrite heart, O God, you will not spurn.', fallback: 'Have mercy on me, God, according to your loving kindness.\nCreate in me a clean heart, O God. Renew a right spirit within me.' },
      { ref: 'Isaiah 45:15-25', label: 'Canticle (Isaiah 45:15-25)', antiphon: 'In the Lord alone shall all the descendants of Israel find justice and glory.', fallback: 'Most certainly you are a God who hides himself, God of Israel, the Savior.\nTurn to me, and be saved, all the ends of the earth.' },
      { ref: 'Psalm 100:1-5', label: 'Psalm 100', antiphon: 'Enter the gates of the Lord with songs of praise.', fallback: 'Shout for joy to the Lord, all you lands!\nServe the Lord with gladness. Come before his presence with singing.' },
    ],
    // Sat I
    [
      { ref: 'Psalm 119:145-152', label: 'Psalm 119:145-152', antiphon: 'I rise before dawn to cry for help; I hope in your word.', fallback: 'I have called with my whole heart. Answer me, Lord!\nI rise before dawn and cry for help. I put my hope in your words.' },
      { ref: 'Exodus 15:1-18', label: 'Canticle (Exodus 15:1-4, 8-13, 17-18)', antiphon: 'The Lord is my strength and my courage; he has become my savior.', fallback: 'The Lord is my strength and song. He has become my salvation.\nThis is my God, and I will praise him.' },
      { ref: 'Psalm 117:1-2', label: 'Psalm 117', antiphon: 'Praise the Lord, all you nations.', fallback: 'Praise the Lord, all you nations!\nExtol him, all you peoples! For his loving kindness is great toward us.' },
    ],
  ],
  // WEEK II
  [
    // Sun II
    [
      { ref: 'Psalm 118:1-14', label: 'Psalm 118', antiphon: 'This is the day the Lord has made; let us rejoice and be glad.', fallback: 'Give thanks to the Lord, for he is good,\nfor his loving kindness endures forever.' },
      { ref: 'Psalm 148:1-12', label: 'Canticle (Daniel 3:52-57)', antiphon: 'Sing praise to our God, all you his servants.', fallback: 'Blessed are you, Lord God of our fathers, praised and exalted above all forever.' },
      { ref: 'Psalm 150:1-6', label: 'Psalm 150', antiphon: 'Let everything that breathes give praise to the Lord.', fallback: 'Praise the Lord! Praise God in his sanctuary!\nLet everything that has breath praise the Lord!' },
    ],
    // Mon II
    [
      { ref: 'Psalm 42:1-11', label: 'Psalm 42', antiphon: 'When shall I come to behold the face of God?', fallback: 'As the deer pants for the water brooks,\nso my soul pants after you, God.' },
      { ref: 'Psalm 86:8-13', label: 'Canticle (Sirach 36:1-7, 13-16)', antiphon: 'Show us your mercy, Lord, and fill your temple with your glory.', fallback: 'There is no one like you among the gods, Lord.\nAll nations you have made will come and worship before you.' },
      { ref: 'Psalm 19:1-7', label: 'Psalm 19:2-7', antiphon: 'The heavens proclaim the glory of God.', fallback: 'The heavens declare the glory of God.\nThe expanse shows his handiwork.' },
    ],
    // Tue II
    [
      { ref: 'Psalm 43:1-5', label: 'Psalm 43', antiphon: 'Send forth your light and your truth, O Lord.', fallback: 'Oh, send out your light and your truth.\nLet them lead me. Let them bring me to your holy hill.' },
      { ref: 'Isaiah 38:10-20', label: 'Canticle (Isaiah 38:10-14, 17-20)', antiphon: 'Lord, keep us safe all the days of our life.', fallback: 'The living, the living, he shall praise you, as I do today.\nThe Lord is ready to save me.' },
      { ref: 'Psalm 65:1-13', label: 'Psalm 65', antiphon: 'To you our praise is due in Zion, O God.', fallback: 'Praise waits for you, God, in Zion.\nTo you shall vows be performed.' },
    ],
    // Wed II
    [
      { ref: 'Psalm 77:1-15', label: 'Psalm 77', antiphon: 'I cry aloud to God; surely he will hear me.', fallback: 'My cry goes to God! Indeed, I will cry to God for help,\nand for him to listen to me.' },
      { ref: '1 Samuel 2:1-10', label: 'Canticle (1 Samuel 2:1-10)', antiphon: 'My heart exults in the Lord, who exalts the lowly.', fallback: 'My heart exults in the Lord!\nThere is no one as holy as the Lord.' },
      { ref: 'Psalm 97:1-12', label: 'Psalm 97', antiphon: 'The Lord is king; let the earth rejoice.', fallback: 'The Lord reigns! Let the earth rejoice!\nLet the multitude of islands be glad!' },
    ],
    // Thu II
    [
      { ref: 'Psalm 80:1-19', label: 'Psalm 80', antiphon: 'Lord God of hosts, restore us; let your face shine upon us and we shall be saved.', fallback: 'Hear us, Shepherd of Israel,\nyou who lead Joseph like a flock.' },
      { ref: 'Isaiah 12:1-6', label: 'Canticle (Isaiah 12:1-6)', antiphon: 'The Lord has done great things; proclaim this to all the earth.', fallback: 'Behold, God is my salvation.\nI will trust, and will not be afraid.' },
      { ref: 'Psalm 81:1-16', label: 'Psalm 81', antiphon: 'Ring out your joy to God our strength.', fallback: 'Sing aloud to God, our strength!\nMake a joyful shout to the God of Jacob!' },
    ],
    // Fri II
    [
      { ref: 'Psalm 51:1-19', label: 'Psalm 51', antiphon: 'Wash me completely from my iniquity, O Lord, and cleanse me from my sin.', fallback: 'Have mercy on me, God, according to your loving kindness.\nWash me thoroughly from my iniquity.' },
      { ref: 'Habakkuk 3:2-19', label: 'Canticle (Habakkuk 3:2-4, 13, 15-19)', antiphon: 'Even in your anger, Lord, remember your compassion.', fallback: 'Lord, I have heard of your fame.\nIn wrath, remember mercy.' },
      { ref: 'Psalm 147:12-20', label: 'Psalm 147:12-20', antiphon: 'Praise the Lord, O Jerusalem.', fallback: 'Praise the Lord, Jerusalem!\nPraise your God, Zion!' },
    ],
    // Sat II
    [
      { ref: 'Psalm 92:1-15', label: 'Psalm 92', antiphon: 'It is good to give thanks to the Lord.', fallback: 'It is a good thing to give thanks to the Lord,\nto sing praises to your name, Most High.' },
      { ref: 'Deuteronomy 32:1-12', label: 'Canticle (Deuteronomy 32:1-12)', antiphon: 'Give glory to our God, whose ways are just and true.', fallback: 'Listen, heavens, and I will speak.\nFor I will proclaim the Lord’s name! Ascribe greatness to our God!' },
      { ref: 'Psalm 8:1-9', label: 'Psalm 8', antiphon: 'How great is your name, O Lord our God, through all the earth.', fallback: 'Lord, our Lord, how majestic is your name in all the earth!\nYou have set your glory above the heavens!' },
    ],
  ],
  // WEEK III
  [
    // Sun III
    [
      { ref: 'Psalm 93:1-5', label: 'Psalm 93', antiphon: 'The Lord is king, robed in majesty and strength.', fallback: 'The Lord reigns!\nHe is clothed with majesty!' },
      { ref: 'Psalm 148:1-14', label: 'Canticle (Daniel 3:57-88, 56)', antiphon: 'All you works of the Lord, bless the Lord.', fallback: 'Praise the Lord from the heavens! Praise him in the heights!' },
      { ref: 'Psalm 148:1-14', label: 'Psalm 148', antiphon: 'Praise the Lord from the heavens.', fallback: 'Praise the Lord! Praise the Lord from the heavens!' },
    ],
    // Mon III
    [
      { ref: 'Psalm 84:1-12', label: 'Psalm 84', antiphon: 'How lovely is your dwelling place, Lord, mighty God.', fallback: 'How lovely are your dwellings, Lord of Armies!\nMy soul longs, and even faints for the courts of the Lord.' },
      { ref: 'Isaiah 2:2-5', label: 'Canticle (Isaiah 2:2-5)', antiphon: 'Come, let us climb the mountain of the Lord.', fallback: 'Come, let us go up to the mountain of the Lord,\nand he will teach us of his ways.' },
      { ref: 'Psalm 96:1-13', label: 'Psalm 96', antiphon: 'Sing to the Lord and bless his name.', fallback: 'Sing to the Lord a new song!\nSing to the Lord, all the earth.' },
    ],
    // Tue III
    [
      { ref: 'Psalm 85:1-13', label: 'Psalm 85', antiphon: 'Lord, you have blessed your land and forgiven the guilt of your people.', fallback: 'Lord, you have been favorable to your land.\nMercy and truth meet together. Righteousness and peace have kissed each other.' },
      { ref: 'Isaiah 26:1-12', label: 'Canticle (Isaiah 26:1-4, 7-9, 12)', antiphon: 'My soul yearns for you in the night, O Lord.', fallback: 'Trust in the Lord forever;\nfor in the Lord is an everlasting rock.' },
      { ref: 'Psalm 67:1-7', label: 'Psalm 67', antiphon: 'May God let his face shine upon us and have mercy on us.', fallback: 'May God be merciful to us, bless us,\nand cause his face to shine on us.' },
    ],
    // Wed III
    [
      { ref: 'Psalm 86:1-17', label: 'Psalm 86', antiphon: 'Turn your ear to me, Lord, and answer me.', fallback: 'Hear, Lord, and answer me,\nfor I am poor and needy.' },
      { ref: 'Isaiah 33:13-16', label: 'Canticle (Isaiah 33:13-16)', antiphon: 'Hear what I have done, you who are far off.', fallback: 'Hear, you who are far off, what I have done;\nand you who are near, acknowledge my might.' },
      { ref: 'Psalm 98:1-9', label: 'Psalm 98', antiphon: 'Sing to the Lord a new song, for he has done marvelous deeds.', fallback: 'Sing to the Lord a new song,\nfor he has done marvelous things!' },
    ],
    // Thu III
    [
      { ref: 'Psalm 87:1-7', label: 'Psalm 87', antiphon: 'Glorious things are told of you, O city of God.', fallback: 'His foundation is in the holy mountains.\nGlorious things are spoken about you, city of God.' },
      { ref: 'Isaiah 40:10-17', label: 'Canticle (Isaiah 40:10-17)', antiphon: 'The Lord God comes with power; his reward is with him.', fallback: 'Behold, the Lord God will come as a mighty one.\nHe will feed his flock like a shepherd.' },
      { ref: 'Psalm 99:1-9', label: 'Psalm 99', antiphon: 'Exalt the Lord our God; bow down before his holy mountain.', fallback: 'The Lord reigns! Let the peoples tremble.\nExalt the Lord our God. Worship at his footstool. He is holy!' },
    ],
    // Fri III
    [
      { ref: 'Psalm 51:1-19', label: 'Psalm 51', antiphon: 'Create a clean heart in me, O God; renew in me a steadfast spirit.', fallback: 'Create in me a clean heart, O God.\nRenew a right spirit within me.' },
      { ref: 'Jeremiah 14:17-21', label: 'Canticle (Jeremiah 14:17-21)', antiphon: 'Lord, we have sinned against you; do not break your covenant with us.', fallback: 'We acknowledge, Lord, our wickedness.\nDo not break your covenant with us.' },
      { ref: 'Psalm 100:1-5', label: 'Psalm 100', antiphon: 'Know that the Lord is God; he made us, we belong to him.', fallback: 'Know that the Lord, he is God.\nIt is he who has made us, and we are his.' },
    ],
    // Sat III
    [
      { ref: 'Psalm 119:145-152', label: 'Psalm 119:145-152', antiphon: 'Your word is truth, O Lord; your decrees endure forever.', fallback: 'You are near, Lord.\nAll your commandments are truth.' },
      { ref: 'Proverbs 9:1-6', label: 'Canticle (Wisdom 9:1-6, 9-11)', antiphon: 'Send forth your wisdom from your holy heavens, O Lord.', fallback: 'God of my fathers, Lord of mercy, give me wisdom that sits by your throne.' },
      { ref: 'Psalm 117:1-2', label: 'Psalm 117', antiphon: 'The Lord’s fidelity endures forever.', fallback: 'Praise the Lord, all you nations! Extol him, all you peoples!' },
    ],
  ],
  // WEEK IV
  [
    // Sun IV
    [
      { ref: 'Psalm 118:1-14', label: 'Psalm 118', antiphon: 'Give thanks to the Lord, for he is good; his love endures forever.', fallback: 'Give thanks to the Lord, for he is good,\nfor his loving kindness endures forever.' },
      { ref: 'Psalm 148:1-12', label: 'Canticle (Daniel 3:52-57)', antiphon: 'Blessed are you, O Lord, in the vault of heaven.', fallback: 'Blessed are you, Lord God of our fathers, worthy of praise and glory forever.' },
      { ref: 'Psalm 150:1-6', label: 'Psalm 150', antiphon: 'Praise God in his holy place.', fallback: 'Praise God in his sanctuary!\nLet everything that has breath praise the Lord!' },
    ],
    // Mon IV
    [
      { ref: 'Psalm 90:1-17', label: 'Psalm 90', antiphon: 'Fill us at daybreak with your kindness, O Lord.', fallback: 'Lord, you have been our dwelling place for all generations.\nSatisfy us in the morning with your loving kindness.' },
      { ref: 'Isaiah 42:10-16', label: 'Canticle (Isaiah 42:10-16)', antiphon: 'Let the ends of the earth sing a new song to the Lord.', fallback: 'Sing to the Lord a new song,\nand his praise from the end of the earth.' },
      { ref: 'Psalm 135:1-12', label: 'Psalm 135:1-12', antiphon: 'Praise the name of the Lord, you servants of the Lord.', fallback: 'Praise the Lord! Praise the Lord’s name!\nPraise him, you servants of the Lord.' },
    ],
    // Tue IV
    [
      { ref: 'Psalm 101:1-8', label: 'Psalm 101', antiphon: 'I will walk with blameless heart within my house, O Lord.', fallback: 'I will sing of loving kindness and justice.\nTo you, Lord, I will sing praises.' },
      { ref: 'Psalm 145:1-13', label: 'Canticle (Daniel 3:26, 27, 29, 34-41)', antiphon: 'Do not withhold your mercy from us, O Lord.', fallback: 'I will exalt you, my God, the King.\nThe Lord is gracious and merciful; slow to anger, and of great loving kindness.' },
      { ref: 'Psalm 144:1-10', label: 'Psalm 144:1-10', antiphon: 'Blessed be the Lord, my rock and my fortress.', fallback: 'Blessed be the Lord, my rock,\nmy loving kindness, my fortress, my high tower, and my deliverer.' },
    ],
    // Wed IV
    [
      { ref: 'Psalm 108:1-13', label: 'Psalm 108', antiphon: 'My heart is ready, O God; I will sing and give you praise.', fallback: 'My heart is steadfast, God.\nI will sing and I will make music with my soul.' },
      { ref: 'Isaiah 61:10-11', label: 'Canticle (Isaiah 61:10–62:5)', antiphon: 'I rejoice heartily in the Lord; in my God is the joy of my soul.', fallback: 'I will greatly rejoice in the Lord!\nMy soul will be joyful in my God.' },
      { ref: 'Psalm 146:1-10', label: 'Psalm 146', antiphon: 'I will praise my God all the days of my life.', fallback: 'Praise the Lord!\nPraise the Lord, my soul! While I live, I will praise the Lord.' },
    ],
    // Thu IV
    [
      { ref: 'Psalm 143:1-11', label: 'Psalm 143:1-11', antiphon: 'In the morning let me know your love, O Lord.', fallback: 'Hear my prayer, Lord.\nCause me to hear your loving kindness in the morning, for I trust in you.' },
      { ref: 'Isaiah 66:10-14', label: 'Canticle (Isaiah 66:10-14)', antiphon: 'Rejoice with Jerusalem and be glad because of her.', fallback: 'Rejoice with Jerusalem, and be glad for her, all you who love her.\nBehold, I will extend peace to her like a river.' },
      { ref: 'Psalm 147:1-11', label: 'Psalm 147:1-11', antiphon: 'It is good to sing praise to our God.', fallback: 'Praise the Lord, for it is good to sing praises to our God;\nfor it is pleasant and fitting to praise him.' },
    ],
    // Fri IV
    [
      { ref: 'Psalm 51:1-19', label: 'Psalm 51', antiphon: 'Lord, open my lips, and my mouth will proclaim your praise.', fallback: 'Lord, open my lips.\nMy mouth will declare your praise.' },
      { ref: 'Psalm 113:1-9', label: 'Canticle (Tobit 13:8-11, 13-15)', antiphon: 'Jerusalem, holy city, praise the Lord your God.', fallback: 'Blessed be the Lord’s name, from this time forward and forever more.' },
      { ref: 'Psalm 147:12-20', label: 'Psalm 147:12-20', antiphon: 'He has blessed your children within you, O Jerusalem.', fallback: 'Praise the Lord, Jerusalem! Praise your God, Zion!\nHe makes peace in your borders.' },
    ],
    // Sat IV
    [
      { ref: 'Psalm 92:1-15', label: 'Psalm 92', antiphon: 'How great are your works, O Lord, how deep your designs.', fallback: 'How great are your works, Lord!\nYour thoughts are very deep.' },
      { ref: 'Ezekiel 36:24-28', label: 'Canticle (Ezekiel 36:24-28)', antiphon: 'I will give you a new heart and place a new spirit within you.', fallback: 'I will give you a new heart, and I will put a new spirit within you.\nYou shall be my people, and I will be your God.' },
      { ref: 'Psalm 8:1-9', label: 'Psalm 8', antiphon: 'O Lord our God, how wonderful your name in all the earth.', fallback: 'Lord, our Lord, how majestic is your name in all the earth!' },
    ],
  ],
];

// Official Roman Liturgy of the Hours — 4-Week Psalter for Evening Prayer (Vespers)
// Indexed by [weekIndex 0..3][dayOfWeek 0=Sun..6=Sat]
// Note: Saturday evening uses Evening Prayer I of Sunday (next day's week)
const VESPERS_PSALTER: Array<Array<[PsalmEntry, PsalmEntry, PsalmEntry]>> = [
  // WEEK I
  [
    // Sun I (EP II)
    [
      { ref: 'Psalm 110:1-7', label: 'Psalm 110:1-5, 7', antiphon: 'The Lord said to my Lord: Sit at my right hand.', fallback: 'The Lord says to my Lord, “Sit at my right hand,\nuntil I make your enemies your footstool for your feet.”' },
      { ref: 'Psalm 114:1-8', label: 'Psalm 114', antiphon: 'At the presence of the Lord, tremble, O earth.', fallback: 'When Israel went out of Egypt,\nJudah became his sanctuary, Israel his dominion.' },
      { ref: 'Revelation 19:1-7', label: 'Canticle (Revelation 19:1-2, 5-7)', antiphon: 'The Lord our God, the Almighty, reigns; let us rejoice and give him glory.', fallback: 'Hallelujah! Salvation, power, and glory belong to our God!\nPraise our God, all you his servants!' },
    ],
    // Mon I
    [
      { ref: 'Psalm 11:1-7', label: 'Psalm 11', antiphon: 'The Lord is just and loves justice; the upright shall see his face.', fallback: 'In the Lord, I take refuge.\nFor the Lord is righteous. He loves righteousness.' },
      { ref: 'Psalm 15:1-5', label: 'Psalm 15', antiphon: 'Lord, who may abide in your tent and dwell on your holy mountain?', fallback: 'Lord, who shall dwell in your sanctuary?\nHe who walks blamelessly and does what is right, and speaks truth in his heart.' },
      { ref: 'Ephesians 1:3-10', label: 'Canticle (Ephesians 1:3-10)', antiphon: 'God chose us in Christ to be holy and blameless in his sight.', fallback: 'Blessed be the God and Father of our Lord Jesus Christ,\nwho has blessed us with every spiritual blessing in the heavenly places in Christ.' },
    ],
    // Tue I
    [
      { ref: 'Psalm 20:1-9', label: 'Psalm 20', antiphon: 'May the Lord answer you in time of trial; may he protect you.', fallback: 'May the Lord answer you in the day of trouble.\nMay the name of the God of Jacob set you up on high.' },
      { ref: 'Psalm 21:1-7', label: 'Psalm 21:2-8, 14', antiphon: 'We will sing and praise your mighty deeds, O Lord.', fallback: 'The king rejoices in your strength, Lord!\nHow greatly he rejoices in your salvation!' },
      { ref: 'Revelation 4:11; 5:9-12', label: 'Canticle (Revelation 4:11; 5:9, 10, 12)', antiphon: 'Lord, you have made us a kingdom of priests to serve our God.', fallback: 'Worthy are you, our Lord and God, to receive the glory, the honor, and the power:\nfor you created all things, and because of your desire they existed and were created!' },
    ],
    // Wed I
    [
      { ref: 'Psalm 27:1-6', label: 'Psalm 27:1-6', antiphon: 'The Lord is my light and my salvation; whom shall I fear?', fallback: 'The Lord is my light and my salvation. Whom shall I fear?\nThe Lord is the strength of my life. Of whom shall I be afraid?' },
      { ref: 'Psalm 27:7-14', label: 'Psalm 27:7-14', antiphon: 'Your face, O Lord, I seek; do not hide your face from me.', fallback: 'Hear, Lord, when I cry with my voice.\nHave mercy also on me, and answer me.' },
      { ref: 'Colossians 1:12-20', label: 'Canticle (Colossians 1:12-20)', antiphon: 'He is the firstborn of all creation; in everything he holds primacy.', fallback: 'Giving thanks to the Father, who made us fit to be partakers of the inheritance of the saints in light.\nHe is the image of the invisible God, the firstborn of all creation.' },
    ],
    // Thu I
    [
      { ref: 'Psalm 30:1-12', label: 'Psalm 30', antiphon: 'I cried to you, Lord, and you healed me; I will praise you forever.', fallback: 'I will extol you, Lord, for you have raised me up.\nLord my God, I cried to you, and you have healed me.' },
      { ref: 'Psalm 32:1-11', label: 'Psalm 32', antiphon: 'Happy are they whose offense is forgiven, whose sin is remitted.', fallback: 'Blessed is he whose disobedience is forgiven,\nwhose sin is covered.' },
      { ref: 'Revelation 11:17-18; 12:10-12', label: 'Canticle (Revelation 11:17-18; 12:10-12)', antiphon: 'The Lord has given him power and glory and kingship.', fallback: 'We give you thanks, Lord God, the Almighty, the one who is and who was,\nbecause you have taken your great power and reigned.' },
    ],
    // Fri I
    [
      { ref: 'Psalm 41:1-13', label: 'Psalm 41', antiphon: 'Heal my soul, O Lord, for I have sinned against you.', fallback: 'Blessed is he who considers the poor.\nThe Lord will deliver him in the day of evil.' },
      { ref: 'Psalm 46:1-11', label: 'Psalm 46', antiphon: 'The Lord of hosts is with us; our stronghold is the God of Jacob.', fallback: 'God is our refuge and strength,\na very present help in trouble.' },
      { ref: 'Revelation 15:3-4', label: 'Canticle (Revelation 15:3-4)', antiphon: 'All nations will come and worship before you, O Lord.', fallback: 'Great and marvelous are your works, Lord God, the Almighty!\nRighteous and true are your ways, you King of the nations.' },
    ],
    // Sat I -> EP I of Sunday Week II
    [
      { ref: 'Psalm 119:105-112', label: 'Psalm 119:105-112', antiphon: 'Your word is a lamp for my feet and a light on my path.', fallback: 'Your word is a lamp to my feet,\nand a light for my path.' },
      { ref: 'Psalm 16:1-11', label: 'Psalm 16', antiphon: 'Keep me safe, O God, for in you I take refuge.', fallback: 'Preserve me, God, for in you do I take refuge.\nYou will show me the path of life.' },
      { ref: 'Philippians 2:6-11', label: 'Canticle (Philippians 2:6-11)', antiphon: 'At the name of Jesus every knee must bend, in heaven, on earth, and under the earth.', fallback: 'Christ Jesus humbled himself, becoming obedient to the point of death.\nTherefore God also highly exalted him, and gave to him the name which is above every name.' },
    ],
  ],
  // WEEK II
  [
    // Sun II (EP II)
    [
      { ref: 'Psalm 110:1-7', label: 'Psalm 110:1-5, 7', antiphon: 'The Lord’s kingdom is an everlasting kingdom.', fallback: 'The Lord says to my Lord, “Sit at my right hand.”' },
      { ref: 'Psalm 115:1-18', label: 'Psalm 115', antiphon: 'Not to us, Lord, not to us, but to your name give glory.', fallback: 'Not to us, Lord, not to us, but to your name give glory,\nfor your loving kindness, and for your truth’s sake.' },
      { ref: 'Revelation 19:1-7', label: 'Canticle (Revelation 19:1-2, 5-7)', antiphon: 'Praise our God, all you his servants, both great and small.', fallback: 'Hallelujah! Salvation, power, and glory belong to our God!' },
    ],
    // Mon II
    [
      { ref: 'Psalm 45:1-9', label: 'Psalm 45:2-10', antiphon: 'Graciousness is poured out upon your lips; therefore God has blessed you forever.', fallback: 'My heart overflows with a noble theme.\nYou are the most excellent of the sons of men. Grace has anointed your lips.' },
      { ref: 'Psalm 45:10-17', label: 'Psalm 45:11-18', antiphon: 'The bridegroom is here; go out to meet Christ the Lord.', fallback: 'I will make your name to be remembered in all generations.\nTherefore the peoples shall give you thanks forever and ever.' },
      { ref: 'Ephesians 1:3-10', label: 'Canticle (Ephesians 1:3-10)', antiphon: 'In Christ God has blessed us with every spiritual blessing.', fallback: 'Blessed be the God and Father of our Lord Jesus Christ,\nwho has blessed us with every spiritual blessing in Christ.' },
    ],
    // Tue II
    [
      { ref: 'Psalm 49:1-12', label: 'Psalm 49:2-13', antiphon: 'Store up for yourselves treasures in heaven, says the Lord.', fallback: 'Hear this, all you peoples.\nListen, all you inhabitants of the world.' },
      { ref: 'Psalm 49:13-20', label: 'Psalm 49:14-21', antiphon: 'God will ransom my soul from the power of the netherworld.', fallback: 'But God will redeem my soul from the power of Sheol,\nfor he will receive me.' },
      { ref: 'Revelation 4:11; 5:9-12', label: 'Canticle (Revelation 4:11; 5:9, 10, 12)', antiphon: 'Worthy is the Lamb who was slain to receive honor and glory.', fallback: 'Worthy are you, our Lord and God, to receive the glory, the honor, and the power.' },
    ],
    // Wed II
    [
      { ref: 'Psalm 62:1-12', label: 'Psalm 62', antiphon: 'In God alone is my soul at rest; from him comes my salvation.', fallback: 'My soul rests in God alone.\nMy salvation is from him.' },
      { ref: 'Psalm 67:1-7', label: 'Psalm 67', antiphon: 'May God bless us and let all the ends of the earth revere him.', fallback: 'May God be merciful to us, bless us,\nand cause his face to shine on us.' },
      { ref: 'Colossians 1:12-20', label: 'Canticle (Colossians 1:12-20)', antiphon: 'All things were created through him and for him.', fallback: 'He is the image of the invisible God, the firstborn of all creation.' },
    ],
    // Thu II
    [
      { ref: 'Psalm 72:1-11', label: 'Psalm 72:1-11', antiphon: 'In his days justice shall flourish and peace until the moon fails.', fallback: 'God, give the king your justice;\nyour righteousness to the royal son.' },
      { ref: 'Psalm 72:12-19', label: 'Psalm 72:12-19', antiphon: 'He rescues the poor when they cry out and the afflicted who have no one to help.', fallback: 'For he will deliver the needy when he cries;\nthe poor, who has no helper.' },
      { ref: 'Revelation 11:17-18; 12:10-12', label: 'Canticle (Revelation 11:17-18; 12:10-12)', antiphon: 'Now have salvation and power come, and the kingdom of our God.', fallback: 'We give you thanks, Lord God, the Almighty, because you have taken your great power and reigned.' },
    ],
    // Fri II
    [
      { ref: 'Psalm 116:1-9', label: 'Psalm 116:1-9', antiphon: 'I will walk in the presence of the Lord in the land of the living.', fallback: 'I love the Lord, because he listens to my voice, and my cries for mercy.' },
      { ref: 'Psalm 121:1-8', label: 'Psalm 121', antiphon: 'The Lord will guard you from all evil; he will guard your life.', fallback: 'I will lift up my eyes to the hills.\nMy help comes from the Lord, who made heaven and earth.' },
      { ref: 'Revelation 15:3-4', label: 'Canticle (Revelation 15:3-4)', antiphon: 'Mighty and wonderful are your works, Lord God Almighty.', fallback: 'Great and marvelous are your works, Lord God, the Almighty!' },
    ],
    // Sat II -> EP I of Sunday Week III
    [
      { ref: 'Psalm 113:1-9', label: 'Psalm 113', antiphon: 'From the rising of the sun to its setting, praised be the name of the Lord.', fallback: 'Praise, you servants of the Lord, praise the Lord’s name.' },
      { ref: 'Psalm 116:10-19', label: 'Psalm 116:10-19', antiphon: 'I will take the cup of salvation and call on the name of the Lord.', fallback: 'I will take the cup of salvation, and call on the Lord’s name.' },
      { ref: 'Philippians 2:6-11', label: 'Canticle (Philippians 2:6-11)', antiphon: 'Jesus Christ is Lord, to the glory of God the Father.', fallback: 'Every tongue should confess that Jesus Christ is Lord, to the glory of God the Father.' },
    ],
  ],
  // WEEK III
  [
    // Sun III (EP II)
    [
      { ref: 'Psalm 110:1-7', label: 'Psalm 110:1-5, 7', antiphon: 'The Lord will send from Zion your scepter of power.', fallback: 'The Lord says to my Lord, “Sit at my right hand.”' },
      { ref: 'Psalm 111:1-10', label: 'Psalm 111', antiphon: 'Great are the works of the Lord, exquisite in all their delights.', fallback: 'I will give thanks to the Lord with my whole heart,\nin the council of the upright, and in the congregation.' },
      { ref: 'Revelation 19:1-7', label: 'Canticle (Revelation 19:1-2, 5-7)', antiphon: 'Salvation, glory, and power belong to our God.', fallback: 'Hallelujah! Salvation, power, and glory belong to our God!' },
    ],
    // Mon III
    [
      { ref: 'Psalm 123:1-4', label: 'Psalm 123', antiphon: 'To you I lift up my eyes, O Lord, enthroned in heaven.', fallback: 'To you I lift up my eyes,\nyou who sit in the heavens.' },
      { ref: 'Psalm 124:1-8', label: 'Psalm 124', antiphon: 'Our help is in the name of the Lord, who made heaven and earth.', fallback: 'Our help is in the Lord’s name,\nwho made heaven and earth.' },
      { ref: 'Ephesians 1:3-10', label: 'Canticle (Ephesians 1:3-10)', antiphon: 'God has planned to unite all things in Christ.', fallback: 'Blessed be the God and Father of our Lord Jesus Christ.' },
    ],
    // Tue III
    [
      { ref: 'Psalm 125:1-5', label: 'Psalm 125', antiphon: 'The Lord surrounds his people now and forever.', fallback: 'Those who trust in the Lord are as Mount Zion,\nwhich can’t be moved, but remains forever.' },
      { ref: 'Psalm 131:1-3', label: 'Psalm 131', antiphon: 'O Israel, hope in the Lord, both now and forever.', fallback: 'Lord, my heart isn’t haughty, nor my eyes lofty.\nIsrael, hope in the Lord, from this time forward and forever more.' },
      { ref: 'Revelation 4:11; 5:9-12', label: 'Canticle (Revelation 4:11; 5:9, 10, 12)', antiphon: 'By your blood you have purchased for God people from every nation.', fallback: 'Worthy are you, our Lord and God, to receive the glory, the honor, and the power.' },
    ],
    // Wed III
    [
      { ref: 'Psalm 126:1-6', label: 'Psalm 126', antiphon: 'The Lord has done great things for us; we are filled with joy.', fallback: 'The Lord has done great things for us,\nand we are glad.' },
      { ref: 'Psalm 127:1-5', label: 'Psalm 127', antiphon: 'Unless the Lord builds the house, in vain do its builders labor.', fallback: 'Unless the Lord builds the house,\nthey who build it labor in vain.' },
      { ref: 'Colossians 1:12-20', label: 'Canticle (Colossians 1:12-20)', antiphon: 'Through Christ God reconciled all things to himself.', fallback: 'He is the image of the invisible God, the firstborn of all creation.' },
    ],
    // Thu III
    [
      { ref: 'Psalm 132:1-10', label: 'Psalm 132:1-10', antiphon: 'Lord, remember David and all his anxious care.', fallback: 'Lord, remember David and all his affliction.' },
      { ref: 'Psalm 132:11-18', label: 'Psalm 132:11-18', antiphon: 'The Lord has chosen Zion and desired it for his dwelling.', fallback: 'For the Lord has chosen Zion.\nHe has desired it for his habitation.' },
      { ref: 'Revelation 11:17-18; 12:10-12', label: 'Canticle (Revelation 11:17-18; 12:10-12)', antiphon: 'The Lord God will give him the throne of David his father.', fallback: 'We give you thanks, Lord God, the Almighty, because you have taken your great power and reigned.' },
    ],
    // Fri III
    [
      { ref: 'Psalm 135:1-12', label: 'Psalm 135:1-12', antiphon: 'Praise the Lord, for the Lord is good; sing praise to his name.', fallback: 'Praise the Lord! Praise the Lord’s name!' },
      { ref: 'Psalm 135:13-21', label: 'Psalm 135:13-21', antiphon: 'Lord, your name stands forever, your fame from age to age.', fallback: 'Your name, Lord, endures forever;\nyour renown, Lord, throughout all generations.' },
      { ref: 'Revelation 15:3-4', label: 'Canticle (Revelation 15:3-4)', antiphon: 'Righteous and true are your ways, O King of the nations.', fallback: 'Great and marvelous are your works, Lord God, the Almighty!' },
    ],
    // Sat III -> EP I of Sunday Week IV
    [
      { ref: 'Psalm 122:1-9', label: 'Psalm 122', antiphon: 'I rejoiced when they said to me: Let us go to the house of the Lord.', fallback: 'I was glad when they said to me, “Let’s go to the Lord’s house!”' },
      { ref: 'Psalm 130:1-8', label: 'Psalm 130', antiphon: 'With the Lord there is mercy and fullness of redemption.', fallback: 'Out of the depths I have cried to you, Lord.\nFor with the Lord there is loving kindness. With him is abundant redemption.' },
      { ref: 'Philippians 2:6-11', label: 'Canticle (Philippians 2:6-11)', antiphon: 'Christ emptied himself and took the form of a slave.', fallback: 'Christ Jesus humbled himself, becoming obedient to the point of death.' },
    ],
  ],
  // WEEK IV
  [
    // Sun IV (EP II)
    [
      { ref: 'Psalm 110:1-7', label: 'Psalm 110:1-5, 7', antiphon: 'The Lord has sworn and will not repent: You are a priest forever.', fallback: 'The Lord says to my Lord, “Sit at my right hand.”' },
      { ref: 'Psalm 112:1-10', label: 'Psalm 112', antiphon: 'Light shines through the darkness for the upright.', fallback: 'Blessed is the man who fears the Lord,\nwho delights greatly in his commandments.' },
      { ref: 'Revelation 19:1-7', label: 'Canticle (Revelation 19:1-2, 5-7)', antiphon: 'The wedding feast of the Lamb has begun, and his bride is prepared.', fallback: 'Hallelujah! Salvation, power, and glory belong to our God!' },
    ],
    // Mon IV
    [
      { ref: 'Psalm 136:1-9', label: 'Psalm 136:1-9', antiphon: 'Give thanks to the Lord, for he is good; his love endures forever.', fallback: 'Give thanks to the Lord, for he is good,\nfor his loving kindness endures forever.' },
      { ref: 'Psalm 136:10-26', label: 'Psalm 136:10-26', antiphon: 'He remembered us in our low estate, for his love endures forever.', fallback: 'Give thanks to the God of heaven,\nfor his loving kindness endures forever.' },
      { ref: 'Ephesians 1:3-10', label: 'Canticle (Ephesians 1:3-10)', antiphon: 'God destined us in love to be his adopted children through Jesus Christ.', fallback: 'Blessed be the God and Father of our Lord Jesus Christ,\nwho has blessed us with every spiritual blessing in Christ.' },
    ],
    // Tue IV (e.g., Dec 22, 2026!)
    [
      {
        ref: 'Psalm 137:1-6',
        label: 'Psalm 137:1-6',
        antiphon: 'How could we sing a song of the Lord in a foreign land?',
        fallback:
          'By the rivers of Babylon, there we sat down.\nYes, we wept, when we remembered Zion.\nOn the willows in its midst, we hung up our harps.\nHow could we sing the Lord’s song in a foreign land?',
      },
      {
        ref: 'Psalm 138:1-8',
        label: 'Psalm 138',
        antiphon: 'In the presence of the angels I will bless you, O Lord.',
        fallback:
          'I will give you thanks with my whole heart.\nBefore the gods, I will sing praises to you.\nI will bow down toward your holy temple,\nand give thanks to your name for your loving kindness and for your truth.',
      },
      {
        ref: 'Revelation 4:11; 5:9-12',
        label: 'Canticle (Revelation 4:11; 5:9, 10, 12)',
        antiphon: 'Worthy are you, Lord our God, to receive glory, honor, and power.',
        fallback:
          'Worthy are you, our Lord and God, to receive the glory, the honor, and the power:\nfor you created all things, and because of your desire they existed and were created!\nWorthy is the Lamb who has been killed to receive the power, wealth, wisdom, strength, honor, glory, and blessing!',
      },
    ],
    // Wed IV
    [
      { ref: 'Psalm 139:1-12', label: 'Psalm 139:1-12', antiphon: 'O Lord, you search me and you know me.', fallback: 'Lord, you have searched me, and you know me.\nYou know my sitting down and my rising up.' },
      { ref: 'Psalm 139:13-24', label: 'Psalm 139:13-18, 23-24', antiphon: 'I thank you, Lord, for the wonder of my being.', fallback: 'I will give thanks to you, for I am fearfully and wonderfully made.\nYour works are wonderful.' },
      { ref: 'Colossians 1:12-20', label: 'Canticle (Colossians 1:12-20)', antiphon: 'Christ is the head of the body, the Church.', fallback: 'He is the image of the invisible God, the firstborn of all creation.' },
    ],
    // Thu IV
    [
      { ref: 'Psalm 144:1-8', label: 'Psalm 144:1-8', antiphon: 'Blessed be the Lord, my rock and my refuge.', fallback: 'Blessed be the Lord, my rock,\nmy loving kindness, my fortress, my high tower, and my deliverer.' },
      { ref: 'Psalm 144:9-15', label: 'Psalm 144:9-15', antiphon: 'Happy the people whose God is the Lord.', fallback: 'I will sing a new song to you, God.\nBlessed are the people whose God is the Lord.' },
      { ref: 'Revelation 11:17-18; 12:10-12', label: 'Canticle (Revelation 11:17-18; 12:10-12)', antiphon: 'The kingdom of the world now belongs to our Lord and his Anointed.', fallback: 'We give you thanks, Lord God, the Almighty, because you have taken your great power and reigned.' },
    ],
    // Fri IV
    [
      { ref: 'Psalm 145:1-13', label: 'Psalm 145:1-13', antiphon: 'The Lord is kind and full of compassion, slow to anger, abounding in love.', fallback: 'I will exalt you, my God, the King.\nThe Lord is gracious and merciful.' },
      { ref: 'Psalm 145:14-21', label: 'Psalm 145:14-21', antiphon: 'The Lord is close to all who call upon him in truth.', fallback: 'The Lord upholds all who fall,\nand raises up all those who are bowed down.' },
      { ref: 'Revelation 15:3-4', label: 'Canticle (Revelation 15:3-4)', antiphon: 'Who would not revere you, Lord, and glorify your name?', fallback: 'Great and marvelous are your works, Lord God, the Almighty!' },
    ],
    // Sat IV -> EP I of Sunday Week I
    [
      { ref: 'Psalm 141:1-9', label: 'Psalm 141:1-9', antiphon: 'Let my prayer rise before you like incense, O Lord.', fallback: 'Lord, I have called on you. Come to me quickly!\nLet my prayer be set before you like incense.' },
      { ref: 'Psalm 142:1-7', label: 'Psalm 142', antiphon: 'You are my refuge, O Lord, my portion in the land of the living.', fallback: 'I cry with my voice to the Lord.\nYou are my refuge, my portion in the land of the living.' },
      { ref: 'Philippians 2:6-11', label: 'Canticle (Philippians 2:6-11)', antiphon: 'The Lord Jesus humbled himself; therefore God raised him on high.', fallback: 'Christ Jesus humbled himself, becoming obedient to the point of death.' },
    ],
  ],
];

// Official 7-day Night Prayer (Compline) Psalter from the Roman Liturgy of the Hours
const COMPLINE_PSALTER: Record<number, PsalmEntry[]> = {
  0: [
    { ref: 'Psalm 91:1-16', label: 'Psalm 91', antiphon: 'Night holds no terrors for me sleeping under God’s wings.', fallback: 'He who dwells in the secret place of the Most High will rest in the shadow of the Almighty.\nHe will cover you with his feathers. Under his wings you will take refuge.' },
  ],
  1: [
    { ref: 'Psalm 86:1-17', label: 'Psalm 86', antiphon: 'O Lord, our God, unwearied is your love for us.', fallback: 'Hear, Lord, and answer me, for I am poor and needy.\nYou, Lord, are good, and ready to forgive, abundant in loving kindness.' },
  ],
  2: [
    { ref: 'Psalm 143:1-11', label: 'Psalm 143:1-11', antiphon: 'Do not hide your face from me; in you I put my trust.', fallback: 'Hear my prayer, Lord. Listen to my petitions.\nCause me to hear your loving kindness in the morning, for I trust in you.' },
  ],
  3: [
    { ref: 'Psalm 31:1-5', label: 'Psalm 31:2-6', antiphon: 'Lord God, be for me a rock of refuge.', fallback: 'In you, Lord, I take refuge.\nInto your hand I commend my spirit. You have redeemed me, Lord, God of truth.' },
    { ref: 'Psalm 130:1-8', label: 'Psalm 130', antiphon: 'Out of the depths I cry to you, O Lord.', fallback: 'Out of the depths I have cried to you, Lord.\nLord, hear my voice. Let your ears be attentive to the voice of my petitions.' },
  ],
  4: [
    { ref: 'Psalm 16:1-11', label: 'Psalm 16', antiphon: 'In you, my God, my body will rest in hope.', fallback: 'Preserve me, God, for in you do I take refuge.\nYou will show me the path of life.' },
  ],
  5: [
    { ref: 'Psalm 88:1-18', label: 'Psalm 88', antiphon: 'Day and night I cry to you, my God.', fallback: 'Lord, the God of my salvation, I have cried day and night before you.\nLet my prayer enter into your presence.' },
  ],
  6: [
    { ref: 'Psalm 4:1-8', label: 'Psalm 4', antiphon: 'Have mercy, Lord, and hear my prayer.', fallback: 'Answer me when I call, God of my righteousness.\nIn peace I will both lay myself down and sleep, for you, Lord alone, make me live in safety.' },
    { ref: 'Psalm 134:1-3', label: 'Psalm 134', antiphon: 'In the silent hours of the night, bless the Lord.', fallback: 'Look! Praise the Lord, all you servants of the Lord, who stand by night in the Lord’s house!' },
  ],
};

// Daytime Prayer (Complementary Psalmody + Psalm 119 rotation)
const DAYTIME_PSALTER: Record<number, PsalmEntry[]> = {
  0: [
    { ref: 'Psalm 118:1-9', label: 'Psalm 118:1-9', antiphon: 'This is the day the Lord has made; let us rejoice and be glad.', fallback: 'Give thanks to the Lord, for he is good, for his loving kindness endures forever.' },
    { ref: 'Psalm 119:1-8', label: 'Psalm 119:1-8', antiphon: 'Blessed are they whose way is blameless, who walk in the law of the Lord.', fallback: 'Blessed are those whose ways are blameless, who walk according to the Lord’s law.' },
  ],
  1: [
    { ref: 'Psalm 119:17-24', label: 'Psalm 119:17-24', antiphon: 'Open my eyes, Lord, that I may behold the wonders of your law.', fallback: 'Open my eyes, that I may see wondrous things out of your law.' },
    { ref: 'Psalm 120:1-7', label: 'Psalm 120', antiphon: 'In my distress I cried to the Lord, and he answered me.', fallback: 'In my distress, I cried to the Lord. He answered me.' },
  ],
  2: [
    { ref: 'Psalm 119:33-40', label: 'Psalm 119:33-40', antiphon: 'Teach me, O Lord, the way of your decrees.', fallback: 'Teach me, Lord, the way of your statutes.\nI will keep them to the end.' },
    { ref: 'Psalm 121:1-8', label: 'Psalm 121', antiphon: 'My help comes from the Lord, who made heaven and earth.', fallback: 'I will lift up my eyes to the hills. Where does my help come from?\nMy help comes from the Lord, who made heaven and earth.' },
  ],
  3: [
    { ref: 'Psalm 119:49-56', label: 'Psalm 119:49-56', antiphon: 'Remember your word to your servant, by which you have given me hope.', fallback: 'Remember your word to your servant, because you gave me hope.' },
    { ref: 'Psalm 122:1-9', label: 'Psalm 122', antiphon: 'Pray for the peace of Jerusalem.', fallback: 'Pray for the peace of Jerusalem. Those who love you will prosper.' },
  ],
  4: [
    { ref: 'Psalm 119:65-72', label: 'Psalm 119:65-72', antiphon: 'The law from your mouth means more to me than silver and gold.', fallback: 'You are good, and do good. Teach me your statutes.' },
    { ref: 'Psalm 123:1-4', label: 'Psalm 123', antiphon: 'Have mercy on us, Lord, have mercy.', fallback: 'To you I lift up my eyes, you who sit in the heavens.' },
  ],
  5: [
    { ref: 'Psalm 119:81-88', label: 'Psalm 119:81-88', antiphon: 'My soul longs for your salvation; I hope in your word.', fallback: 'My soul faints for your salvation. I hope in your word.' },
    { ref: 'Psalm 124:1-8', label: 'Psalm 124', antiphon: 'Our help is in the name of the Lord.', fallback: 'Our help is in the Lord’s name, who made heaven and earth.' },
  ],
  6: [
    { ref: 'Psalm 119:97-104', label: 'Psalm 119:97-104', antiphon: 'How sweet to my taste is your promise, sweeter than honey to my mouth.', fallback: 'How I love your law! It is my meditation all day.' },
    { ref: 'Psalm 125:1-5', label: 'Psalm 125', antiphon: 'Those who trust in the Lord are like Mount Zion, unshaken forever.', fallback: 'Those who trust in the Lord are as Mount Zion, which can’t be moved, but remains forever.' },
  ],
};

// Office of Readings psalm rotation by weekday
const READINGS_PSALTER: Record<number, PsalmEntry[]> = {
  0: [
    { ref: 'Psalm 1:1-6', label: 'Psalm 1', antiphon: 'Day and night he meditates on the law of the Lord.', fallback: 'Blessed is the man who doesn’t walk in the counsel of the wicked,\nbut his delight is in the Lord’s law.' },
    { ref: 'Psalm 2:1-12', label: 'Psalm 2', antiphon: 'You are my Son; this day I have begotten you.', fallback: 'I will tell of the decree: the Lord said to me, “You are my son. Today I have become your father.”' },
  ],
  1: [
    { ref: 'Psalm 18:1-15', label: 'Psalm 18:2-16', antiphon: 'I love you, Lord, my strength, my rock, and my deliverer.', fallback: 'I love you, Lord, my strength. The Lord is my rock, my fortress, and my deliverer.' },
    { ref: 'Psalm 19:7-14', label: 'Psalm 19:8-15', antiphon: 'The law of the Lord is perfect, refreshing the soul.', fallback: 'The Lord’s law is perfect, restoring the soul.\nThe Lord’s covenant is sure, making wise the simple.' },
  ],
  2: [
    { ref: 'Psalm 34:1-10', label: 'Psalm 34:2-11', antiphon: 'I will bless the Lord at all times; his praise shall be ever in my mouth.', fallback: 'I will bless the Lord at all times. His praise will always be in my mouth.\nOh taste and see that the Lord is good.' },
    { ref: 'Psalm 34:11-22', label: 'Psalm 34:12-23', antiphon: 'The Lord is close to the brokenhearted and saves those crushed in spirit.', fallback: 'The Lord is near to those who have a broken heart,\nand saves those who have a crushed spirit.' },
  ],
  3: [
    { ref: 'Psalm 37:1-11', label: 'Psalm 37:1-11', antiphon: 'Trust in the Lord and do good; delight in the Lord.', fallback: 'Trust in the Lord, and do good.\nAlso delight yourself in the Lord, and he will give you the desires of your heart.' },
    { ref: 'Psalm 39:4-13', label: 'Psalm 39:5-14', antiphon: 'Lord, my hope is in you alone.', fallback: 'Now, Lord, what do I wait for? My hope is in you.' },
  ],
  4: [
    { ref: 'Psalm 44:1-8', label: 'Psalm 44:2-9', antiphon: 'In God we boast all the day long, and praise your name forever.', fallback: 'In God we have made our boast all day long.\nWe will give thanks to your name forever.' },
    { ref: 'Psalm 78:1-8', label: 'Psalm 78:1-8', antiphon: 'We will declare the glorious deeds of the Lord to the generation to come.', fallback: 'Listen, my people, to my teaching. Turn your ears to the words of my mouth.' },
  ],
  5: [
    { ref: 'Psalm 22:1-11', label: 'Psalm 22:2-12', antiphon: 'Yet you are enthroned as the Holy One, O praise of Israel.', fallback: 'In you our fathers trusted. They trusted, and you delivered them.' },
    { ref: 'Psalm 69:13-21', label: 'Psalm 69:14-22', antiphon: 'In your great mercy answer me, O God, with your constant help.', fallback: 'Answer me, Lord, for your loving kindness is good.\nAccording to the multitude of your tender mercies, turn to me.' },
  ],
  6: [
    { ref: 'Psalm 105:1-11', label: 'Psalm 105:1-11', antiphon: 'Seek the Lord and his strength; seek always the face of the Lord.', fallback: 'Give thanks to the Lord! Call on his name!\nSeek the Lord and his strength. Seek his face forever more.' },
    { ref: 'Psalm 107:1-9', label: 'Psalm 107:1-9', antiphon: 'Let the redeemed of the Lord give thanks for his steadfast love.', fallback: 'Give thanks to the Lord, for he is good,\nfor his loving kindness endures forever.' },
  ],
};

function getSeasonalHymn(hour: HourId, season: string, month: number, dayNum: number): string {
  if (season === 'Advent') {
    if (hour === 'vespers' && month === 12 && dayNum >= 17 && dayNum <= 23) {
      return 'My soul doth magnify the Lord,\nMy spirit praises God my King,\nWho looked upon his lowly maid\nAnd wondrous grace to earth doth bring.\n\nO King of nations, come in peace,\nDesire of every longing heart;\nMake Jew and Gentile one in love,\nAnd bid the shades of night depart.';
    }
    if (hour === 'vespers') {
      return 'Creator of the stars of night,\nThy people’s everlasting light,\nO Christ, Redeemer of us all,\nWe pray thee hear us when we call.\n\nAt thy great name, majestic now,\nAll knees must bend, all hearts must bow;\nAll things on earth with one accord,\nLike those in heaven, shall call thee Lord.';
    }
    if (hour === 'lauds') {
      return 'Hark! A thrilling voice is sounding;\n“Christ is nigh,” it seems to say;\n“Cast away the works of darkness,\nO ye children of the day.”';
    }
  }
  if (season === 'Christmas Time') {
    return 'O come, all ye faithful, joyful and triumphant,\nO come ye, O come ye to Bethlehem;\nCome and behold him, born the King of angels:\nO come, let us adore him, Christ the Lord.';
  }
  if (season === 'Lent') {
    return 'Lord, who throughout these forty days\nFor us didst fast and pray,\nTeach us with thee to mourn our sins\nAnd close by thee to stay.';
  }
  if (season === 'Easter Time') {
    return 'At the Lamb’s high feast we sing\nPraise to our victorious King,\nWho has washed us in the tide\nFlowing from his pierced side. Alleluia!';
  }

  const ordinaryHymns: Record<HourId, string> = {
    about:
      'O loving Creator of night and of dawn,\nWatch over your servants who gather to pray.',
    invitatory:
      'Come, let us sing to the Lord\nand shout with joy to the Rock who saves us.',
    lauds:
      'Now that the daylight fills the sky,\nWe lift our hearts to God on high,\nThat he, in all we do or say,\nWould keep us free from harm today.',
    daytime:
      'O God of truth, O Lord of might,\nWho orders time and change aright,\nAnd sends the early morning ray,\nAnd lights the glow of perfect day.',
    vespers:
      'O Radiant Light, O Sun divine\nOf God the Father’s deathless face,\nO Image of the light sublime\nThat fills the heavenly dwelling place.',
    compline:
      'Before the ending of the day,\nCreator of the world, we pray\nThat with thy wonted favor, thou\nWouldst be our guard and keeper now.',
  };
  return ordinaryHymns[hour];
}

function getReadingAndResponsory(
  hour: HourId,
  season: string,
  dow: number
): { readingRef: string; readingFallback: string; responsory: string } {
  if (season === 'Advent') {
    if (hour === 'vespers') {
      return {
        readingRef: '1 Thessalonians 5:23-24',
        readingFallback:
          'May the God of peace himself sanctify you completely. May your whole spirit, soul, and body be preserved blameless at the coming of our Lord Jesus Christ. He who calls you is faithful, who will also do it.',
        responsory:
          'Come and set us free, Lord God of power and might.\n— Come and set us free, Lord God of power and might.\nLet your face shine upon us and we shall be saved,\n— Lord God of power and might.\nGlory to the Father, and to the Son, and to the Holy Spirit.\n— Come and set us free, Lord God of power and might.',
      };
    }
    if (hour === 'lauds') {
      return {
        readingRef: 'Romans 13:11-12',
        readingFallback:
          'Now is the hour for you to awaken out of sleep, for salvation is nearer to us now than when we first believed. The night is far gone, and the day is near. Let us throw off the works of darkness, and put on the armor of light.',
        responsory:
          'Christ, Son of the living God, have mercy on us.\n— Christ, Son of the living God, have mercy on us.\nYou are the one who is to come,\n— have mercy on us.\nGlory to the Father, and to the Son, and to the Holy Spirit.\n— Christ, Son of the living God, have mercy on us.',
      };
    }
  }

  const defaults: Record<HourId, { readingRef: string; readingFallback: string; responsory: string }> = {
    about: {
      readingRef: 'Psalm 95:1-7',
      readingFallback:
        'Come, let us sing to the Lord and shout with joy to the Rock who saves us.',
      responsory: 'Come, let us worship Christ the Lord.',
    },
    invitatory: {
      readingRef: 'Psalm 95:1-11',
      readingFallback:
        'Come, let us sing to the Lord and shout with joy to the Rock who saves us.\nLet us approach him with praise and thanksgiving and sing joyful songs to the Lord.',
      responsory:
        'Lord, open my lips.\n— And my mouth will proclaim your praise.',
    },
    lauds: {
      readingRef: 'Romans 13:11-12',
      readingFallback:
        'Now is the hour for you to awaken out of sleep, for salvation is nearer to us now than when we first believed.',
      responsory:
        'Christ, Son of the living God, have mercy on us.\n— Christ, Son of the living God, have mercy on us.\nYou are seated at the right hand of the Father,\n— have mercy on us.',
    },
    daytime: {
      readingRef: 'Philippians 4:6-7',
      readingFallback:
        'In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.',
      responsory:
        'I will bless the Lord at all times.\n— His praise shall always be on my lips.',
    },
    vespers: {
      readingRef: '2 Corinthians 1:3-4',
      readingFallback:
        'Blessed be the God and Father of our Lord Jesus Christ, the Father of mercies and God of all comfort, who comforts us in all our affliction.',
      responsory:
        'Keep us, Lord, as the apple of your eye.\n— Hide us in the shadow of your wings.',
    },
    compline: {
      readingRef: dow === 2 ? '1 Peter 5:8-9' : 'Revelation 22:4-5',
      readingFallback:
        'Be sober and self-controlled. Be watchful. Resist the adversary steadfast in your faith.',
      responsory:
        'Into your hands, Lord, I commend my spirit.\n— Into your hands, Lord, I commend my spirit.\nYou have redeemed us, Lord God of truth.\n— I commend my spirit.\nGlory to the Father, and to the Son, and to the Holy Spirit.\n— Into your hands, Lord, I commend my spirit.',
    },
  };
  return defaults[hour];
}

export function getPsalterWeekIndex(psalterWeekLabel: string): number {
  if (psalterWeekLabel.endsWith('IV')) return 3;
  if (psalterWeekLabel.endsWith('III')) return 2;
  if (psalterWeekLabel.endsWith('II')) return 1;
  return 0;
}

export function getHourPsalterSelection(params: {
  hour: HourId;
  psalterWeekLabel: string;
  dayOfWeek: number; // 0=Sun..6=Sat
  season: string;
  month: number;
  dayOfMonth: number;
}): HourPsalterSelection {
  const { hour, psalterWeekLabel, dayOfWeek, season, month, dayOfMonth } = params;
  const weekIdx = getPsalterWeekIndex(psalterWeekLabel);
  const dow = ((dayOfWeek % 7) + 7) % 7;

  let psalms: PsalmEntry[];
  let isEveningPrayerI = false;
  let psalterDayLabel = `${WEEKDAY_NAMES[dow]}, Week ${ROMAN_WEEKS[weekIdx]}`;

  if (hour === 'lauds') {
    psalms = LAUDS_PSALTER[weekIdx][dow];
  } else if (hour === 'vespers') {
    psalms = VESPERS_PSALTER[weekIdx][dow];
    if (dow === 6) {
      isEveningPrayerI = true;
      const nextWeek = ROMAN_WEEKS[(weekIdx + 1) % 4];
      psalterDayLabel = `Evening Prayer I · Sunday, Week ${nextWeek}`;
    }
  } else if (hour === 'compline') {
    psalms = COMPLINE_PSALTER[dow];
    psalterDayLabel = `Night Prayer · ${WEEKDAY_NAMES[dow]}`;
  } else if (hour === 'daytime') {
    psalms = DAYTIME_PSALTER[dow];
  } else if (hour === 'invitatory') {
    psalms = [
      {
        ref: 'Psalm 95:1-11',
        label: 'Psalm 95',
        antiphon: 'Come, let us worship Christ the Lord.',
        fallback:
          'Come, let us sing to the Lord\nand shout with joy to the Rock who saves us.\nLet us approach him with praise and thanksgiving\nand sing joyful songs to the Lord.',
      },
    ];
    psalterDayLabel = 'Invitatory · Psalm 95';
  } else {
    psalms = READINGS_PSALTER[dow];
  }

  const { readingRef, readingFallback, responsory } = getReadingAndResponsory(
    hour,
    season,
    dow
  );
  const hymn = getSeasonalHymn(hour, season, month, dayOfMonth);

  return {
    psalms,
    readingRef,
    readingFallback,
    responsory,
    hymn,
    isEveningPrayerI,
    psalterDayLabel,
  };
}
