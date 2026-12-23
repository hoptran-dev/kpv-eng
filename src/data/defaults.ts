import type {
  HourId,
  ReaderSettings,
  ThemePresetId,
} from '../types/liturgy';

export const OFFICIAL_LINKS = {
  divineOffice: 'https://divineoffice.org/',
  iBreviary: 'https://www.ibreviary.com/m/letture.php?s=letture',
};

export const HOUR_OPTIONS: Array<{
  id: HourId;
  shortLabel: string;
  title: string;
  latinTitle: string;
  timeRange: string;
  description: string;
  optional?: boolean;
}> = [
  {
    id: 'about',
    shortLabel: 'About',
    title: 'About',
    latinTitle: 'De Die',
    timeRange: 'Feast & Solemnity',
    description: 'Background and reflection on today’s celebration.',
    optional: true,
  },
  {
    id: 'invitatory',
    shortLabel: 'Invitatory',
    title: 'Invitatory',
    latinTitle: 'Invitatorium',
    timeRange: 'Opening of the Day',
    description: 'Psalm 95 calling the heart to worship.',
  },
  {
    id: 'lauds',
    shortLabel: 'Morning',
    title: 'Morning Prayer',
    latinTitle: 'Laudes Matutinae',
    timeRange: '5:00 AM – 10:00 AM',
    description: 'Consecrate the dawn with psalms and Benedictus.',
  },
  {
    id: 'daytime',
    shortLabel: 'Midday',
    title: 'Midday Prayer',
    latinTitle: 'Hora Media',
    timeRange: '10:00 AM – 4:00 PM',
    description: 'Brief midday pause in God’s presence.',
  },
  {
    id: 'vespers',
    shortLabel: 'Evening',
    title: 'Evening Prayer',
    latinTitle: 'Vesperae',
    timeRange: '4:00 PM – 8:00 PM',
    description: 'Thanksgiving at dusk with the Magnificat.',
  },
  {
    id: 'compline',
    shortLabel: 'Night',
    title: 'Night Prayer',
    latinTitle: 'Completorium',
    timeRange: '8:00 PM – Midnight',
    description: 'Examination of conscience and Nunc Dimittis.',
  },
];

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  isDark: boolean;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  secondaryColor: string;
  rubricColor: string;
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'paper-ivory',
    name: 'Paper Ivory',
    isDark: false,
    bgColor: '#FAF7F2',
    surfaceColor: '#F2ECE2',
    textColor: '#221F1D',
    secondaryColor: '#615A52',
    rubricColor: '#8B1E24',
  },
  {
    id: 'warm-sepia',
    name: 'Warm Sepia',
    isDark: false,
    bgColor: '#F4ECD8',
    surfaceColor: '#EAE0C6',
    textColor: '#2C2218',
    secondaryColor: '#6B5B47',
    rubricColor: '#8E291F',
  },
  {
    id: 'soft-sage',
    name: 'Soft Sage',
    isDark: false,
    bgColor: '#F1F5F2',
    surfaceColor: '#E5ECE7',
    textColor: '#1E2822',
    secondaryColor: '#526358',
    rubricColor: '#2B5B42',
  },
  {
    id: 'night-dark',
    name: 'Night Dark',
    isDark: true,
    bgColor: '#161618',
    surfaceColor: '#202024',
    textColor: '#EAE6DF',
    secondaryColor: '#A7A096',
    rubricColor: '#B83B44',
  },
  {
    id: 'amoled-black',
    name: 'AMOLED Black',
    isDark: true,
    bgColor: '#000000',
    surfaceColor: '#121214',
    textColor: '#E5E1D9',
    secondaryColor: '#9E978D',
    rubricColor: '#BA4048',
  },
];

