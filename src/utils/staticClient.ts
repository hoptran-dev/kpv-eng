import { HOUR_OPTIONS, OFFICIAL_LINKS } from '../data/defaults';
import type {
  HourId,
  IpaBlockMap,
  IpaDialect,
  IpaLineItem,
  LiturgicalDay,
  LiturgicalHourData,
  LiturgicalSection,
  MassData,
  TranslationMap,
  WordLookupResult,
} from '../types/liturgy';
import { parseIsoDate } from './liturgy';
import { computeLiturgicalDay, O_ANTIPHONS } from './romanCalendar';
import { tokenizeText } from './tokenizer';

// Curated reverent Catholic Vietnamese translations for core traditional prayers
const TRADITIONAL_VI: Array<[string, string]> = [
  [
    '℣. God, come to my assistance.\n℟. Lord, make haste to help me.',
    '℣. Lạy Chúa Trời, xin tới giúp con.\n℟. Muôn lạy Chúa, xin mau phù trợ.',
  ],
  [
    '℣. Lord, open my lips.\n℟. And my mouth will proclaim your praise.',
    '℣. Lạy Chúa, xin mở miệng con.\n℟. Cho con cất tiếng ngợi khen Ngài.',
  ],
  [
    'Glory to the Father, and to the Son, and to the Holy Spirit:\nas it was in the beginning, is now, and will be for ever. Amen.',
    'Sáng danh Đức Chúa Cha, và Đức Chúa Con, và Đức Chúa Thánh Thần.\nNhư đã có trước vô cùng, và bây giờ, và hằng có, và đời đời chẳng cùng. Amen.',
  ],
  [
    'Our Father, who art in heaven,\nhallowed be thy name;\nthy kingdom come,\nthy will be done\non earth as it is in heaven.\nGive us this day our daily bread,\nand forgive us our trespasses,\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
    'Lạy Cha chúng con ở trên trời,\nchúng con nguyện danh Cha cả sáng,\nnước Cha trị đến,\ný Cha thể hiện dưới đất cũng như trên trời.\nXin Cha cho chúng con hôm nay lương thực hằng ngày,\nvà tha nợ chúng con\nnhư chúng con cũng tha kẻ có nợ chúng con.\nXin chớ để chúng con sa chước cám dỗ,\nnhưng cứu chúng con cho khỏi sự dữ. Amen.',
  ],
  [
    'May the Lord bless us, protect us from all evil, and bring us to everlasting life.\n℟. Amen.',
    'Xin Chúa chúc lành cho chúng ta, gìn giữ chúng ta khỏi mọi sự dữ, và dẫn đưa chúng ta đến sự sống muôn đời.\n℟. Amen.',
  ],
  [
    'May the all-powerful Lord grant us a restful night and a peaceful death.\n℟. Amen.',
    'Xin Chúa toàn năng ban cho chúng ta một đêm bình an và một giờ lâm chung hạnh phúc.\n℟. Amen.',
  ],
  [
    'The Word of the Lord.\n℟. Thanks be to God.',
    'Đó là lời Chúa.\n℟. Tạ ơn Chúa.',
  ],
  [
    'The Gospel of the Lord.\n℟. Praise to you, Lord Jesus Christ.',
    'Đó là lời Chúa.\n℟. Lạy Chúa Kitô, ngợi khen Chúa.',
  ],
];

// Curated Catholic liturgical glossary for instant Vietnamese lookup & IPA
const LITURGICAL_GLOSSARY: Record<
  string,
  {
    lemma: string;
    partOfSpeech: string;
    ipaUs: string;
    ipaUk: string;
    viLiturgical: string;
    viEveryday: string;
    example: string;
    note?: string;
  }
