import { HOUR_OPTIONS, OFFICIAL_LINKS } from '../data/defaults';
import { getHourPsalterSelection } from '../data/psalter';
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
import {
  isValidVietnameseTranslation,
  matchTraditionalVi,
  normalizeTranslatedText,
  parseGoogleGtxResponse,
  splitTextForTranslation,
} from './translationHelpers';
const TRADITIONAL_VI: Array<[string, string]> = [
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
    'Sáng danh Đức Chúa Cha, và Đức Chúa Con, và Đức Chúa Thần.\nNhư đã có trước vô cùng, và bây giờ, và hằng có, và đời đời chẳng cùng. Amen.',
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
  if (reference.includes(';')) return null;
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
  const day = computeLiturgicalDay(date);
  const indexMeta = await fetchPrefetchedJson<{ availableHours?: HourId[] }>(
    `liturgy-data/${date}/index.json`
  );
  const availableHours: HourId[] =
    Array.isArray(indexMeta?.availableHours) && indexMeta.availableHours.length > 0
      ? indexMeta.availableHours
      : ['invitatory', 'lauds', 'daytime', 'vespers', 'compline'];
  return { ...day, availableHours };
}

const GLORY_BE_RESPONSE =
  'Glory to the Father, and to the Son, and to the Holy Spirit:\n— as it was in the beginning, is now, and will be for ever. Amen.';

