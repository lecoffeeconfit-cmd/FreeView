// FreeView's charcoal, sapphire and cyan palette, shared by browser and native screens.
export const colors = {
  ink: '#101214',
  inkSoft: '#15181B',
  panel: '#1C1F22',
  panelRaised: '#25292C',
  line: '#363C3F',
  paper: '#F8FAFC',
  muted: '#A9B3B6',
  mutedDark: '#697579',
  blue: '#79CFE6',
  blueDeep: '#368BA4',
  accent: '#83E4ED',
  accentDark: '#59CADB',
  // Legacy action tokens retain their role; use favorite for true gold accents.
  yellow: '#83E4ED',
  yellowSoft: '#D8F7FA',
  favorite: '#FFD18C',
  green: '#8CD6A8',
  coral: '#FF8C8E',
  violet: '#C9B4F4',
  white: '#F5F7FA',
  field: '#15181A',
  tint: '#20333A',
  tintLine: '#37525A',
  sapphirePanel: '#152034',
  sapphireLine: '#2D405B',
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 32, xxl: 46 };

export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.14,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;