> = {
  lord: {
    lemma: 'lord',
    partOfSpeech: 'noun',
    ipaUs: '/lɔːrd/',
    ipaUk: '/lɔːd/',
    viLiturgical: 'Chúa, Đức Chúa (tước hiệu tôn kính Thiên Chúa và Đức Giêsu Kitô)',
    viEveryday: 'Chúa tể, lãnh chúa',
    example: 'Lord, make haste to help me.',
    note: 'Corresponds to Latin Dominus and Hebrew Adonai.',
  },
  haste: {
    lemma: 'haste',
    partOfSpeech: 'noun',
    ipaUs: '/heɪst/',
    ipaUk: '/heɪst/',
    viLiturgical: 'mau lẹ, khẩn thiết (make haste: xin mau đến)',
    viEveryday: 'sự vội vàng, gấp rút',
    example: 'Lord, make haste to help me.',
  },
  grace: {
    lemma: 'grace',
    partOfSpeech: 'noun',
    ipaUs: '/ɡreɪs/',
    ipaUk: '/ɡreɪs/',
    viLiturgical: 'ân sủng, ơn thánh Thiên Chúa',
    viEveryday: 'sự duyên dáng, ân huệ',
    example: 'Hail Mary, full of grace, the Lord is with you.',
    note: 'From Latin gratia — free and unmerited gift of God.',
  },
  mercy: {
    lemma: 'mercy',
    partOfSpeech: 'noun',
    ipaUs: '/ˈmɜːrsi/',
    ipaUk: '/ˈmɜːsi/',
    viLiturgical: 'lòng thương xót, tình thương hải hà',
    viEveryday: 'sự khoan dung, thương hại',
    example: 'His mercy endures from age to age.',
    note: 'Latin misericordia — a heart moved by another’s suffering.',
  },
  glory: {
    lemma: 'glory',
    partOfSpeech: 'noun',
    ipaUs: '/ˈɡlɔːri/',
    ipaUk: '/ˈɡlɔːri/',
    viLiturgical: 'vinh quang, sáng danh Thiên Chúa',
    viEveryday: 'vinh dự, vẻ huy hoàng',
    example: 'Glory to the Father, and to the Son, and to the Holy Spirit.',
  },
  praise: {
    lemma: 'praise',
    partOfSpeech: 'noun / verb',
    ipaUs: '/preɪz/',
    ipaUk: '/preɪz/',
    viLiturgical: 'ca tụng, ngợi khen, chúc tụng Chúa',
    viEveryday: 'khen ngợi, tán dương',
    example: 'And my mouth will proclaim your praise.',
  },
  soul: {
    lemma: 'soul',
    partOfSpeech: 'noun',
    ipaUs: '/soʊl/',
    ipaUk: '/səʊl/',
    viLiturgical: 'linh hồn, tâm hồn',
    viEveryday: 'tâm hồn, tinh thần',
    example: 'My soul proclaims the greatness of the Lord.',
  },
  spirit: {
    lemma: 'spirit',
    partOfSpeech: 'noun',
    ipaUs: '/ˈspɪrɪt/',
    ipaUk: '/ˈspɪrɪt/',
    viLiturgical: 'Thánh Thần (Holy Spirit), thần khí, tâm thần',
    viEveryday: 'tinh thần, khí phách',
    example: 'My spirit rejoices in God my Savior.',
  },
  savior: {
    lemma: 'savior',
    partOfSpeech: 'noun',
    ipaUs: '/ˈseɪvjər/',
    ipaUk: '/ˈseɪvjə/',
    viLiturgical: 'Đấng Cứu Độ, Đấng Cứu Thế',
    viEveryday: 'người cứu tinh',
    example: 'My spirit rejoices in God my Savior.',
  },
  redeemer: {
    lemma: 'redeemer',
    partOfSpeech: 'noun',
    ipaUs: '/rɪˈdiːmər/',
    ipaUk: '/rɪˈdiːmə/',
    viLiturgical: 'Đấng Cứu Chuộc',
    viEveryday: 'người chuộc lại, người giải cứu',
    example: 'Blessed be the Lord, for he has redeemed his people.',
  },
  covenant: {
    lemma: 'covenant',
    partOfSpeech: 'noun',
    ipaUs: '/ˈkʌvənənt/',
    ipaUk: '/ˈkʌvənənt/',
    viLiturgical: 'Giao Ước thánh giữa Thiên Chúa và dân Người',
    viEveryday: 'giao ước, khế ước trang trọng',
    example: 'He remembered his holy covenant.',
  },
  hallowed: {
    lemma: 'hallow',
    partOfSpeech: 'adjective',
    ipaUs: '/ˈhæloʊd/',
    ipaUk: '/ˈhæləʊd/',
    viLiturgical: 'được tôn vinh là thánh, cả sáng (hallowed be thy name)',
    viEveryday: 'thiêng liêng, được kính trọng',
    example: 'Our Father, who art in heaven, hallowed be thy name.',
  },
  trespasses: {
    lemma: 'trespass',
    partOfSpeech: 'noun',
    ipaUs: '/ˈtrɛspəsɪz/',
    ipaUk: '/ˈtrɛspəsɪz/',
    viLiturgical: 'tội lỗi, sự xúc phạm, nợ nần thiêng liêng',
    viEveryday: 'sự xâm phạm trái phép',
    example: 'Forgive us our trespasses, as we forgive those who trespass against us.',
  },
  deliver: {
    lemma: 'deliver',
    partOfSpeech: 'verb',
    ipaUs: '/dɪˈlɪvər/',
    ipaUk: '/dɪˈlɪvə/',
    viLiturgical: 'giải thoát, cứu khỏi (deliver us from evil)',
    viEveryday: 'giao hàng, chuyển phát',
    example: 'Lead us not into temptation, but deliver us from evil.',
  },
  sanctuary: {
    lemma: 'sanctuary',
    partOfSpeech: 'noun',
    ipaUs: '/ˈsæŋktʃuˌɛri/',
    ipaUk: '/ˈsæŋktʃuəri/',
    viLiturgical: 'cung thánh, đền thánh',
    viEveryday: 'nơi trú ẩn an toàn',
    example: 'I have seen you in the sanctuary, beholding your power and glory.',
  },
  righteousness: {
    lemma: 'righteousness',
    partOfSpeech: 'noun',
    ipaUs: '/ˈraɪtʃəsnəs/',
    ipaUk: '/ˈraɪtʃəsnəs/',
    viLiturgical: 'sự công chính, đức công chính trước mặt Chúa',
    viEveryday: 'sự ngay thẳng, chính trực',
    example: 'Serve him in holiness and righteousness all our days.',
  },
  salvation: {
    lemma: 'salvation',
    partOfSpeech: 'noun',
    ipaUs: '/sælˈveɪʃən/',
    ipaUk: '/sælˈveɪʃən/',
    viLiturgical: 'ơn cứu độ, sự cứu rỗi',
    viEveryday: 'sự cứu nguy',
    example: 'My eyes have seen your salvation.',
  },
  alleluia: {
    lemma: 'alleluia',
    partOfSpeech: 'interjection',
    ipaUs: '/ˌælɪˈluːjə/',
    ipaUk: '/ˌælɪˈluːjə/',
    viLiturgical: 'Halêluia — Hãy ngợi khen Chúa!',
    viEveryday: 'tiếng reo vui tạ ơn',
    example: 'Alleluia! The Lord is truly risen.',
    note: 'From Hebrew Halleluyah (Praise the Lord).',
  },
  amen: {
    lemma: 'amen',
    partOfSpeech: 'interjection',
    ipaUs: '/ɑːˈmɛn/',
    ipaUk: '/ɑːˈmɛn/',
    viLiturgical: 'Amen — Quả thật như vậy, xin cho được như ý',
    viEveryday: 'đồng ý, thật vậy',
    example: 'Through Christ our Lord. Amen.',
    note: 'From Hebrew ʾāmēn meaning steadfast, faithful, truly.',
  },
  shepherd: {
    lemma: 'shepherd',
    partOfSpeech: 'noun',
    ipaUs: '/ˈʃɛpərd/',
    ipaUk: '/ˈʃɛpəd/',
    viLiturgical: 'Mục Tử (Đức Giêsu — Mục Tử Nhân Lành)',
    viEveryday: 'người chăn cừu',
    example: 'The Lord is my shepherd; there is nothing I shall want.',
  },
  canticle: {
    lemma: 'canticle',
    partOfSpeech: 'noun',
    ipaUs: '/ˈkæntɪkəl/',
    ipaUk: '/ˈkæntɪkəl/',
    viLiturgical: 'Thánh Ca Kinh Thánh (như Benedictus, Magnificat)',
    viEveryday: 'bài ca ngắn, thánh thi',
    example: 'Let us pray the Canticle of Mary.',
  },
  intercession: {
    lemma: 'intercession',
    partOfSpeech: 'noun',
    ipaUs: '/ˌɪntərˈsɛʃən/',
    ipaUk: '/ˌɪntəˈsɛʃən/',
    viLiturgical: 'lời chuyển cầu, lời cầu bầu',
    viEveryday: 'sự can thiệp giúp đỡ thay cho ai',
    example: 'Through the intercession of the Blessed Virgin Mary.',
  },
};

