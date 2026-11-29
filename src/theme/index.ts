// Palette sampled from the reference recording: true-black screen behind
// #1C1C1E cards, a #1B1B1B top bar, a #242424 bottom bar, and one light-blue
// accent (#6BB6DB) used for every number, link, and primary button.
export const colors = {
  bg: '#000000',
  surface: '#1C1C1E',
  surfaceAlt: '#2C2C2E',
  surfaceHigh: '#3A3A3C',
  topBar: '#1B1B1B',
  navBar: '#242424',
  drawer: '#2A2A2A',
  divider: '#2C2C2E',
  selected: '#42505B',
  scrim: 'rgba(0,0,0,0.55)',

  textPrimary: '#FFFFFF',
  textSecondary: '#D1D1D6',
  textMuted: '#9A9AA0',
  textFaint: '#6C6C70',

  accent: '#6BB6DB',
  accentMuted: '#4E8BA8',
  green: '#3FCF5B',
  greenDark: '#1F7A33',
  red: '#E44251',
  orange: '#F7863A',
  yellow: '#F5C242',
  purple: '#A06CF5',
  pink: '#E8467C',
  teal: '#2ED3A0',

  premiumFrom: '#F86A2C',
  premiumTo: '#F0AC31',

  // macro colors, matching the reference pie charts
  carbs: '#2ED3A0',
  protein: '#A06CF5',
  fat: '#F5C242',

  plateRing: '#2F2A2E',
  plateRim: '#3A3539',

  // legacy aliases still used by older components
  bgElevated: '#1B1B1B',
  card: '#1C1C1E',
  cardAlt: '#2C2C2E',
  border: '#2C2C2E',
  lime: '#6BB6DB',
  limeDark: '#4E8BA8',
  blue: '#6BB6DB',
  water: '#6BB6DB',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const font = {
  size: {
    xxs: 10,
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 26,
    xxl: 34,
  },
} as const;
