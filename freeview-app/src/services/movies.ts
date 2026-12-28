import type { FreeMovie } from '../types';

const SEARCH_URL = 'https://archive.org/advancedsearch.php';

function cleanLuceneTerm(value: string) {
  return value.replace(/[+\-&|!(){}\[\]^"~*?:\\/]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export async function searchPublicDomainMovies(term = '', filters:{genre?:string;language?:string;year?:string;page?:number}={}): Promise<FreeMovie[]> {
  const cleanTerm = cleanLuceneTerm(term);
  const q = ['mediatype:movies', 'licenseurl:http*publicdomain*'];
  if (cleanTerm) q.push(`title:"${cleanTerm}"`);
  const genre=cleanLuceneTerm(filters.genre||''),language=cleanLuceneTerm(filters.language||'');
  if(genre)q.push(`subject:"${genre}"`);
  if(language)q.push(`language:"${language}"`);
  if(filters.year&&/^\d{4}$/.test(filters.year))q.push(`year:${filters.year}`);
  const params = new URLSearchParams({
    q: q.join(' AND '),
    output: 'json',
    rows: '30',
    page: String(Math.max(1,filters.page||1)),
    fl: 'identifier,title,year,description,language,subject,licenseurl',
    sort: 'downloads desc',
  });
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
  try {
  const response = await fetch(`${SEARCH_URL}?${params.toString()}`, { headers: { Accept: 'application/json' }, signal:controller.signal });
  if (!response.ok) throw new Error('The Internet Archive movie catalog is unavailable');
  const body = (await response.json()) as { response?: { docs?: FreeMovie[] } };
  return (body.response?.docs ?? []).filter((item) =>
    Boolean(typeof item.identifier==='string' && typeof item.title==='string' && typeof item.licenseurl==='string' && item.licenseurl.toLowerCase().includes('publicdomain')),
  ).map((item) => ({ ...item, description: Array.isArray(item.description) ? item.description[0] : item.description }));
  } finally {clearTimeout(timeout);}
}

export function moviePageUrl(movie: FreeMovie) {
  return `https://archive.org/details/${encodeURIComponent(movie.identifier)}`;
}

export function movieArtworkUrl(movie: FreeMovie) {
  return `https://archive.org/services/img/${encodeURIComponent(movie.identifier)}`;
}