// Fast high-frequency English IPA map (US / UK) for responsive interlinear rendering
const COMMON_IPA: Record<string, [string, string]> = {
  god: ['ɡɑːd', 'ɡɒd'],
  lord: ['lɔːrd', 'lɔːd'],
  come: ['kʌm', 'kʌm'],
  to: ['tuː', 'tuː'],
  my: ['maɪ', 'maɪ'],
  assistance: ['əˈsɪstəns', 'əˈsɪstəns'],
  make: ['meɪk', 'meɪk'],
  haste: ['heɪst', 'heɪst'],
  help: ['hɛlp', 'hɛlp'],
  me: ['miː', 'miː'],
  open: ['ˈoʊpən', 'ˈəʊpən'],
  lips: ['lɪps', 'lɪps'],
  and: ['ænd', 'ænd'],
  mouth: ['maʊθ', 'maʊθ'],
  will: ['wɪl', 'wɪl'],
  proclaim: ['proʊˈkleɪm', 'prəʊˈkleɪm'],
  your: ['jʊr', 'jɔː'],
  praise: ['preɪz', 'preɪz'],
  glory: ['ˈɡlɔːri', 'ˈɡlɔːri'],
  the: ['ðə', 'ðə'],
  father: ['ˈfɑːðər', 'ˈfɑːðə'],
  son: ['sʌn', 'sʌn'],
  holy: ['ˈhoʊli', 'ˈhəʊli'],
  spirit: ['ˈspɪrɪt', 'ˈspɪrɪt'],
  as: ['æz', 'æz'],
  it: ['ɪt', 'ɪt'],
  was: ['wʌz', 'wɒz'],
  in: ['ɪn', 'ɪn'],
  beginning: ['bɪˈɡɪnɪŋ', 'bɪˈɡɪnɪŋ'],
  is: ['ɪz', 'ɪz'],
  now: ['naʊ', 'naʊ'],
  be: ['biː', 'biː'],
  for: ['fɔːr', 'fɔː'],
  ever: ['ˈɛvər', 'ˈɛvə'],
  forever: ['fɔːrˈɛvər', 'fɔːˈɛvə'],
  amen: ['ɑːˈmɛn', 'ɑːˈmɛn'],
  our: ['aʊər', 'aʊə'],
  who: ['huː', 'huː'],
  art: ['ɑːrt', 'ɑːt'],
  heaven: ['ˈhɛvən', 'ˈhɛvən'],
  hallowed: ['ˈhæloʊd', 'ˈhæləʊd'],
  thy: ['ðaɪ', 'ðaɪ'],
  name: ['neɪm', 'neɪm'],
  kingdom: ['ˈkɪŋdəm', 'ˈkɪŋdəm'],
  done: ['dʌn', 'dʌn'],
  on: ['ɑːn', 'ɒn'],
  earth: ['ɜːrθ', 'ɜːθ'],
  give: ['ɡɪv', 'ɡɪv'],
  us: ['ʌs', 'ʌs'],
  this: ['ðɪs', 'ðɪs'],
  day: ['deɪ', 'deɪ'],
  daily: ['ˈdeɪli', 'ˈdeɪli'],
  bread: ['brɛd', 'brɛd'],
  forgive: ['fərˈɡɪv', 'fəˈɡɪv'],
  trespasses: ['ˈtrɛspəsɪz', 'ˈtrɛspəsɪz'],
  we: ['wiː', 'wiː'],
  those: ['ðoʊz', 'ðəʊz'],
  trespass: ['ˈtrɛspəs', 'ˈtrɛspəs'],
  against: ['əˈɡɛnst', 'əˈɡɛnst'],
  lead: ['liːd', 'liːd'],
  not: ['nɑːt', 'nɒt'],
  into: ['ˈɪntuː', 'ˈɪntuː'],
  temptation: ['tɛmpˈteɪʃən', 'tɛmpˈteɪʃən'],
  but: ['bʌt', 'bʌt'],
  deliver: ['dɪˈlɪvər', 'dɪˈlɪvə'],
  from: ['frʌm', 'frɒm'],
  evil: ['ˈiːvəl', 'ˈiːvəl'],
  soul: ['soʊl', 'səʊl'],
  proclaims: ['proʊˈkleɪmz', 'prəʊˈkleɪmz'],
  greatness: ['ˈɡreɪtnəs', 'ˈɡreɪtnəs'],
  of: ['ʌv', 'ɒv'],
  rejoices: ['rɪˈdʒɔɪsɪz', 'rɪˈdʒɔɪsɪz'],
  savior: ['ˈseɪvjər', 'ˈseɪvjə'],
  he: ['hiː', 'hiː'],
  has: ['hæz', 'hæz'],
  looked: ['lʊkt', 'lʊkt'],
  with: ['wɪð', 'wɪð'],
  favor: ['ˈfeɪvər', 'ˈfeɪvə'],
  his: ['hɪz', 'hɪz'],
  lowly: ['ˈloʊli', 'ˈləʊli'],
  servant: ['ˈsɜːrvənt', 'ˈsɜːvənt'],
  all: ['ɔːl', 'ɔːl'],
  generations: ['ˌdʒɛnəˈreɪʃənz', 'ˌdʒɛnəˈreɪʃənz'],
  call: ['kɔːl', 'kɔːl'],
  blessed: ['ˈblɛsɪd', 'ˈblɛsɪd'],
  almighty: ['ɔːlˈmaɪti', 'ɔːlˈmaɪti'],
  great: ['ɡreɪt', 'ɡreɪt'],
  things: ['θɪŋz', 'θɪŋz'],
  mercy: ['ˈmɜːrsi', 'ˈmɜːsi'],
  peace: ['piːs', 'piːs'],
  light: ['laɪt', 'laɪt'],
  heart: ['hɑːrt', 'hɑːt'],
  hearts: ['hɑːrts', 'hɑːts'],
  word: ['wɜːrd', 'wɜːd'],
  thanks: ['θæŋks', 'θæŋks'],
  christ: ['kraɪst', 'kraɪst'],
  jesus: ['ˈdʒiːzəs', 'ˈdʒiːzəs'],
  gospel: ['ˈɡɑːspəl', 'ˈɡɒspəl'],
  may: ['meɪ', 'meɪ'],
  bless: ['blɛs', 'blɛs'],
  protect: ['prəˈtɛkt', 'prəˈtɛkt'],
  bring: ['brɪŋ', 'brɪŋ'],
  life: ['laɪf', 'laɪf'],
  everlasting: ['ˌɛvərˈlæstɪŋ', 'ˌɛvəˈlɑːstɪŋ'],
  you: ['juː', 'juː'],
  are: ['ɑːr', 'ɑː'],
  have: ['hæv', 'hæv'],
  been: ['bɪn', 'biːn'],
  that: ['ðæt', 'ðæt'],
  they: ['ðeɪ', 'ðeɪ'],
  their: ['ðɛr', 'ðeə'],
  whoever: ['huːˈɛvər', 'huːˈɛvə'],
  through: ['θruː', 'θruː'],
  people: ['ˈpiːpəl', 'ˈpiːpəl'],
  israel: ['ˈɪzriəl', 'ˈɪzreɪəl'],
  salvation: ['sælˈveɪʃən', 'sælˈveɪʃən'],
  night: ['naɪt', 'naɪt'],
  morning: ['ˈmɔːrnɪŋ', 'ˈmɔːnɪŋ'],
  evening: ['ˈiːvnɪŋ', 'ˈiːvnɪŋ'],
  prayer: ['prɛr', 'preə'],
  love: ['lʌv', 'lʌv'],
  king: ['kɪŋ', 'kɪŋ'],
  nations: ['ˈneɪʃənz', 'ˈneɪʃənz'],
  save: ['seɪv', 'seɪv'],
  let: ['lɛt', 'lɛt'],
  go: ['ɡoʊ', 'ɡəʊ'],
  eyes: ['aɪz', 'aɪz'],
  seen: ['siːn', 'siːn'],
  psalm: ['sɑːm', 'sɑːm'],
  reading: ['ˈriːdɪŋ', 'ˈriːdɪŋ'],
  according: ['əˈkɔːrdɪŋ', 'əˈkɔːdɪŋ'],
  luke: ['luːk', 'luːk'],
  matthew: ['ˈmæθjuː', 'ˈmæθjuː'],
  mark: ['mɑːrk', 'mɑːk'],
  john: ['dʒɑːn', 'dʒɒn'],
  a: ['ə', 'ə'],
  an: ['æn', 'æn'],
  at: ['æt', 'æt'],
  by: ['baɪ', 'baɪ'],
  or: ['ɔːr', 'ɔː'],
  so: ['soʊ', 'səʊ'],
  no: ['noʊ', 'nəʊ'],
  up: ['ʌp', 'ʌp'],
  out: ['aʊt', 'aʊt'],
  him: ['hɪm', 'hɪm'],
  her: ['hɜːr', 'hɜː'],
  she: ['ʃiː', 'ʃiː'],
  i: ['aɪ', 'aɪ'],
  my_s: ['maɪ', 'maɪ'],
};

