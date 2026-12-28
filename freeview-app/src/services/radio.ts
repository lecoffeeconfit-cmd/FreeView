import type { Country, RadioStation } from '../types';
import { OFFICIAL_RADIO } from '../data/officialRadio';
import { matchesBand,type BandFilter } from './radioBands';
import { WORLD_COUNTRIES } from '../data/worldCatalog';

const SEED_SERVER = 'https://de1.api.radio-browser.info';
const FALLBACK_SERVERS=[SEED_SERVER,'https://nl1.api.radio-browser.info','https://all.api.radio-browser.info'];
let cachedServers: string[] | null = null;
let countryCache: { at:number; values:Country[] } | null=null;
async function directoryFetch(url: string) {
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),6500);
  try {return await fetch(url,{headers:{Accept:'application/json'},signal:controller.signal});}
  finally {clearTimeout(timer);}
}

async function getServers(): Promise<string[]> {
  if (cachedServers?.length) return cachedServers;
  try {
    const response = await directoryFetch(`${SEED_SERVER}/json/servers`);
    if (!response.ok) throw new Error('Radio directory is unavailable');
    const mirrors = (await response.json()) as Array<{ name?: string; ip?: string }>;
    cachedServers = mirrors
      .map((mirror) => mirror.name)
      .filter((value): value is string => Boolean(value))
      .filter(host=>/^[a-z0-9.-]+\.api\.radio-browser\.info$/i.test(host))
      .map((host) => `https://${host}`);
    if(!cachedServers.length)cachedServers=FALLBACK_SERVERS;
  } catch {
    cachedServers = FALLBACK_SERVERS;
  }
  cachedServers=[...new Set([...cachedServers,...FALLBACK_SERVERS])];
  return cachedServers;
}

async function request<T>(path: string): Promise<T> {
  const servers = await getServers();
  const shuffled = [...servers].sort(() => Math.random() - 0.5);
  let lastError: unknown;
  for (const server of shuffled.slice(0, 4)) {
    try {
      const response = await directoryFetch(`${server}${path}`);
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

export type StationSearch={
  query?: string;
  tag?: string;
  countryCode?: string;
  limit?: number;
  hideBroken?: boolean;
  state?: string;
  language?: string;
  offset?: number;
  exactTag?: boolean;
};
export async function searchStations(options:StationSearch):Promise<RadioStation[]> {
  const params = new URLSearchParams();
  if (options.query?.trim()) params.set('name', options.query.trim());
  if(options.tag){params.set('tag',options.tag);if(options.exactTag)params.set('tagExact','true');}
  if (options.countryCode) params.set('countrycode', options.countryCode.toUpperCase());
  if(options.state?.trim())params.set('state',options.state.trim());
  if(options.language?.trim())params.set('language',options.language.trim());
  if(options.offset)params.set('offset',String(options.offset));
  params.set('hidebroken', options.hideBroken === false ? 'false' : 'true');
  params.set('order', 'clickcount');
  params.set('reverse', 'true');
  params.set('limit', String(options.limit ?? 24));
  return request<RadioStation[]>(`/json/stations/search?${params.toString()}`);
}

export async function radioCountries(limit = 250): Promise<Country[]> {
  if(countryCache && Date.now()-countryCache.at<300000)return countryCache.values;
  let directory: Country[] = [];
  let available=true;
  try {
    directory = await request<Country[]>(`/json/countries?order=stationcount&reverse=true&limit=${limit}`);
  } catch {
    available=false; // Keep the geographic directory available independently.
  }
  const counts = new Map(directory.filter(item=>typeof item.iso_3166_1==="string").map((item) => [item.iso_3166_1.toUpperCase(), item] as const));
  const result = WORLD_COUNTRIES.map((item) => {
    const live = counts.get(item.code);
    return { name: live?.name || item.name, iso_3166_1: item.code, stationcount: Number(live?.stationcount || 0), directoryAvailable: available };
  }).sort((a, b) => b.stationcount - a.stationcount || a.name.localeCompare(b.name));
  if(available)countryCache={at:Date.now(),values:result};
  return result;
}

export async function stationById(uuid: string): Promise<RadioStation | null> {
  const curated=OFFICIAL_RADIO.find(s=>s.stationuuid===uuid);if(curated)return curated;
  const stations = await request<RadioStation[]>(`/json/stations/byuuid/${encodeURIComponent(uuid)}`);
  return stations[0] ?? null;
}

export async function registerStationPlay(station: RadioStation): Promise<string | undefined> {
  if(station.source==='official')return station.url_resolved||station.url;
  try {
    const result = await request<{ url?: string }>(`/json/url/${encodeURIComponent(station.stationuuid)}`);
    return result.url || station.url_resolved || station.url;
  } catch {
    return station.url_resolved || station.url;
  }
}

/** Official broadcaster links stay available even if the community directory is offline. */
export function officialRadioMatches(options:StationSearch & {band?:BandFilter}):RadioStation[]{
  const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const matches=(hay:string|undefined,needle:string|undefined)=>!needle?.trim()||normalize(hay||'').includes(normalize(needle));
  return OFFICIAL_RADIO.filter(s=>(!options.countryCode||s.countrycode===options.countryCode.toUpperCase())
    &&matches([s.name,s.city,s.state,s.country,s.frequency].filter(Boolean).join(' '),options.query)
    &&matches([s.state,s.city].filter(Boolean).join(' '),options.state)
    &&matches(s.language,options.language)&&matches(s.tags,options.tag)&&matchesBand(s,options.band||'all'));
}

const bandTerms:Record<Exclude<BandFilter,'all'|'satellite'>,string[]>={
  am:['am','medium wave'],fm:['fm'],internet:['internet radio','web radio','online radio'],
  dab:['dab','dab+'],shortwave:['shortwave','short wave'],
};
/** Return one bounded page of results. Band modes check the name and exact tags, not unrelated substrings.
 *  A community tag is a best-effort hint, not a verified frequency allocation.
 */
export async function discoverRadio(options:StationSearch & {band?:BandFilter}):Promise<{stations:RadioStation[];hasMore:boolean;directoryAvailable:boolean}>{
  const band=options.band||'all',limit=options.limit||30;
  if(band==='satellite')return {stations:[],hasMore:false,directoryAvailable:true};
  if(band==='all'){
    try{const stations=await searchStations(options);return {stations,hasMore:stations.length===limit,directoryAvailable:true};}
    catch{return {stations:[],hasMore:false,directoryAvailable:false};}
  }
  // All branches use the same country, region, language, offset and page size.
  const queries:StationSearch[]=[
    ...bandTerms[band].map(tag=>({...options,tag,exactTag:true})),
    {...options,tag:options.tag,query:options.query||bandTerms[band][0]},
  ];
  const settled=await Promise.allSettled(queries.map(query=>searchStations(query)));
  const seen=new Set<string>(),stations:RadioStation[]=[];
  let hasMore=false,directoryAvailable=false;
  for(const branch of settled){
    if(branch.status!=='fulfilled')continue;
    directoryAvailable=true;if(branch.value.length===limit)hasMore=true;
    for(const station of branch.value){
      if(!station.stationuuid||seen.has(station.stationuuid)||!matchesBand(station,band))continue;
      if(options.tag&&!station.tags?.toLowerCase().split(',').some(t=>t.trim()===options.tag!.toLowerCase()))continue;
      seen.add(station.stationuuid);stations.push(station);
    }
  }
  stations.sort((a,b)=>(b.clickcount||0)-(a.clickcount||0));
  return {stations,hasMore,directoryAvailable};
}
