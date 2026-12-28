import type {RadioBand,RadioStation} from '../types';
export type BandFilter='all'|RadioBand;
export const BAND_OPTIONS: {id:BandFilter;label:string;icon:string;hint:string}[]=[
  {id:'all',label:'All radio',icon:'◉',hint:'Every available station'},
  {id:'fm',label:'FM',icon:'≋',hint:'Local FM broadcasts'},
  {id:'am',label:'AM',icon:'◌',hint:'AM & medium wave'},
  {id:'internet',label:'Internet only',icon:'◎',hint:'Online-native stations'},
  {id:'satellite',label:'Satellite',icon:'⌁',hint:'Free-to-air listings'},
  {id:'dab',label:'DAB / DAB+',icon:'▥',hint:'Digital broadcasts'},
  {id:'shortwave',label:'Shortwave',icon:'∿',hint:'International radio'},
];
const has=(s:string,rx:RegExp)=>rx.test(s);
export function stationBands(station:RadioStation):RadioBand[]{
  if(station.source==='official'&&station.bands?.length)return station.bands;
  const name=station.name||'',tags=station.tags||'';
  const text=(name+' '+tags).toLowerCase();
  const result:RadioBand[]=[];
  if(has(text,/(?:^|[^a-z])fm(?:$|[^a-z])|\b\d{2,3}\.\d+\s*mhz\b/)||has(text,/\b(?:[6-9]\d|10[0-8])\.\d\b/))result.push('fm');
  if(has(text,/(?:^|[^a-z])am(?:$|[^a-z])|\bmedium[- ]?wave\b|\b(?:[5-9]\d{2}|1[0-6]\d{2}|1700)\s*khz\b/))result.push('am');
  if(has(text,/\bdab(?:\+|\b)|\bdigital audio broadcasting\b/))result.push('dab');
  if(has(text,/\bshort[- ]?wave\b|\bsw radio\b/))result.push('shortwave');
  // Explicitly online-only indicators, not simply the existence of an internet stream.
  if(!result.length&&has(text,/\b(?:internet[- ](?:only|radio)|web[- ]?radio|online[- ]only|online[- ]radio)\b/))result.push('internet');
  // Satellite filters use vetted official destinations rather than user-supplied tags.
  return result;
}
export function stationFrequency(s:RadioStation):string|undefined{
  if(s.frequency)return s.frequency;
  const name=s.name||'';
  const fm=name.match(/\b(?:[6-9]\d|10[0-8])\.\d{1,2}\b/);
  if(fm&&stationBands(s).includes('fm'))return fm[0]+' MHz';
  const am=name.match(/\b(?:[5-9]\d{2}|1[0-6]\d{2}|1700)\b/);
  if(am&&stationBands(s).includes('am'))return am[0]+' kHz';
}
export function bandLabel(band:RadioBand):string{
  return {am:'AM',fm:'FM',internet:'Internet-only',satellite:'Satellite',dab:'DAB',shortwave:'Shortwave'}[band];
}
export function matchesBand(station:RadioStation,band:BandFilter){return band==='all'||stationBands(station).includes(band);}