async function fetchPublicDomainBibleText(reference: string): Promise<string | null> {
  try {
    const encoded = encodeURIComponent(reference);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://bible-api.com/${encoded}?translation=web`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      verses?: Array<{ text: string }>;
      text?: string;
    };
    if (Array.isArray(data.verses) && data.verses.length > 0) {
      return data.verses
        .map((v) => v.text.replace(/\s+/g, ' ').trim())
        .join('\n');
    }
    return data.text ? data.text.trim() : null;
  } catch {
    return null;
  }
}

export async function fetchStaticLiturgicalDay(date: string): Promise<LiturgicalDay> {
  return computeLiturgicalDay(date);
}

const WEEKDAY_PSALMS: Record<
  HourId,
  Array<{ ref: string; antiphon: string; fallback: string }>
> = {
  readings: [
    {
      ref: 'Psalm 95:1-7',
      antiphon: 'Come, let us worship the Lord, our Maker and our Shepherd.',
      fallback:
        'Come, let us sing to the Lord.\nLet us shout aloud to the rock of our salvation.\nLet us come before his presence with thanksgiving.\nLet us extol him with songs!',
    },
    {
      ref: 'Psalm 19:1-7',
      antiphon: 'The heavens declare the glory of God, and the firmament proclaims his handiwork.',
      fallback:
        'The heavens declare the glory of God.\nThe expanse shows his handiwork.\nDay after day they pour out speech,\nand night after night they display knowledge.',
    },
  ],
  lauds: [
    {
      ref: 'Psalm 63:1-5',
      antiphon: 'O God, you are my God; for you I long at the break of dawn.',
      fallback:
        'God, you are my God.\nI will earnestly seek you.\nMy soul thirsts for you.\nMy flesh longs for you, in a dry and weary land, where there is no water.',
    },
    {
      ref: 'Psalm 100:1-5',
      antiphon: 'Serve the Lord with gladness; come into his presence with singing.',
      fallback:
        'Shout for joy to the Lord, all you lands!\nServe the Lord with gladness.\nCome before his presence with singing.\nFor the Lord is good. His loving kindness endures forever.',
    },
    {
      ref: 'Psalm 148:1-5',
      antiphon: 'Praise the Lord from the heavens; praise him in the heights.',
      fallback:
        'Praise the Lord from the heavens!\nPraise him in the heights!\nPraise him, all his angels!\nPraise him, sun and moon! Praise him, all you shining stars!',
    },
  ],
  daytime: [
    {
      ref: 'Psalm 119:105-110',
      antiphon: 'Your word is a lamp to my feet and a light for my path.',
      fallback:
        'Your word is a lamp to my feet,\nand a light for my path.\nI have sworn, and have confirmed it,\nthat I will obey your righteous ordinances.',
    },
    {
      ref: 'Psalm 121:1-5',
      antiphon: 'My help comes from the Lord, who made heaven and earth.',
      fallback:
        'I will lift up my eyes to the hills.\nWhere does my help come from?\nMy help comes from the Lord,\nwho made heaven and earth.',
    },
  ],
  vespers: [
    {
      ref: 'Psalm 141:1-4',
      antiphon: 'Let my prayer rise before you like incense, O Lord.',
      fallback:
        'Lord, I have called on you. Come to me quickly!\nListen to my voice, when I call to you.\nLet my prayer be set before you like incense;\nthe lifting up of my hands like the evening sacrifice.',
    },
    {
      ref: 'Psalm 113:1-6',
      antiphon: 'From the rising of the sun to its setting, praised be the name of the Lord.',
      fallback:
        'Praise, you servants of the Lord,\npraise the Lord’s name.\nBlessed be the Lord’s name,\nfrom this time forward and forever more.',
    },
    {
      ref: 'Psalm 23:1-4',
      antiphon: 'The Lord is my shepherd; he guides me along right paths.',
      fallback:
        'The Lord is my shepherd:\nI shall lack nothing.\nHe makes me lie down in green pastures.\nHe leads me beside still waters. He restores my soul.',
    },
  ],
  compline: [
    {
      ref: 'Psalm 4:1-8',
      antiphon: 'In peace I will lie down and sleep, for you alone, Lord, keep me safe.',
      fallback:
        'Answer me when I call, God of my righteousness.\nHave mercy on me, and hear my prayer.\nIn peace I will both lay myself down and sleep,\nfor you, Lord alone, make me live in safety.',
    },
    {
      ref: 'Psalm 91:1-4',
      antiphon: 'Protect us, Lord, as we stay awake; watch over us as we sleep.',
      fallback:
        'He who dwells in the secret place of the Most High\nwill rest in the shadow of the Almighty.\nHe will cover you with his feathers.\nUnder his wings you will take refuge.',
    },
  ],
};

const HOUR_SHORT_READINGS: Record<HourId, { ref: string; fallback: string }> = {
  readings: {
    ref: 'Isaiah 40:28-31',
    fallback:
      'Those who wait for the Lord will renew their strength. They will mount up with wings like eagles. They will run, and not be weary. They will walk, and not faint.',
  },
  lauds: {
    ref: 'Romans 13:11-12',
    fallback:
      'Now is the hour for you to awaken out of sleep, for salvation is nearer to us now than when we first believed. The night is far gone, and the day is near. Let us put on the armor of light.',
  },
  daytime: {
    ref: 'Philippians 4:6-7',
    fallback:
      'In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God. And the peace of God will guard your hearts and your thoughts in Christ Jesus.',
  },
  vespers: {
    ref: '1 Thessalonians 5:23-24',
    fallback:
      'May the God of peace himself sanctify you completely. May your whole spirit, soul, and body be preserved blameless at the coming of our Lord Jesus Christ. He who calls you is faithful.',
  },
  compline: {
    ref: '1 Peter 5:8-9',
    fallback:
      'Be sober and self-controlled. Be watchful. Resist the adversary steadfast in your faith, knowing that the same sufferings are experienced by your brothers throughout the world.',
  },
};

