import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Country, FreeMovie, LibraryState, RadioStation } from '../types';

const STORAGE_KEY = 'freeview.library.v1';
const emptyLibrary: LibraryState = { stations: [], movies: [], countries: [], recentlyPlayed: [], tv: [] };

type PreferencesValue = LibraryState & {
  ready: boolean;
  toggleTv: (href:string)=>void;
  clearHistory: ()=>void;
  mergeFavorites: (saved:Pick<LibraryState,"stations"|"movies"|"countries"|"tv">)=>void;
  toggleStation: (station: RadioStation) => void;
  toggleMovie: (movie: FreeMovie) => void;
  toggleCountry: (country: Country) => void;
  recordStationPlay: (station: RadioStation) => void;
  isStationSaved: (uuid: string) => boolean;
  isMovieSaved: (identifier: string) => boolean;
  isCountrySaved: (code: string) => boolean;
};

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function PreferencesProvider({ children }: React.PropsWithChildren) {
  const [library, setLibrary] = useState<LibraryState>(emptyLibrary);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => saved && setLibrary({ ...emptyLibrary, ...JSON.parse(saved) }))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(library)).catch(() => undefined);
  }, [library, ready]);

  const value = useMemo<PreferencesValue>(() => ({
    ...library,
    ready,
    toggleTv: (href)=>setLibrary(current=>({...current,tv:current.tv.includes(href)?current.tv.filter(h=>h!==href):[href,...current.tv]})),
    clearHistory: ()=>setLibrary(current=>({...current,recentlyPlayed:[]})),
    mergeFavorites: saved=>setLibrary(current=>({...current,
      stations:[...current.stations,...saved.stations.filter(v=>!current.stations.some(c=>c.stationuuid===v.stationuuid))],
      movies:[...current.movies,...saved.movies.filter(v=>!current.movies.some(c=>c.identifier===v.identifier))],
      countries:[...new Set([...current.countries,...saved.countries])],
      tv:[...new Set([...current.tv,...saved.tv])]
    })),
    toggleStation: (station) => setLibrary((current) => ({
      ...current,
      stations: current.stations.some((item) => item.stationuuid === station.stationuuid)
        ? current.stations.filter((item) => item.stationuuid !== station.stationuuid)
        : [station, ...current.stations],
    })),
    toggleMovie: (movie) => setLibrary((current) => ({
      ...current,
      movies: current.movies.some((item) => item.identifier === movie.identifier)
        ? current.movies.filter((item) => item.identifier !== movie.identifier)
        : [movie, ...current.movies],
    })),
    toggleCountry: (country) => setLibrary((current) => ({
      ...current,
      countries: current.countries.includes(country.iso_3166_1)
        ? current.countries.filter((code) => code !== country.iso_3166_1)
        : [country.iso_3166_1, ...current.countries],
    })),
    recordStationPlay: (station) => setLibrary((current) => ({
      ...current,
      recentlyPlayed: [station, ...current.recentlyPlayed.filter((item) => item.stationuuid !== station.stationuuid)].slice(0, 12),
    })),
    isStationSaved: (uuid) => library.stations.some((item) => item.stationuuid === uuid),
    isMovieSaved: (identifier) => library.movies.some((item) => item.identifier === identifier),
    isCountrySaved: (code) => library.countries.includes(code),
  }), [library, ready]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used within PreferencesProvider');
  return value;
}
