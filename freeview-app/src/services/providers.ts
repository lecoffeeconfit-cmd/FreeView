export type TvProvider = {
  name: string;
  region: string;
  countryCodes: string[];
  global?: boolean;
  description: string;
  href: string;
  badge: string;
  accent: string;
};

// These are official viewing destinations. FreeView links out instead of mirroring or rebroadcasting their streams.
export const tvProviders: TvProvider[] = [
  {
    name: 'Al Jazeera English Live',
    region: 'Qatar · international news service',
    countryCodes: ['QA'],
    global: true,
    description: 'Official live video and audio coverage from Al Jazeera English. Access and player features can vary by location.',
    href: 'https://www.aljazeera.com/video/live',
    badge: 'NEWS · OFFICIAL',
    accent: '#69D2E7',
  },
  {
    name: 'NASA+',
    region: 'United States · international web access varies',
    countryCodes: ['US'],
    description: 'NASA’s free, ad-free service for live mission coverage and space programming.',
    href: 'https://plus.nasa.gov/',
    badge: 'FREE · OFFICIAL',
    accent: '#55C8F3',
  },
  {
    name: 'PBS SoCal',
    region: 'Southern California',
    countryCodes: ['US'],
    description: 'Official local PBS live stream. Availability depends on your broadcast area.',
    href: 'https://www.pbssocal.org/live',
    badge: 'LOCAL · OFFICIAL',
    accent: '#FFD45B',
  },
];