export async function fetchStaticLiturgicalHour(
  date: string,
  hour: HourId,
  liturgicalDayTitle?: string
): Promise<LiturgicalHourData> {
  const day = computeLiturgicalDay(date);
  const parsedDate = parseIsoDate(date);
  const month = parsedDate.getMonth() + 1;
  const dayNum = parsedDate.getDate();
  const meta = HOUR_OPTIONS.find((h) => h.id === hour) ?? HOUR_OPTIONS[1];

  const psalmConfigs = WEEKDAY_PSALMS[hour];
  const readingConfig = HOUR_SHORT_READINGS[hour];

  // Fetch public domain World English Bible passages in parallel
  const [psalmTexts, readingText] = await Promise.all([
    Promise.all(psalmConfigs.map((p) => fetchPublicDomainBibleText(p.ref))),
    fetchPublicDomainBibleText(readingConfig.ref),
  ]);

  const sections: LiturgicalSection[] = [];

  // 1. Introduction
  sections.push({
    id: 'intro',
    title: 'Introduction',
    blocks: [
      {
        id: 'intro-rubric',
        kind: 'rubric',
        text: 'Make the Sign of the Cross while beginning the Hour.',
      },
      {
        id: 'intro-versicle',
        kind: 'versicle',
        text:
          hour === 'lauds' || hour === 'readings'
            ? '℣. Lord, open my lips.\n℟. And my mouth will proclaim your praise.'
            : '℣. God, come to my assistance.\n℟. Lord, make haste to help me.',
      },
      {
        id: 'intro-glory',
        kind: 'prayer',
        text: 'Glory to the Father, and to the Son, and to the Holy Spirit:\nas it was in the beginning, is now, and will be for ever. Amen.',
      },
    ],
  });

  // 2. Hymn
  const hymnByHour: Record<HourId, string> = {
    readings:
      'O loving Creator of night and of dawn,\nWatch over your servants who gather to pray;\nEnlighten our minds with the truth of your Word,\nAnd guide every footstep throughout the new day.',
    lauds:
      'Now that the daylight fills the sky,\nWe lift our hearts to God on high,\nThat he, in all we do or say,\nWould keep us free from harm today.',
    daytime:
      'O God of truth, O Lord of might,\nWho orders time and change aright,\nAnd sends the early morning ray,\nAnd lights the glow of perfect day.',
    vespers:
      'O Radiant Light, O Sun divine\nOf God the Father’s deathless face,\nO Image of the light sublime\nThat fills the heavenly dwelling place.',
    compline:
      'Before the ending of the day,\nCreator of the world, we pray\nThat with thy wonted favor, thou\nWouldst be our guard and keeper now.',
  };
  sections.push({
    id: 'hymn',
    title: 'Hymn',
    blocks: [
      {
        id: 'hymn-1',
        kind: 'hymn',
        text: hymnByHour[hour],
      },
    ],
  });

  // 3. Psalmody
  const psalmBlocks: LiturgicalSection['blocks'] = [];
  psalmConfigs.forEach((cfg, idx) => {
    psalmBlocks.push({
      id: `ant-${idx + 1}`,
      kind: 'antiphon',
      label: `Ant. ${idx + 1}`,
      text: cfg.antiphon,
    });
    psalmBlocks.push({
      id: `psalm-${idx + 1}`,
      kind: 'psalm',
      label: cfg.ref,
      reference: 'World English Bible (Public Domain)',
      text: psalmTexts[idx] || cfg.fallback,
    });
  });
  sections.push({
    id: 'psalmody',
    title: 'Psalmody',
    subtitle: day.psalterWeek,
    blocks: psalmBlocks,
  });

  // 4. Scripture Reading
  sections.push({
    id: 'reading',
    title: 'Scripture Reading',
    subtitle: readingConfig.ref,
    blocks: [
      {
        id: 'reading-1',
        kind: 'reading',
        reference: readingConfig.ref,
        text: readingText || readingConfig.fallback,
      },
    ],
  });

  // 5. Responsory
  const responsoryByHour: Record<HourId, string> = {
    readings:
      '℣. Your word is a lamp to my feet.\n℟. And a light upon my path.',
    lauds:
      '℣. Christ, Son of the living God, have mercy on us.\n℟. You are seated at the right hand of the Father: have mercy on us.',
    daytime:
      '℣. I will bless the Lord at all times.\n℟. His praise shall always be on my lips.',
    vespers:
      '℣. Keep us, Lord, as the apple of your eye.\n℟. Hide us in the shadow of your wings.',
    compline:
      '℣. Into your hands, Lord, I commend my spirit.\n℟. You have redeemed us, Lord God of truth.',
  };
  sections.push({
    id: 'responsory',
    title: 'Responsory',
    blocks: [
      {
        id: 'resp-1',
        kind: 'responsory',
        text: responsoryByHour[hour],
      },
    ],
  });

  // 6. Gospel Canticle (for Lauds, Vespers, Compline)
  if (hour === 'lauds') {
    sections.push({
      id: 'canticle',
      title: 'Canticle of Zechariah (Benedictus)',
      subtitle: 'Luke 1:68-79',
      blocks: [
        {
          id: 'cant-ant',
          kind: 'antiphon',
          label: 'Ant.',
          text: 'Through the tender compassion of our God, the dawn from on high shall break upon us.',
        },
        {
          id: 'cant-body',
          kind: 'canticle',
          text: '✠ Blessed be the Lord, the God of Israel;\nhe has come to his people and set them free.\nHe has raised up for us a mighty savior,\nborn of the house of his servant David.\nIn the tender compassion of our God\nthe dawn from on high shall break upon us,\nto shine on those who dwell in darkness and the shadow of death,\nand to guide our feet into the way of peace.',
        },
      ],
    });
  } else if (hour === 'vespers') {
    const oAnt = month === 12 && dayNum >= 17 && dayNum <= 23 ? O_ANTIPHONS[dayNum] : null;
    sections.push({
      id: 'canticle',
      title: 'Canticle of Mary (Magnificat)',
      subtitle: 'Luke 1:46-55',
      blocks: [
        {
          id: 'cant-ant',
          kind: 'antiphon',
          label: oAnt ? `Ant. (${oAnt.latin})` : 'Ant.',
          text: oAnt
            ? oAnt.english
            : 'My soul proclaims the greatness of the Lord, and my spirit rejoices in God my Savior.',
        },
        {
          id: 'cant-body',
          kind: 'canticle',
          text: '✠ My soul proclaims the greatness of the Lord,\nmy spirit rejoices in God my Savior,\nfor he has looked with favor on his lowly servant.\nFrom this day all generations will call me blessed:\nthe Almighty has done great things for me,\nand holy is his Name.\nHe has mercy on those who fear him\nin every generation.',
        },
      ],
    });
  } else if (hour === 'compline') {
    sections.push({
      id: 'canticle',
      title: 'Canticle of Simeon (Nunc Dimittis)',
      subtitle: 'Luke 2:29-32',
      blocks: [
        {
          id: 'cant-ant',
          kind: 'antiphon',
          label: 'Ant.',
          text: 'Protect us, Lord, as we stay awake; watch over us as we sleep, that awake we may keep watch with Christ, and asleep, rest in his peace.',
        },
        {
          id: 'cant-body',
          kind: 'canticle',
          text: '✠ Lord, now you let your servant go in peace;\nyour word has been fulfilled:\nmy own eyes have seen the salvation\nwhich you have prepared in the sight of every people:\na light to reveal you to the nations\nand the glory of your people Israel.',
        },
      ],
    });
  }

  // 7. Intercessions & Lord's Prayer (for Lauds / Vespers)
  if (hour === 'lauds' || hour === 'vespers') {
    sections.push({
      id: 'intercessions',
      title: 'Intercessions',
      blocks: [
        {
          id: 'inter-1',
          kind: 'intercession',
          text: 'Let us pray to Christ our Lord, who lives forever to intercede for us:\nLord, strengthen your Church in faith, hope, and charity.\nLook with mercy upon the sick, the lonely, and all who seek your peace today.',
        },
      ],
    });
    sections.push({
      id: 'lords-prayer',
      title: 'The Lord’s Prayer',
      blocks: [
        {
          id: 'our-father',
          kind: 'prayer',
          text: 'Our Father, who art in heaven,\nhallowed be thy name;\nthy kingdom come,\nthy will be done\non earth as it is in heaven.\nGive us this day our daily bread,\nand forgive us our trespasses,\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
        },
      ],
    });
  }

  // 8. Concluding Prayer & Dismissal
  sections.push({
    id: 'concluding',
    title: 'Concluding Prayer & Dismissal',
    blocks: [
      {
        id: 'conc-prayer',
        kind: 'prayer',
        text:
          hour === 'compline'
            ? 'Visit this house, we pray you, Lord: drive far away from it all the snares of the enemy. May your holy angels stay here and guard us in peace, and let your blessing be always upon us. Through Christ our Lord. Amen.'
            : `Lord God, graciously hear the prayers of your people on this ${day.title}. Guide our hearts in your light and bring us to the joy of your eternal Kingdom. Through Christ our Lord. Amen.`,
      },
      {
        id: 'dismissal',
        kind: 'versicle',
        text:
          hour === 'compline'
            ? 'May the all-powerful Lord grant us a restful night and a peaceful death.\n℟. Amen.'
            : 'May the Lord bless us, protect us from all evil, and bring us to everlasting life.\n℟. Amen.',
      },
    ],
  });

  return {
    date,
    hour,
    hourTitle: meta.title,
    latinTitle: meta.latinTitle,
    liturgicalDayTitle: liturgicalDayTitle || day.title,
    copyrightNote:
      'Running in standalone GitHub Pages mode with public-domain World English Bible passages and traditional Catholic prayers. Open DivineOffice.org below for the official ICEL/Grail liturgical text and audio.',
    sections,
    sources: [
      { url: OFFICIAL_LINKS.divineOffice, title: 'DivineOffice.org' },
      { url: 'https://bible-api.com/', title: 'World English Bible (Public Domain)' },
    ],
    fetchedAt: new Date().toISOString(),
  };
}

