import type { FreeMovie } from '../types';

const SEARCH_URL = 'https://archive.org/advancedsearch.php';

function cleanLuceneTerm(value: string) {
  return value.replace(/[+\-&|!(){}\[\]^"~*?:\\/]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export async function searchPublicDomainMovies(term = ''): Promise<FreeMovie[]> {
  const cleanTerm = cleanLuceneTerm(term);
  const q = ['mediatype:movies', 'licenseurl:http*publicdomain*'];
  if (cleanTerm) q.push(`title:"${cleanTerm}"`);
  const params = new URLSearchParams({
    q: q.join(' AND '),
    output: 'json',
    rows: '30',
    page: '1',
    fl: 'identifier,title,year,description,language,subject,licenseurl',
    sort: 'downloads desc',
  });
  const response = await fetch(`${SEARCH_URL}?${params.toString()}`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('The Internet Archive movie catalog is unavailable');
  const body = (await response.json()) as { response?: { docs?: FreeMovie[] } };
  return (body.response?.docs ?? []).filter((item) =>
    Boolean(item.identifier && item.title && item.licenseurl?.toLowerCase().includes('publicdomain')),
  ).map((item) => ({ ...item, description: Array.isArray(item.description) ? item.description[0] : item.description }));
}

export function moviePageUrl(movie: FreeMovie) {
  return `https://archive.org/details/${encodeURIComponent(movie.identifier)}`;
}

export function movieArtworkUrl(movie: FreeMovie) {
  return `https://archive.org/services/img/${encodeURIComponent(movie.identifier)}`;
}