async function fetchPrefetchedJson<T>(relativePath: string): Promise<T | null> {
  try {
    const base =
      typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : '/';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    const res = await fetch(`${normalizedBase}${relativePath}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchStaticLiturgicalHour(
  date: string,
  hour: HourId,
  liturgicalDayTitle?: string
): Promise<LiturgicalHourData> {
  // Prefer pre-fetched authentic DivineOffice.org JSON (synced by GitHub Actions daily)
  const prefetched = await fetchPrefetchedJson<LiturgicalHourData>(
    `liturgy-data/${date}/hour-${hour}.json`
  );
  if (prefetched && Array.isArray(prefetched.sections) && prefetched.sections.length > 0) {
    return prefetched;
  }

  const day = computeLiturgicalDay(date);
  const parsedDate = parseIsoDate(date);
  const month = parsedDate.getMonth() + 1;
  const dayNum = parsedDate.getDate();
  const monthDayLabel = parsedDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
  });
  const meta = HOUR_OPTIONS.find((h) => h.id === hour) ?? HOUR_OPTIONS[1];
  const isLent = day.season === 'Lent';

  const selection = getHourPsalterSelection({
    hour,
    psalterWeekLabel: day.psalterWeek,
    dayOfWeek: parsedDate.getDay(),
    season: day.season,
    month,
    dayOfMonth: dayNum,
  });

  // Fetch public domain World English Bible passages in parallel
  const [psalmTexts, readingText] = await Promise.all([
    Promise.all(selection.psalms.map((p) => fetchPublicDomainBibleText(p.ref))),
    fetchPublicDomainBibleText(selection.readingRef),
  ]);

  const effectiveTitle = liturgicalDayTitle || day.title;
  const hourHeadingName =
    selection.isEveningPrayerI && hour === 'vespers' ? 'Evening Prayer I' : meta.title;
  const liturgicalHeading = `${hourHeadingName} for ${monthDayLabel}, ${effectiveTitle}`;

  const ribbonPlacement: string[] = [
    'Liturgy of the Hours · Ordinary & Proper of Seasons',
    `Proper of Seasons: ${day.weekLabel || day.season}`,
    `Psalter: ${selection.psalterDayLabel}`,
  ];

  const sections: LiturgicalSection[] = [];

  // Special static fallback for About Today
  if (hour === 'about') {
    return {
      date,
      hour,
      hourTitle: 'About',
      latinTitle: meta.latinTitle,
      liturgicalDayTitle: effectiveTitle,
      liturgicalHeading: effectiveTitle,
      copyrightNote: 'Open DivineOffice.org for the full About Today article.',
      sections: [
        {
          id: 'about-summary',
          title: '',
          blocks: [
            {
              id: 'about-1',
              kind: 'reading',
              text: day.saintBrief,
            },
            ...(day.dailyReflection
              ? [
                  {
                    id: 'about-2',
                    kind: 'reading' as const,
                    text: day.dailyReflection,
                  },
                ]
              : []),
          ],
        },
      ],
      sources: [{ url: OFFICIAL_LINKS.divineOffice, title: 'DivineOffice.org' }],
      fetchedAt: new Date().toISOString(),
    };
  }

  // 1. Opening Dialogue (no redundant header, matching Divine Office breviary layout)
  sections.push({
    id: 'opening',
    title: '',
    blocks: [
      {
        id: 'intro-versicle',
        kind: 'versicle',
        text:
          hour === 'invitatory'
            ? 'Lord, open my lips.\n— And my mouth will proclaim your praise.'
            : 'God, come to my assistance.\n— Lord, make haste to help me.',
      },
      {
        id: 'intro-glory',
        kind: 'prayer',
        text: `${GLORY_BE_RESPONSE}${isLent ? '' : ' Alleluia.'}`,
      },
    ],
  });

  // 2. HYMN
  sections.push({
    id: 'hymn',
    title: 'HYMN',
    blocks: [
      {
        id: 'hymn-1',
        kind: 'hymn',
        text: selection.hymn,
      },
    ],
  });

  // 3. PSALMODY (Authentic 4-Week Roman Psalter / 7-day Compline)
  const psalmBlocks: LiturgicalSection['blocks'] = [];
  selection.psalms.forEach((cfg, idx) => {
    const antLabel = selection.psalms.length > 1 ? `Ant. ${idx + 1}` : 'Ant.';
    psalmBlocks.push({
      id: `ant-${idx + 1}`,
      kind: 'antiphon',
      label: antLabel,
      text: cfg.antiphon,
    });
    psalmBlocks.push({
      id: `psalm-${idx + 1}`,
      kind: 'psalm',
      label: cfg.label,
      reference: 'World English Bible',
      text: psalmTexts[idx] || cfg.fallback,
    });
    psalmBlocks.push({
      id: `psalm-glory-${idx + 1}`,
      kind: 'prayer',
      text: GLORY_BE_RESPONSE,
    });
  });
  sections.push({
    id: 'psalmody',
    title: 'PSALMODY',
    subtitle: selection.psalterDayLabel,
    blocks: psalmBlocks,
  });

  // 4. READING
  sections.push({
    id: 'reading',
    title: 'READING',
    subtitle: selection.readingRef,
    blocks: [
      {
        id: 'reading-1',
        kind: 'reading',
        reference: selection.readingRef,
        text: readingText || selection.readingFallback,
      },
    ],
  });

  // 5. RESPONSORY
  sections.push({
    id: 'responsory',
    title: 'RESPONSORY',
    blocks: [
      {
        id: 'resp-1',
        kind: 'responsory',
        text: selection.responsory,
      },
    ],
  });

  // 6. GOSPEL CANTICLE (Lauds, Vespers, Compline)
  if (hour === 'lauds') {
    const benedictusAnt =
      day.season === 'Advent'
        ? 'The Lord will come with mighty power, and he will enlighten the eyes of his servants, alleluia.'
        : 'Through the tender compassion of our God, the dawn from on high shall break upon us.';
    sections.push({
      id: 'canticle',
      title: 'CANTICLE OF ZECHARIAH',
      subtitle: 'Luke 1:68-79',
      blocks: [
        {
          id: 'cant-ant',
          kind: 'antiphon',
          label: 'Ant.',
          text: benedictusAnt,
        },
        {
          id: 'cant-body',
          kind: 'canticle',
          text: '✠ Blessed be the Lord, the God of Israel;\nhe has come to his people and set them free.\nHe has raised up for us a mighty savior,\nborn of the house of his servant David.\nIn the tender compassion of our God\nthe dawn from on high shall break upon us,\nto shine on those who dwell in darkness and the shadow of death,\nand to guide our feet into the way of peace.',
        },
        {
          id: 'cant-glory',
          kind: 'prayer',
          text: GLORY_BE_RESPONSE,
        },
        {
          id: 'cant-ant-end',
          kind: 'antiphon',
          label: 'Ant.',
          text: benedictusAnt,
        },
      ],
    });
  } else if (hour === 'vespers') {
    const oAnt = month === 12 && dayNum >= 17 && dayNum <= 23 ? O_ANTIPHONS[dayNum] : null;
    const magnificatAnt = oAnt
      ? oAnt.english
      : 'My soul proclaims the greatness of the Lord, and my spirit rejoices in God my Savior.';
    sections.push({
      id: 'canticle',
      title: 'CANTICLE OF MARY',
      subtitle: 'Luke 1:46-55',
      blocks: [
        {
          id: 'cant-ant',
          kind: 'antiphon',
          label: oAnt ? `Ant. (${oAnt.latin})` : 'Ant.',
          text: magnificatAnt,
        },
        {
          id: 'cant-body',
          kind: 'canticle',
          text: '✠ My soul proclaims the greatness of the Lord,\nmy spirit rejoices in God my Savior,\nfor he has looked with favor on his lowly servant.\nFrom this day all generations will call me blessed:\nthe Almighty has done great things for me,\nand holy is his Name.\nHe has mercy on those who fear him\nin every generation.\nHe has shown the strength of his arm,\nhe has scattered the proud in their conceit.\nHe has cast down the mighty from their thrones,\nand has lifted up the lowly.\nHe has filled the hungry with good things,\nand the rich he has sent away empty.\nHe has come to the help of his servant Israel\nfor he has remembered his promise of mercy,\nthe promise he made to our fathers,\nto Abraham and his children for ever.',
        },
        {
          id: 'cant-glory',
          kind: 'prayer',
          text: GLORY_BE_RESPONSE,
        },
        {
          id: 'cant-ant-end',
          kind: 'antiphon',
          label: 'Ant.',
          text: magnificatAnt,
        },
      ],
    });
  } else if (hour === 'compline') {
    const nuncAnt =
      'Protect us, Lord, as we stay awake; watch over us as we sleep, that awake we may keep watch with Christ, and asleep, rest in his peace.';
    sections.push({
      id: 'canticle',
      title: 'CANTICLE OF SIMEON',
      subtitle: 'Luke 2:29-32',
      blocks: [
        {
          id: 'cant-ant',
          kind: 'antiphon',
          label: 'Ant.',
          text: nuncAnt,
        },
        {
          id: 'cant-body',
          kind: 'canticle',
          text: '✠ Lord, now you let your servant go in peace;\nyour word has been fulfilled:\nmy own eyes have seen the salvation\nwhich you have prepared in the sight of every people:\na light to reveal you to the nations\nand the glory of your people Israel.',
        },
        {
          id: 'cant-glory',
          kind: 'prayer',
          text: GLORY_BE_RESPONSE,
        },
        {
          id: 'cant-ant-end',
          kind: 'antiphon',
          label: 'Ant.',
          text: nuncAnt,
        },
      ],
    });
  }

  // 7. INTERCESSIONS & OUR FATHER (Lauds / Vespers)
  if (hour === 'lauds' || hour === 'vespers') {
    const intercessionText =
      day.season === 'Advent'
        ? 'Let us pray to Christ our Lord, who came to save us and will come again in glory:\n— Come, Lord Jesus.\nO Lord, you are the King of all nations and the desire of every human heart,\n— guide the Church and all peoples in the path of peace.\nLook with mercy upon the poor, the sick, and all who await your consolation,\n— fill their hearts with hope and strength.\nRemember those who have gone before us marked with the sign of faith,\n— welcome them into the light of your eternal kingdom.'
        : 'Let us pray to Christ our Lord, who lives forever to intercede for us:\n— Lord, hear our prayer.\nStrengthen your Church in faith, hope, and charity,\n— and keep us faithful in your service.\nLook with mercy upon the sick, the lonely, and all who seek your peace today,\n— grant them healing and consolation.';

    sections.push({
      id: 'intercessions',
      title: 'INTERCESSIONS',
      blocks: [
        {
          id: 'inter-1',
          kind: 'intercession',
          text: intercessionText,
        },
      ],
    });
    sections.push({
      id: 'lords-prayer',
      title: 'OUR FATHER',
      blocks: [
        {
          id: 'our-father',
          kind: 'prayer',
          text: 'Our Father, who art in heaven,\nhallowed be thy name;\nthy kingdom come,\nthy will be done\non earth as it is in heaven.\nGive us this day our daily bread,\nand forgive us our trespasses,\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
        },
      ],
    });
  }

  // 8. CONCLUDING PRAYER & DISMISSAL
  sections.push({
    id: 'concluding',
    title: 'CONCLUDING PRAYER',
    blocks: [
      {
        id: 'conc-prayer',
        kind: 'prayer',
        text:
          hour === 'compline'
            ? 'Visit this house, we pray you, Lord: drive far away from it all the snares of the enemy. May your holy angels stay here and guard us in peace, and let your blessing be always upon us. Through Christ our Lord.\n— Amen.'
            : day.season === 'Advent'
              ? 'O God, who seeing the human race fallen into death willed to redeem it by the coming of your Only Begotten Son, grant, we pray, that those who confess his Incarnation with humble fervor may merit his company as their Redeemer. Who lives and reigns with you in the unity of the Holy Spirit, God, for ever and ever.\n— Amen.'
              : `Lord God, graciously hear the prayers of your people on this ${effectiveTitle}. Guide our hearts in your light and bring us to the joy of your eternal Kingdom. Through Christ our Lord.\n— Amen.`,
      },
    ],
  });

  sections.push({
    id: 'dismissal',
    title: 'DISMISSAL',
    blocks: [
      {
        id: 'dismissal-1',
        kind: 'versicle',
        text:
          hour === 'compline'
            ? 'May the all-powerful Lord grant us a restful night and a peaceful death.\n— Amen.'
            : 'May the Lord bless us, protect us from all evil, and bring us to everlasting life.\n— Amen.',
      },
    ],
  });

  return {
    date,
    hour,
    hourTitle: hourHeadingName,
    latinTitle: meta.latinTitle,
    liturgicalDayTitle: effectiveTitle,
    liturgicalHeading,
    ribbonPlacement,
    copyrightNote:
      'Psalter follows the Roman 4-Week Liturgy of the Hours with public-domain World English Bible scripture and traditional Catholic prayers. Open DivineOffice.org for the official ICEL/Grail text and audio.',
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
  // Prefer pre-fetched authentic iBreviary English Mass Readings JSON
  const prefetched = await fetchPrefetchedJson<MassData>(`liturgy-data/${date}/mass.json`);
  if (prefetched && Array.isArray(prefetched.sections) && prefetched.sections.length > 0) {
    return prefetched;
  }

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

async function translateChunkGoogleGtx(chunk: string, signal?: AbortSignal): Promise<string | null> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(chunk)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const payload = (await res.json()) as unknown;
    const translated = parseGoogleGtxResponse(payload);
    if (!translated || !isValidVietnameseTranslation(chunk, translated)) {
      return null;
    }
    return translated;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function translateChunkMyMemory(chunk: string, signal?: AbortSignal): Promise<string | null> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|vi`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number | string;
      quotaFinished?: boolean;
      responseData?: { translatedText?: string };
    };
    if (data.quotaFinished || (data.responseStatus && Number(data.responseStatus) !== 200)) {
      return null;
    }
    const translated = data.responseData?.translatedText || '';
    if (!isValidVietnameseTranslation(chunk, translated)) {
      return null;
    }
    return translated;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function translateSegmentStatic(text: string, signal?: AbortSignal): Promise<string | null> {
  const normalized = text.trim();
  if (!normalized) return null;

  const traditional = matchTraditionalVi(normalized);
  if (traditional) return traditional;

  // Provider 1: Google Translate GTX (handles up to 1,200 chars cleanly & preserves \n)
  const gtxChunks = splitTextForTranslation(normalized, 1100);
  if (gtxChunks.length > 0) {
    const gtxOut: string[] = [];
    let gtxOk = true;
    for (const chunk of gtxChunks) {
      if (signal?.aborted) return null;
      const translated = await translateChunkGoogleGtx(chunk, signal);
      if (!translated) {
        gtxOk = false;
        break;
      }
      gtxOut.push(translated);
    }
    if (gtxOk && gtxOut.length > 0) {
      const joined = normalizeTranslatedText(normalized, gtxOut.join('\n'));
      if (isValidVietnameseTranslation(normalized, joined)) {
        return joined;
      }
    }
  }

  // Provider 2: MyMemory fallback (360-char safe chunks)
  const mmChunks = splitTextForTranslation(normalized, 360);
  if (mmChunks.length === 0) return null;

  const mmOut: string[] = [];
  for (const chunk of mmChunks) {
    if (signal?.aborted) return null;
    const translated = await translateChunkMyMemory(chunk, signal);
    if (!translated) return null;
    mmOut.push(translated);
  }

  const joined = normalizeTranslatedText(normalized, mmOut.join('\n'));
  return isValidVietnameseTranslation(normalized, joined) ? joined : null;
}

const prefetchedViCache = new Map<string, TranslationMap>();

export async function loadPrefetchedViMap(scopeKey?: string): Promise<TranslationMap | null> {
  if (!scopeKey) return null;
  if (prefetchedViCache.has(scopeKey)) return prefetchedViCache.get(scopeKey) ?? null;

  let relativePath: string | null = null;
  const hourMatch = scopeKey.match(/^hour:(\d{4}-\d{2}-\d{2}):([a-z]+)$/);
  const massMatch = scopeKey.match(/^mass:(\d{4}-\d{2}-\d{2})$/);
  if (hourMatch) {
    relativePath = `liturgy-data/${hourMatch[1]}/vi-hour-${hourMatch[2]}.json`;
  } else if (massMatch) {
    relativePath = `liturgy-data/${massMatch[1]}/vi-mass.json`;
  }
  if (!relativePath) return null;

  const data = await fetchPrefetchedJson<TranslationMap>(relativePath);
  if (data && Object.keys(data).length > 0) {
    prefetchedViCache.set(scopeKey, data);
    return data;
  }
  return null;
}

export async function fetchStaticVietnameseTranslations(
  blocks: Array<{ id: string; text: string }>,
  signal?: AbortSignal,
  scopeKey?: string
): Promise<TranslationMap> {
  const result: TranslationMap = {};
  const prefetched = await loadPrefetchedViMap(scopeKey);
  const remaining: Array<{ id: string; text: string }> = [];

  for (const b of blocks) {
    const pre = prefetched?.[b.id];
    if (pre && isValidVietnameseTranslation(b.text, pre)) {
      result[b.id] = pre;
    } else {
      const trad = matchTraditionalVi(b.text);
      if (trad) {
        result[b.id] = trad;
      } else {
        remaining.push(b);
      }
    }
  }

  const concurrency = 2;
  for (let i = 0; i < remaining.length; i += concurrency) {
    if (signal?.aborted) break;
    const slice = remaining.slice(i, i + concurrency);
    const translated = await Promise.all(
      slice.map(async (b) => ({
        id: b.id,
        vi: await translateSegmentStatic(b.text, signal),
      }))
    );
    for (const item of translated) {
      if (item.vi) {
        result[item.id] = item.vi;
      }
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
    translateSegmentStatic(clean),
    englishDef ? translateSegmentStatic(englishDef) : Promise.resolve(null),
  ]);

  return {
    word: clean,
    lemma: lower,
    partOfSpeech,
    ipaUs: ipaUs || `/${lower}/`,
    ipaUk: ipaUk || ipaUs || `/${lower}/`,
    viLiturgical: viWord || clean,
    viEveryday: viDef || viWord || clean,
    example: example || context.slice(0, 140),
    note: englishDef ? `EN: ${englishDef}` : undefined,
  };
}