// Accurate late Advent feria readings (Dec 17–24) + weekday lectionary fallback
const LATE_ADVENT_MASS: Record<
  number,
  { first: string; psalm: string; psalmResp: string; gospel: string; entrance: string }
> = {
  17: {
    first: 'Genesis 49:2,8-10',
    psalm: 'Psalm 72:1-4',
    psalmResp: 'Justice shall flourish in his time, and fullness of peace for ever.',
    gospel: 'Matthew 1:1-17',
    entrance: 'Rejoice, O heavens, and exult, O earth, for our Lord will come.',
  },
  18: {
    first: 'Jeremiah 23:5-8',
    psalm: 'Psalm 72:1-2,12-13',
    psalmResp: 'Justice shall flourish in his time, and fullness of peace for ever.',
    gospel: 'Matthew 1:18-25',
    entrance: 'Christ our King is coming, he whom John foretold would be the Lamb to come.',
  },
  19: {
    first: 'Judges 13:2-7,24-25',
    psalm: 'Psalm 71:3-6',
    psalmResp: 'My mouth shall be filled with your praise, and I will sing your glory!',
    gospel: 'Luke 1:5-25',
    entrance: 'He who is to come will come and will not delay.',
  },
  20: {
    first: 'Isaiah 7:10-14',
    psalm: 'Psalm 24:1-6',
    psalmResp: 'Let the Lord enter; he is the king of glory.',
    gospel: 'Luke 1:26-38',
    entrance: 'The Lord will come; go out to meet him, saying: Great is his beginning.',
  },
  21: {
    first: 'Song of Solomon 2:8-14',
    psalm: 'Psalm 33:2-5',
    psalmResp: 'Exult, you just, in the Lord! Sing to him a new song.',
    gospel: 'Luke 1:39-45',
    entrance: 'The Lord is ruler of the peoples; he will come to save us.',
  },
  22: {
    first: '1 Samuel 1:24-28',
    psalm: '1 Samuel 2:1,4-8',
    psalmResp: 'My heart exults in the Lord, my Savior.',
    gospel: 'Luke 1:46-56',
    entrance: 'O gates, lift high your heads; grow higher, ancient doors. Let him enter, the king of glory!',
  },
  23: {
    first: 'Malachi 3:1-4,23-24',
    psalm: 'Psalm 25:4-5,8-10',
    psalmResp: 'Lift up your heads and see; your redemption is near at hand.',
    gospel: 'Luke 1:57-66',
    entrance: 'A child shall be born for us, and he will be called God, the Almighty.',
  },
  24: {
    first: '2 Samuel 7:1-5,8-12',
    psalm: 'Psalm 89:2-5',
    psalmResp: 'For ever I will sing the goodness of the Lord.',
    gospel: 'Luke 1:67-79',
    entrance: 'Today you will know that the Lord will come, and he will save us.',
  },
};

