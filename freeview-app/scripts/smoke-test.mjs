import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Load the actual platform-independent TypeScript adapters without installing a test framework.
const modules=new Map();
function load(file){
  const full=path.resolve(file);
  if(modules.has(full))return modules.get(full).exports;
  const module={exports:{}};
  modules.set(full,module);
  const source=fs.readFileSync(full,'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  const requireLocal=specifier=>load(path.resolve(path.dirname(full),specifier+'.ts'));
  new Function('require','module','exports',outputText)(requireLocal,module,module.exports);
  return module.exports;
}
const {WORLD_COUNTRIES,WORLD_TIME_ZONES}=load('src/data/worldCatalog.ts');
assert.equal(WORLD_COUNTRIES.length,249);
assert.equal(new Set(WORLD_COUNTRIES.map(c=>c.code)).size,249);
assert.ok(WORLD_TIME_ZONES.length>=400);
for(const zone of WORLD_TIME_ZONES)assert.doesNotThrow(()=>new Intl.DateTimeFormat('en',{timeZone:zone.timeZone}).format(new Date()));
assert.ok(WORLD_COUNTRIES.some(c=>c.code==='JP'));
assert.ok(WORLD_TIME_ZONES.some(z=>z.countryCodes.includes('US')&&z.timeZone==='America/Los_Angeles'));
const polygons=JSON.parse(fs.readFileSync('src/data/earthPolygons.json','utf8'));
assert.ok(polygons.length>200);
for(const poly of polygons)for(const ring of poly)for(const [lon,lat] of ring)assert.ok(Number.isFinite(lon)&&Math.abs(lon)<=180&&Number.isFinite(lat)&&Math.abs(lat)<=90);
const {tvProviders}=load('src/services/providers.ts');
assert.equal(tvProviders.length,16);
for(const provider of tvProviders){
  assert.equal(new URL(provider.href).protocol,'https:');
  assert.ok(provider.countryCodes.every(code=>WORLD_COUNTRIES.some(c=>c.code===code)));
}
let calls=[];
const previousFetch=globalThis.fetch;
try{
  globalThis.fetch=async url=>{
    const u=new URL(url);calls.push(u);
    let result;
    if(u.pathname.endsWith('/servers'))result=[{name:'de1.api.radio-browser.info'},{name:'evil.invalid'}];
    else if(u.pathname.endsWith('/countries'))result=[{name:'Japan',iso_3166_1:'JP',stationcount:10},{name:'Invalid'}];
    else if(u.pathname.endsWith('/search'))result=u.searchParams.get('tagExact')==='true'||u.searchParams.get('name')==='fm'?[{stationuuid:'fm-fixture',name:'Example 98.5 FM',tags:'fm,news',url:'https://example.invalid/fm',countrycode:'US'},{stationuuid:'am-fixture',name:'Example 820 AM',tags:'am,news',url:'https://example.invalid/am',countrycode:'US'}]:[{stationuuid:'fixture',name:'Fixture station',url:'https://example.invalid/radio'}];
    else if(u.hostname==='archive.org')result={response:{docs:[{identifier:'fixture',title:'Fixture public domain',licenseurl:'https://creativecommons.org/publicdomain/mark/1.0/'},{identifier:'not-pd',title:'Other title',licenseurl:'https://example.invalid/license'}]}};
    else throw new Error('Unexpected fixture request: '+u.pathname);
    return {ok:true,json:async()=>result};
  };
  const radio=load('src/services/radio.ts');
  const countries=await radio.radioCountries();
  assert.equal(countries.length,249);
  assert.equal(countries.find(c=>c.iso_3166_1==='JP').stationcount,10);
  assert.equal(countries.find(c=>c.iso_3166_1==='BR').stationcount,0);
  const result=await radio.searchStations({query:'test',countryCode:'US',state:'California',language:'English',tag:'news',offset:30,limit:30});
  assert.equal(result.length,1);
  const params=calls.find(u=>u.pathname.endsWith('/search')).searchParams;
  for(const [key,value] of Object.entries({name:'test',countrycode:'US',state:'California',language:'English',tag:'news',offset:'30',limit:'30',hidebroken:'true'}))assert.equal(params.get(key),value);
  assert.ok(!calls.some(u=>u.hostname==='evil.invalid'));
  const {stationBands,stationFrequency}=load('src/services/radioBands.ts');
  assert.deepEqual(stationBands({name:'Example 820 AM',tags:'news'}),['am']);
  assert.deepEqual(stationBands({name:'Example 98.5 FM',tags:'rock'}),['fm']);
  assert.deepEqual(stationBands({name:'Example Radio',tags:'satellite,rock'}),[]);
  assert.equal(stationFrequency({name:'Example 820 AM'}),'820 kHz');
  const results=await radio.discoverRadio({band:'fm',countryCode:'US',state:'California',language:'English',tag:'news',limit:30});
  assert.equal(results.stations.length,1);assert.equal(results.stations[0].stationuuid,'fm-fixture');
  assert.equal(radio.officialRadioMatches({band:'am',countryCode:'US',state:'New York'}).length,1);
  assert.ok(radio.officialRadioMatches({band:'satellite',countryCode:'GB'}).length>=2);
  assert.equal(radio.officialRadioMatches({band:'satellite',countryCode:'US'}).length,0);
  const direct=await radio.stationById('official-wnyc-am');
  assert.equal(direct.source,'official');assert.equal(direct.externalOnly,false);
  const sat=await radio.stationById('official-bbc-world-service');
  assert.equal(sat.externalOnly,true);
  const all=load('src/data/officialRadio.ts').OFFICIAL_RADIO;
  assert.equal(new Set(all.map(s=>s.stationuuid)).size,all.length);
  assert.ok(all.every(s=>s.sourceUrl.startsWith('https://')&&s.homepage.startsWith('https://')&&(s.externalOnly||s.url.startsWith('https://'))));
  assert.ok(calls.some(u=>u.searchParams.get('tagExact')==='true'&&u.searchParams.get('countrycode')==='US'&&u.searchParams.get('state')==='California'));
  const movies=load('src/services/movies.ts');
  assert.equal((await movies.searchPublicDomainMovies('test')).length,1);
}finally{globalThis.fetch=previousFetch;}
const html=fs.readFileSync('dist/index.html','utf8');
for(const [,file] of html.matchAll(/(?:src|href)="(\/[^"]+)"/g))assert.ok(fs.existsSync('dist'+file),'Missing export asset: '+file);
assert.ok(html.includes('rel="manifest"')&&html.includes('rel="icon"'));
const chunks=fs.readdirSync('dist/_expo/static/js/web');
for(const route of ['index','radio','live-tv','movies','explore','library','settings','captions','search','admin','support','privacy','terms','callback','[code]','[uuid]','movie'])assert.ok(chunks.some(f=>f.startsWith(route+'-')),'Missing route export: '+route);
assert.ok(fs.existsSync('dist/_headers'));
const wrangler=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
assert.equal(wrangler.assets.directory,'./dist');
assert.equal(wrangler.assets.not_found_handling,'single-page-application');
console.log('Passed: geographic data, 16 official destinations, mocked radio filters, AM/FM classification, curated satellite and official endpoints, public-domain metadata filter, 17 route bundles, web manifest and Cloudflare SPA config.');
console.log('No live stream or remote account was accessed during this test.');
