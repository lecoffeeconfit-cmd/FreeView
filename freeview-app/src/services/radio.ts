import type { Country, RadioStation } from '../types';
import { WORLD_COUNTRIES } from '../data/worldCatalog';

const SEED_SERVER = 'https://de1.api.radio-browser.info';
let cachedServers: string[] | null = null;

async function getServers(): Promise<string[]> {
  if (cachedServers?.length) return cachedServers;
  try {
    const response = await fetch(`${SEED_SERVER}/json/servers`, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('Radio directory is unavailable');
    const mirrors = (await response.json()) as Array<{ name?: string; ip?: string }>;
    cachedServers = mirrors
      .map((mirror) => mirror.name || mirror.ip)
      .filter((value): value is string => Boolean(value))
      .map((host) => `https://${host}`);
  } catch {
    cachedServers = [SEED_SERVER];
  }
  return cachedServers;
}

async function request<T>(path: string): Promise<T> {
  const servers = await getServers();
  const shuffled = [...servers].sort(() => Math.random() - 0.5);
  let lastError: unknown;
  for (const server of shuffled.slice(0, 4)) {
    try {
      const response = await fetch(`${server}${path}`, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Radio directory returned ${response.status}`);
      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Could not reach the radio directory');
}

export async function popularStations(limit = 24): Promise<RadioStation[]> {
  return request<RadioStation[]>(`/json/stations/topclick/${limit}`);
}

export async function searchStations(options: {
  query?: string;
  tag?: string;
  countryCode?: string;
  limit?: number;
}): Promise<RadioStation[]> {
  const params = new URLSearchParams();
  if (options.query?.trim()) params.set('name', options.query.trim());
  if (options.tag) params.set('tag', options.tag);
  if (options.countryCode) params.set('countrycode', options.countryCode.toUpperCase());
  params.set('hidebroken', 'true');
  params.set('order', 'clickcount');
  params.set('reverse', 'true');
  params.set('limit', String(options.limit ?? 24));
  return request<RadioStation[]>(`/json/stations/search?${params.toString()}`);
}

export async function radioCountries(limit = 250): Promise<Country[]> {
  let directory: Country[] = [];
  try {
    directory = await request<Country[]>(`/json/countries?order=stationcount&reverse=true&limit=${limit}`);
  } catch {
    // Keep the world directory browseable when the live station catalog is unavailable.
  }
  const counts = new Map(directory.map((item) => [item.iso_3166_1.toUpperCase(), item] as const));
  return WORLD_COUNTRIES.map((item) => {
    const live = counts.get(item.code);
    return { name: live?.name || item.name, iso_3166_1: item.code, stationcount: Number(live?.stationcount || 0) };
  }).sort((a, b) => b.stationcount - a.stationcount || a.name.localeCompare(b.name));
}

export async function stationById(uuid: string): Promise<RadioStation | null> {
  const stations = await request<RadioStation[]>(`/json/stations/byuuid/${encodeURIComponent(uuid)}`);
  return stations[0] ?? null;
}

export async function registerStationPlay(station: RadioStation): Promise<string | undefined> {
  try {
    const result = await request<{ url?: string }>(`/json/url/${encodeURIComponent(station.stationuuid)}`);
    return result.url || station.url_resolved || station.url;
  } catch {
    return station.url_resolved || station.url;
  }
}