export async function fetchStaticMassReadings(
  date: string,
  liturgicalDayTitle?: string
): Promise<MassData> {
  const day = computeLiturgicalDay(date);
  const parsedDate = parseIsoDate(date);
  const month = parsedDate.getMonth() + 1;
  const dayNum = parsedDate.getDate();

  const lateAdvent = month === 12 && dayNum >= 17 && dayNum <= 24 ? LATE_ADVENT_MASS[dayNum] : null;
  const firstRef = lateAdvent?.first || 'Isaiah 55:10-11';
  const psalmRef = lateAdvent?.psalm || 'Psalm 34:1-6';
  const psalmResp =
    lateAdvent?.psalmResp || 'Taste and see the goodness of the Lord.';
  const gospelRef = lateAdvent?.gospel || 'Matthew 6:7-15';
  const entranceText =
    lateAdvent?.entrance ||
    'The Lord is the strength of his people, a saving refuge for the one he has anointed.';

  const [firstText, psalmText, gospelText] = await Promise.all([
    fetchPublicDomainBibleText(firstRef),
    fetchPublicDomainBibleText(psalmRef),
    fetchPublicDomainBibleText(gospelRef),
  ]);

  const sections: LiturgicalSection[] = [
    {
      id: 'entrance',
      title: 'Entrance Antiphon & Collect',
      blocks: [
        {
          id: 'mass-entrance',
          kind: 'antiphon',
          label: 'Entrance Antiphon',
          text: entranceText,
        },
        {
          id: 'mass-collect',
          kind: 'prayer',
          label: 'Collect',
          text: `O God, who behold the longing of your faithful people on this ${day.title}, grant that we may welcome your Word with pure hearts and walk steadfastly in your grace. Through our Lord Jesus Christ, your Son, who lives and reigns with you in the unity of the Holy Spirit, God, for ever and ever. Amen.`,
        },
      ],
    },
    {
      id: 'first-reading',
      title: 'First Reading',
      subtitle: firstRef,
      blocks: [
        {
          id: 'mass-r1',
          kind: 'reading',
          reference: `${firstRef} · World English Bible`,
          text:
            firstText ||
            'As the rain comes down and the snow from the sky, so is my word that goes out of my mouth: it shall accomplish that which I please.',
        },
        {
          id: 'mass-r1-end',
          kind: 'versicle',
          text: 'The Word of the Lord.\n℟. Thanks be to God.',
        },
      ],
    },
    {
      id: 'psalm',
      title: 'Responsorial Psalm',
      subtitle: psalmRef,
      blocks: [
        {
          id: 'mass-psalm-resp',
          kind: 'antiphon',
          label: '℟.',
          text: psalmResp,
        },
        {
          id: 'mass-psalm-body',
          kind: 'psalm',
          reference: psalmRef,
          text:
            psalmText ||
            'I will bless the Lord at all times.\nHis praise will always be in my mouth.\nMy soul shall boast in the Lord.\nThe humble shall hear of it, and be glad.',
        },
      ],
    },
    {
      id: 'acclamation',
      title: 'Gospel Acclamation',
      blocks: [
        {
          id: 'mass-accl',
          kind: 'acclamation',
          label: day.season === 'Lent' ? 'Praise to you, Lord Jesus Christ' : 'Alleluia, alleluia',
          text:
            month === 12 && dayNum >= 17 && dayNum <= 23
              ? O_ANTIPHONS[dayNum].english
              : 'Speak, Lord, your servant is listening; you have the words of everlasting life.',
        },
      ],
    },
    {
      id: 'gospel',
      title: 'Gospel',
      subtitle: gospelRef,
      blocks: [
        {
          id: 'mass-gospel-intro',
          kind: 'versicle',
          text: `✠ A reading from the holy Gospel according to ${gospelRef.split(' ')[0]}.\n℟. Glory to you, O Lord.`,
        },
        {
          id: 'mass-gospel-body',
          kind: 'reading',
          reference: `${gospelRef} · World English Bible`,
          text:
            gospelText ||
            'My soul magnifies the Lord. My spirit has rejoiced in God my Savior, for he has looked at the humble state of his servant.',
        },
        {
          id: 'mass-gospel-end',
          kind: 'versicle',
          text: 'The Gospel of the Lord.\n℟. Praise to you, Lord Jesus Christ.',
        },
      ],
    },
    {
      id: 'offerings',
      title: 'Prayer over the Offerings & Preface',
      blocks: [
        {
          id: 'mass-offerings',
          kind: 'prayer',
          text: 'Trusting in your compassion, O Lord, we come eagerly with our offerings to your sacred altar, that through the purifying action of your grace we may be cleansed by the very mysteries we serve. Through Christ our Lord. Amen.',
        },
      ],
    },
    {
      id: 'communion',
      title: 'Communion Antiphon & Prayer after Communion',
      blocks: [
        {
          id: 'mass-comm-ant',
          kind: 'antiphon',
          label: 'Communion Antiphon',
          text: 'My soul proclaims the greatness of the Lord, for the Almighty has done great things for me.',
        },
        {
          id: 'mass-post-comm',
          kind: 'prayer',
          label: 'Prayer after Communion',
          text: 'May participation in this divine mystery provide enduring protection for your people, O Lord, so that being subject to your glorious majesty in dedicated service, they may know abundant health in mind and body. Through Christ our Lord. Amen.',
        },
      ],
    },
  ];

  return {
    date,
    liturgicalDayTitle: liturgicalDayTitle || day.title,
    copyrightNote:
      'Running in standalone GitHub Pages mode with public-domain World English Bible passages. Open iBreviary below for the complete official Lectionary readings.',
    sections,
    sources: [
      { url: OFFICIAL_LINKS.iBreviary, title: 'iBreviary Mass Readings' },
      { url: 'https://bible-api.com/', title: 'World English Bible (Public Domain)' },
    ],
    fetchedAt: new Date().toISOString(),
  };
}

