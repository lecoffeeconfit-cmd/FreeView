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

export type Country = { name: string; iso_3166_1: string; stationcount: number };

export type LibraryState = {
  stations: RadioStation[];
  movies: FreeMovie[];
  countries: string[];
  recentlyPlayed: RadioStation[];
};
