// FreeView's cinema-inspired palette, shared by the browser and native screens.
export const colors = {
  ink: '#101214',
  inkSoft: '#151719',
  panel: '#1C1F22',
  panelRaised: '#25292C',
  line: '#363C3F',
  paper: '#F8FAF9',
  muted: '#A9B3B6',
  mutedDark: '#697579',
  blue: '#79CFE6',
  blueDeep: '#368BA4',
  accent: '#A6EDC6',
  accentDark: '#254C3E',
  // Preserve the original semantic token across existing actions.
  yellow: '#A6EDC6',
  yellowSoft: '#D8F6E6',
  favorite: '#FFD18C',
  green: '#A6EDC6',
  coral: '#FF8C8E',
  violet: '#C9B4F4',
  white: '#F5F7F6',
  field: '#15181A',
  tint: '#213B35',
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 32, xxl: 46 };

export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.14,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;