export const DEFAULT_SETTINGS: ReaderSettings = {
  themePreset: 'paper-ivory',
  bgColor: '#FAF7F2',
  surfaceColor: '#F2ECE2',
  textColor: '#221F1D',
  secondaryColor: '#615A52',
  rubricColor: '#8B1E24',
  isDark: false,
  englishFont: 'Crimson Pro',
  secondaryFont: 'Be Vietnam Pro',
  englishSize: 17,
  secondarySizeRatio: 0.88,
  lineHeight: 1.48,
  letterSpacing: 0,
  textWeight: 400,
  textAlign: 'left',
  ipaOpacity: 0.8,
  ipaDialect: 'us',
  bilingualLayout: 'stacked',
  tapToLookup: true,
};

export const FONT_OPTIONS: Array<{
  family: string;
  label: string;
  category: 'Serif' | 'Sans';
  cssStack: string;
}> = [
  { family: 'Crimson Pro', label: 'Crimson Pro', category: 'Serif', cssStack: '"Crimson Pro", Georgia, serif' },
  { family: 'Lora', label: 'Lora', category: 'Serif', cssStack: '"Lora", Georgia, serif' },
  { family: 'EB Garamond', label: 'EB Garamond', category: 'Serif', cssStack: '"EB Garamond", Georgia, serif' },
  { family: 'Merriweather', label: 'Merriweather', category: 'Serif', cssStack: '"Merriweather", Georgia, serif' },
  { family: 'Be Vietnam Pro', label: 'Be Vietnam Pro', category: 'Sans', cssStack: '"Be Vietnam Pro", system-ui, sans-serif' },
  { family: 'Source Sans 3', label: 'Source Sans 3', category: 'Sans', cssStack: '"Source Sans 3", system-ui, sans-serif' },
  { family: 'Open Sans', label: 'Open Sans', category: 'Sans', cssStack: '"Open Sans", system-ui, sans-serif' },
  { family: 'Inter', label: 'Inter', category: 'Sans', cssStack: '"Inter", system-ui, sans-serif' },
];

export const LITURGICAL_RUBRIC_SWATCHES = [
  { label: 'Liturgical Crimson', hex: '#8B1E24' },
  { label: 'Deep Burgundy', hex: '#6E1E32' },
  { label: 'Forest Green', hex: '#2B5B42' },
  { label: 'Royal Gold', hex: '#9A6F1B' },
  { label: 'Deep Navy', hex: '#1F3A68' },
  { label: 'Lenten Violet', hex: '#5E387E' },
  { label: 'Soft Rose', hex: '#D46A6A' },
];

export const BG_SWATCHES = [
  { label: 'Paper Ivory', hex: '#FAF7F2' },
  { label: 'Warm Sepia', hex: '#F4ECD8' },
  { label: 'Soft Sage', hex: '#F1F5F2' },
  { label: 'Crisp Parchment', hex: '#FFFFFF' },
  { label: 'Night Dark', hex: '#161618' },
  { label: 'AMOLED Black', hex: '#000000' },
];

export const TEXT_SWATCHES = [
  { label: 'Charcoal Ink', hex: '#221F1D' },
  { label: 'Espresso', hex: '#2C2218' },
  { label: 'Pine Ink', hex: '#1E2822' },
  { label: 'Pure Black', hex: '#111111' },
  { label: 'Soft Cream', hex: '#EAE6DF' },
  { label: 'Warm Gray', hex: '#D6D1C8' },
];

export const SECONDARY_SWATCHES = [
  { label: 'Muted Stone', hex: '#615A52' },
  { label: 'Sepia Mute', hex: '#6B5B47' },
  { label: 'Sage Slate', hex: '#526358' },
  { label: 'Pewter', hex: '#6E6B68' },
  { label: 'Night Silver', hex: '#A7A096' },
  { label: 'Soft Slate', hex: '#9EA5AD' },
];

export function getFontCssStack(family: string): string {
  const found = FONT_OPTIONS.find((f) => f.family === family);
  return found ? found.cssStack : `"${family}", system-ui, sans-serif`;
}
