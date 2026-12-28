export type RadioBand = 'am' | 'fm' | 'internet' | 'satellite' | 'dab' | 'shortwave';

export type RadioStation = {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved?: string;
  homepage?: string;
  favicon?: string;
  country?: string;
  countrycode?: string;
  state?: string;
  language?: string;
  tags?: string;
  codec?: string;
  bitrate?: number;
  lastcheckok?: number;
  clickcount?: number;
  geo_lat?: number | null;
  geo_long?: number | null;
  lastchecktime?: string;
  city?: string;
  bands?: RadioBand[];
  frequency?: string;
  source?: 'official';
  sourceUrl?: string;
  satelliteSourceUrl?: string;
  externalOnly?: boolean;
  alternativeUrls?: string[];
};

export type FreeMovie = {
  identifier: string;
  title: string;
  year?: string;
  description?: string;
  language?: string;
  subject?: string | string[];
  licenseurl?: string;
};

export type Country = { name: string; iso_3166_1: string; stationcount: number; directoryAvailable?: boolean };

export type LibraryState = {
  stations: RadioStation[];
  movies: FreeMovie[];
  countries: string[];
  recentlyPlayed: RadioStation[];
  tv: string[];
};
