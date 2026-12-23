export type AppTab = 'today' | 'hours' | 'mass' | 'vocab';

export type HourId = 'about' | 'invitatory' | 'lauds' | 'daytime' | 'vespers' | 'compline';

export type DisplayMode = 'en' | 'en-vi' | 'en-ipa';

export type BilingualLayout = 'stacked' | 'side-by-side';

export type IpaDialect = 'us' | 'uk';

export type VestmentColor = 'green' | 'purple' | 'white' | 'gold' | 'red' | 'rose';

export interface SourceCitation {
  url: string;
  title?: string;
}

export interface LiturgicalDay {
  date: string; // YYYY-MM-DD
  title: string;
  rank: string; // Solemnity, Feast, Memorial, Optional Memorial, Weekday, Sunday
  season: string; // e.g., Ordinary Time, Advent, Lent, Easter
  weekLabel: string; // e.g., Week IV of Advent
  psalterWeek: string; // e.g., Psalter Week IV
  vestmentColor: VestmentColor;
  saintBrief: string;
  dailyReflection: string;
  availableHours?: HourId[];
  sources: SourceCitation[];
  fetchedAt: string;
}

export type BlockKind =
  | 'rubric'
  | 'versicle'
  | 'antiphon'
  | 'hymn'
  | 'psalm'
  | 'reading'
  | 'responsory'
  | 'canticle'
  | 'intercession'
  | 'prayer'
  | 'acclamation'
  | 'note';

export interface LiturgicalBlock {
  id: string;
  kind: BlockKind;
  label?: string; // e.g., "Ant. 1", "Psalm 63:2-9", "℣.", "℟."
  reference?: string; // e.g., "1 John 2:3-6"
  text: string;
  centered?: boolean;
  preserveLines?: boolean;
}

export interface LiturgicalSection {
  id: string;
  title: string;
  subtitle?: string;
  blocks: LiturgicalBlock[];
}

export interface LiturgicalHourData {
  date: string;
  hour: HourId;
  hourTitle: string;
  latinTitle: string;
  liturgicalDayTitle: string;
  liturgicalHeading?: string;
  ribbonPlacement?: string[];
  audioUrl?: string;
  sourcePageUrl?: string;
  copyrightNote: string;
  sections: LiturgicalSection[];
  sources: SourceCitation[];
  fetchedAt: string;
}

export interface MassData {
  date: string;
  liturgicalDayTitle: string;
  sourcePageUrl?: string;
  copyrightNote: string;
  sections: LiturgicalSection[];
  sources: SourceCitation[];
  fetchedAt: string;
}

export interface TranslationMap {
  [blockId: string]: string;
}

export interface IpaLineItem {
  id: string;
  en: string;
  ipa: string;
}

export interface IpaBlockMap {
  [blockId: string]: IpaLineItem[];
}

export interface WordLookupResult {
  word: string;
  lemma: string;
  partOfSpeech: string;
  ipaUs: string;
  ipaUk: string;
  viLiturgical: string;
  viEveryday: string;
  example: string;
  note?: string;
}

export interface VocabEntry extends WordLookupResult {
  id: string;
  contextSentence: string;
  savedAt: string;
}

export type ThemePresetId = 'paper-ivory' | 'warm-sepia' | 'soft-sage' | 'night-dark' | 'amoled-black';

export interface ReaderSettings {
  themePreset: ThemePresetId | 'custom';
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  secondaryColor: string;
  rubricColor: string;
  isDark: boolean;
  englishFont: string;
  secondaryFont: string;
  englishSize: number; // 14 - 28 px
  secondarySizeRatio: number; // 0.70 - 1.10
  lineHeight: number; // 1.4 - 2.1
  letterSpacing: number; // -0.02 - 0.06 em
  textWeight: 400 | 500;
  textAlign: 'left' | 'justify';
  ipaOpacity: number; // 0.45 - 1.0
  ipaDialect: IpaDialect;
  bilingualLayout: BilingualLayout;
  tapToLookup: boolean;
}

export interface TextToken {
  type: 'word' | 'separator' | 'symbol';
  value: string;
  cleanWord?: string;
}
