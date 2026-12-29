export type TvProvider = {
  name: string;
  region: string;
  countryCodes: string[];
  global?: boolean;
  description: string;
  href: string;
  // Only set when the broadcaster's own publicly available player can be embedded.
  embedUrl?: string;
  // Preserve favorite links saved by earlier versions of the catalog.
  legacyHrefs?: string[];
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
    embedUrl: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCNye-wNBqNL5ZzHSJj3l8Bg',
    badge: 'NEWS · OFFICIAL',
    accent: '#69D2E7',
  },
  {
    name: 'FRANCE 24 English Live',
    region: 'France · international news service',
    countryCodes: ['FR'],
    global: true,
    description: 'Official international news coverage from France 24. Player availability can vary by location.',
    href: 'https://www.france24.com/en/live',
    embedUrl: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCQfwfsi5VrQ8yKZ-UWmAEFg',
    badge: 'NEWS · OFFICIAL',
    accent: '#65A7FF',
  },
  {
    name: 'DW English Live',
    region: 'Germany · international news service',
    countryCodes: ['DE'],
    global: true,
    description: 'Official Deutsche Welle English live television and news coverage. Player availability can vary by location.',
    href: 'https://www.dw.com/en/live-tv/channel-english',
    embedUrl: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCknLrEdhRCp1aegoMqRaCZg',
    badge: 'NEWS · OFFICIAL',
    accent: '#FF8A73',
  },
  {
    name: 'NHK WORLD-JAPAN Live',
    region: 'Japan · international news and culture',
    countryCodes: ['JP'],
    global: true,
    description: 'Official NHK international TV service with news and programs about Japan and Asia.',
    href: 'https://www3.nhk.or.jp/nhkworld/en/live/',
    embedUrl: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCSPEjw8F2nQDtmUKPFNF7_A',
    badge: 'NEWS · OFFICIAL',
    accent: '#D6A7FF',
  },
  {
    name: 'NASA+',
    region: 'United States · international web access varies',
    countryCodes: ['US'],
    global: true,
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


// Official source websites; access conditions and schedules remain controlled by each broadcaster.
tvProviders.push(
  {name:'ABC News Australia',region:'Australia · news',countryCodes:['AU'],global:true,description:'Live Australian news from ABC iview. Other ABC channels may be limited to Australia.',href:'https://iview.abc.net.au/show/abc-news-24',embedUrl:'https://www.youtube-nocookie.com/embed/live_stream?channel=UCVgO39Bk5sMo66-6o6Spn6Q',badge:'NEWS · OFFICIAL',accent:'#65C9F2'},
  {name:'TV Brasil',region:'Brazil · Portuguese public television',countryCodes:['BR'],description:'Public broadcasting and news; only rights-cleared programming is available on the web feed.',href:'https://tvbrasil.ebc.com.br/webtv/',badge:'PUBLIC TV · OFFICIAL',accent:'#62D8A6'},
  {name:'Arirang TV',region:'South Korea · English and Korean culture',countryCodes:['KR'],global:true,description:'Korean culture, news and international programming. The broadcaster also publishes a live schedule.',href:'https://www.arirang.com/live',badge:'NEWS · CULTURE',accent:'#D6A7FF'},
  {name:'RTVE Play',region:'Spain · Spanish television',countryCodes:['ES'],description:'Public television, news, entertainment and live channel listings. Geographic and account restrictions may apply.',href:'https://www.rtve.es/play/videos/directo/canales-lineales/',badge:'PUBLIC TV · NEWS',accent:'#FFA86C'},
  {name:'CNA',region:'Singapore · English news',countryCodes:['SG'],global:true,description:'Live news, current affairs and documentaries from Asia, with an official programme schedule.',href:'https://www.channelnewsasia.com/watch',embedUrl:'https://www.channelnewsasia.com/watch/cna-livestream-1590771?view=embed',badge:'NEWS · OFFICIAL',accent:'#FF8C82'},
  {name:'Canal Once',region:'Mexico · Spanish public television',countryCodes:['MX'],description:'Public educational and cultural programming; see the broadcaster for schedules and availability.',href:'https://www.canalonce.mx/en-vivo',badge:'PUBLIC TV · CULTURE',accent:'#FFD65A'},
  {name:'eNCA',region:'South Africa · English news',countryCodes:['ZA'],description:'Official South African news service. Online stream access may vary by location.',href:'https://www.youtube.com/@encanews/live',legacyHrefs:['https://www.enca.com/about-enca'],embedUrl:'https://www.youtube-nocookie.com/embed/live_stream?channel=UCI3RT5PGmdi1KVp9FG_CneA',badge:'NEWS · OFFICIAL',accent:'#65A7FF'},
  {name:'TRT World',region:'Türkiye · English international news',countryCodes:['TR'],global:true,description:'International news, documentaries and the broadcaster’s TV schedule.',href:'https://www.trtworld.com/video/tv',embedUrl:'https://www.youtube-nocookie.com/embed/live_stream?channel=UC7fWeaHhqgM4Ry-RMpM2YYw',badge:'NEWS · OFFICIAL',accent:'#69D2E7'},
  {name:'Pluto TV',region:'United States · regional services vary',countryCodes:['US'],description:'Free ad-supported live television, movie channels and entertainment. Catalog and availability vary by location.',href:'https://pluto.tv/us/watch/live-tv/',badge:'FREE WITH ADS · MOVIES',accent:'#FFD65A'},
  {name:'Tubi',region:'United States · regional services vary',countryCodes:['US'],description:'Ad-supported movies, shows and TV on its official service. Catalog and location restrictions apply.',href:'https://tubitv.com/welcome',badge:'FREE WITH ADS · MOVIES',accent:'#FFAA68'},
);
