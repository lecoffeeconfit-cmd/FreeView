import type { Country, RadioStation } from '../types';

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
  return request<Country[]>(`/json/countries?order=stationcount&reverse=true&limit=${limit}`);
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