async function translateChunkMyMemory(chunk: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|vi`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return chunk;
    const data = (await res.json()) as {
      responseData?: { translatedText?: string };
    };
    return data.responseData?.translatedText || chunk;
  } catch {
    return chunk;
  }
}

async function translateSegmentMyMemory(text: string): Promise<string> {
  const normalized = text.trim();
  for (const [en, vi] of TRADITIONAL_VI) {
    if (en.toLowerCase() === normalized.toLowerCase()) return vi;
  }

  if (normalized.length <= 440) {
    return translateChunkMyMemory(normalized);
  }

  // Group lines into <= 420-char batches and translate in parallel
  const lines = normalized.split('\n');
  const batches: string[] = [];
  let current = '';
  for (const line of lines) {
    if (current && current.length + line.length + 1 > 420) {
      batches.push(current);
      current = line;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  if (current) batches.push(current);

  const translatedBatches = await Promise.all(batches.map((b) => translateChunkMyMemory(b)));
  return translatedBatches.join('\n');
}

export async function fetchStaticVietnameseTranslations(
  blocks: Array<{ id: string; text: string }>
): Promise<TranslationMap> {
  const result: TranslationMap = {};
  const concurrency = 4;
  for (let i = 0; i < blocks.length; i += concurrency) {
    const slice = blocks.slice(i, i + concurrency);
    const translated = await Promise.all(
      slice.map(async (b) => ({ id: b.id, vi: await translateSegmentMyMemory(b.text) }))
    );
    for (const item of translated) {
      result[item.id] = item.vi;
    }
  }
  return result;
}

const wordIpaMemoryCache = new Map<string, [string, string]>();

async function lookupWordIpaPair(cleanWord: string): Promise<[string, string]> {
  const lower = cleanWord.toLowerCase().replace(/^'+|'+$/g, '');
  if (COMMON_IPA[lower]) return COMMON_IPA[lower];
  if (LITURGICAL_GLOSSARY[lower]) {
    const g = LITURGICAL_GLOSSARY[lower];
    return [g.ipaUs.replace(/^\/|\/$/g, ''), g.ipaUk.replace(/^\/|\/$/g, '')];
  }
  if (wordIpaMemoryCache.has(lower)) return wordIpaMemoryCache.get(lower)!;

  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`
    );
    if (res.ok) {
      const entries = (await res.json()) as Array<{
        phonetic?: string;
        phonetics?: Array<{ text?: string; audio?: string }>;
      }>;
      const first = entries[0];
      let us = '';
      let uk = '';
      for (const p of first?.phonetics ?? []) {
        if (!p.text) continue;
        const stripped = p.text.replace(/^\/|\/$/g, '').trim();
        if (p.audio?.includes('-us')) us = stripped;
        else if (p.audio?.includes('-uk')) uk = stripped;
        else if (!us) us = stripped;
      }
      const fallback = (first?.phonetic || us || uk || lower).replace(/^\/|\/$/g, '');
      const pair: [string, string] = [us || fallback, uk || fallback];
      wordIpaMemoryCache.set(lower, pair);
      return pair;
    }
  } catch {
    // ignore network failure
  }

  return [lower, lower];
}

function splitIntoReadableLines(text: string): string[] {
  const rawLines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const result: string[] = [];

  for (const line of rawLines) {
    if (line.length <= 72) {
      result.push(line);
      continue;
    }
    const words = line.split(/\s+/);
    let current = '';
    for (const w of words) {
      if (current && (current.length + w.length + 1 > 64 || /[.!?;:]$/.test(current))) {
        result.push(current);
        current = w;
      } else {
        current = current ? `${current} ${w}` : w;
      }
    }
    if (current) result.push(current);
  }
  return result;
}

export async function fetchStaticIpaTranscriptions(
  blocks: Array<{ id: string; text: string }>,
  dialect: IpaDialect
): Promise<IpaBlockMap> {
  const dialectIdx = dialect === 'uk' ? 1 : 0;

  // Gather unique unknown words across these blocks (capped for speed)
  const uniqueWords = new Set<string>();
  for (const b of blocks) {
    for (const tok of tokenizeText(b.text)) {
      if (tok.type === 'word' && tok.cleanWord) {
        const w = tok.cleanWord.replace(/'s$/, '');
        if (!COMMON_IPA[w] && !LITURGICAL_GLOSSARY[w] && !wordIpaMemoryCache.has(w)) {
          uniqueWords.add(w);
        }
      }
    }
  }

  const toFetch = Array.from(uniqueWords).slice(0, 35);
  await Promise.all(toFetch.map((w) => lookupWordIpaPair(w)));

  const output: IpaBlockMap = {};
  for (const b of blocks) {
    const lines = splitIntoReadableLines(b.text);
    const items: IpaLineItem[] = [];
    for (let i = 0; i < lines.length; i += 1) {
      const en = lines[i];
      const tokens = tokenizeText(en);
      const ipaParts: string[] = [];
      for (const tok of tokens) {
        if (tok.type === 'symbol') continue;
        if (tok.type === 'word' && tok.cleanWord) {
          const base = tok.cleanWord.replace(/'s$/, '');
          const pair =
            COMMON_IPA[tok.cleanWord] ||
            COMMON_IPA[base] ||
            (LITURGICAL_GLOSSARY[base]
              ? [
                  LITURGICAL_GLOSSARY[base].ipaUs.replace(/^\/|\/$/g, ''),
                  LITURGICAL_GLOSSARY[base].ipaUk.replace(/^\/|\/$/g, ''),
                ]
              : wordIpaMemoryCache.get(base)) || [tok.cleanWord, tok.cleanWord];
          ipaParts.push(pair[dialectIdx]);
        } else if (tok.type === 'separator' && /[,.;:!?]/.test(tok.value)) {
          if (ipaParts.length > 0) {
            ipaParts[ipaParts.length - 1] += tok.value.trim().slice(0, 1);
          }
        }
      }
      items.push({
        id: `${b.id}-l${i}`,
        en,
        ipa: `/${ipaParts.join(' ')}/`,
      });
    }
    output[b.id] = items;
  }

  return output;
}

export async function fetchStaticWordLookup(
  word: string,
  context: string
): Promise<WordLookupResult> {
  const clean = word.trim();
  const lower = clean.toLowerCase().replace(/^'+|'+$/g, '');

  if (LITURGICAL_GLOSSARY[lower]) {
    const g = LITURGICAL_GLOSSARY[lower];
    return {
      word: clean,
      ...g,
    };
  }

  let partOfSpeech = 'word';
  let ipaUs = '';
  let ipaUk = '';
  let example = '';
  let englishDef = '';

  try {
    const dictRes = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`
    );
    if (dictRes.ok) {
      const entries = (await dictRes.json()) as Array<{
        phonetic?: string;
        phonetics?: Array<{ text?: string; audio?: string }>;
        meanings?: Array<{
          partOfSpeech?: string;
          definitions?: Array<{ definition?: string; example?: string }>;
        }>;
      }>;
      const first = entries[0];
      for (const p of first?.phonetics ?? []) {
        if (!p.text) continue;
        if (p.audio?.includes('-us')) ipaUs = p.text;
        else if (p.audio?.includes('-uk')) ipaUk = p.text;
        else if (!ipaUs) ipaUs = p.text;
      }
      if (!ipaUs && first?.phonetic) ipaUs = first.phonetic;
      if (!ipaUk) ipaUk = ipaUs;

      const meaning = first?.meanings?.[0];
      if (meaning?.partOfSpeech) partOfSpeech = meaning.partOfSpeech;
      const firstDef = meaning?.definitions?.[0];
      if (firstDef?.definition) englishDef = firstDef.definition;
      if (firstDef?.example) example = firstDef.example;
    }
  } catch {
    // ignore
  }

  const [viWord, viDef] = await Promise.all([
    translateSegmentMyMemory(clean),
    englishDef ? translateSegmentMyMemory(englishDef) : Promise.resolve(''),
  ]);

  return {
    word: clean,
    lemma: lower,
    partOfSpeech,
    ipaUs: ipaUs || `/${lower}/`,
    ipaUk: ipaUk || ipaUs || `/${lower}/`,
    viLiturgical: viWord,
    viEveryday: viDef || viWord,
    example: example || context.slice(0, 140),
    note: englishDef ? `EN: ${englishDef}` : undefined,
  };
}
