import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { WorldClockPanel } from '../src/components/WorldClockPanel';
import { colors } from '../src/theme';
import type { Country, RadioStation } from '../src/types';
import { WORLD_COUNTRIES } from '../src/data/worldCatalog';
import {RadioBandPicker} from '../src/components/RadioBandPicker';
import { radioCountries, searchStations, officialRadioMatches } from '../src/services/radio';
import { usePreferences } from '../src/state/PreferencesContext';
import { useRadioPlayer } from '../src/state/RadioPlayerContext';
import { SignalGlobe } from '../src/components/SignalGlobe';
import { StationCard } from '../src/components/StationCard';
import { tvProviders } from '../src/services/providers';

const worldCountryByCode = new Map(WORLD_COUNTRIES.map((country) => [country.code, country] as const));

function flagFor(code: string) {
  if (!/^[A-Z]{2}$/i.test(code)) return '◎';
  return String.fromCodePoint(...code.toUpperCase().split('').map((letter) => 127397 + letter.charCodeAt(0)));
}

type CountryConnectionStats = {
  countryCode: string;
  status: 'ready' | 'error';
  sampleCount: number;
  checkedCount: number;
  onlineCount: number;
  medianBitrate: number | null;
  commonCodec: string | null;
};

function summarizeStations(countryCode: string, stations: RadioStation[]): CountryConnectionStats {
  const checked = stations.filter((station) => station.lastcheckok === 0 || station.lastcheckok === 1);
  const onlineCount = checked.filter((station) => station.lastcheckok === 1).length;
  const bitrates = stations
    .map((station) => Number(station.bitrate))
    .filter((bitrate) => Number.isFinite(bitrate) && bitrate > 0)
    .sort((a, b) => a - b);
  const middle = Math.floor(bitrates.length / 2);
  const medianBitrate = bitrates.length
    ? Math.round(bitrates.length % 2 ? bitrates[middle] : (bitrates[middle - 1] + bitrates[middle]) / 2)
    : null;
  const codecs = new Map<string, number>();
  stations.forEach((station) => {
    const codec = station.codec?.trim().toUpperCase();
    if (codec) codecs.set(codec, (codecs.get(codec) ?? 0) + 1);
  });
  const commonCodec = [...codecs.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { countryCode, status: 'ready', sampleCount: stations.length, checkedCount: checked.length, onlineCount, medianBitrate, commonCodec };
}

function ConnectionSummary({ countryName, stats }: { countryName: string; stats: CountryConnectionStats | null }) {
  const isLoading = !stats;
  const ratio = stats && stats.checkedCount ? stats.onlineCount / stats.checkedCount : null;
  const signalLabel = ratio == null ? 'Awaiting reports' : ratio >= 0.8 ? 'High' : ratio >= 0.55 ? 'Mixed' : 'Limited';
  const signalColor = ratio == null ? colors.muted : ratio >= 0.8 ? colors.green : ratio >= 0.55 ? colors.favorite : colors.coral;
  const activeBars = ratio == null ? 0 : Math.round(ratio * 5);
  const metricCard = { flex: 1, minWidth: 132, padding: 13, borderRadius: 15, backgroundColor: '#15181A', borderWidth: 1, borderColor: '#363C3F' } as const;

  return (
    <View style={{ width: '100%', maxWidth: 540, marginTop: 10, padding: 14, borderRadius: 18, backgroundColor: colors.tint, borderWidth: 1, borderColor: '#363C3F' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 11 }}>
        <View>
          <Text style={{ color: colors.white, fontSize: 13, fontWeight: '900' }}>Connection & stream quality</Text>
          <Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{countryName} · radio directory snapshot</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#142B3C', borderWidth: 1, borderColor: '#2D5266' }}>
          <View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: stats?.status === 'error' ? colors.coral : colors.green }} />
          <Text style={{ color: stats?.status === 'error' ? colors.coral : colors.green, fontSize: 9, fontWeight: '900' }}>{isLoading ? 'CHECKING' : stats.status === 'error' ? 'UNAVAILABLE' : 'DIRECTORY DATA'}</Text>
        </View>
      </View>
      {stats?.status === 'error' ? (
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>Connection details could not be loaded for this location. You can still browse its country profile and local time.</Text>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <View style={metricCard}>
            <Text style={{ color: colors.muted, fontSize: 10, fontWeight: '800' }}>CONNECTION STRENGTH</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 17 }}>
                {[8, 11, 14, 17, 20].map((height, index) => <View key={height} style={{ width: 4, height, borderRadius: 3, backgroundColor: index < activeBars ? signalColor : '#25292C' }} />)}
              </View>
              <Text style={{ color: signalColor, fontSize: 15, fontWeight: '900' }}>{isLoading ? 'Checking…' : signalLabel}</Text>
            </View>
            <Text style={{ color: colors.muted, fontSize: 10, marginTop: 5 }}>{stats?.checkedCount ? `${stats.onlineCount} of ${stats.checkedCount} checked streams online` : 'No recent station checks reported'}</Text>
          </View>
          <View style={metricCard}>
            <Text style={{ color: colors.muted, fontSize: 10, fontWeight: '800' }}>TYPICAL STREAM SPEED</Text>
            <Text style={{ color: colors.white, fontSize: 17, fontWeight: '900', marginTop: 8 }}>{isLoading ? 'Checking…' : stats.medianBitrate ? `${stats.medianBitrate} kbps` : 'Not reported'}</Text>
            <Text style={{ color: colors.muted, fontSize: 10, marginTop: 5 }}>Median provider bitrate</Text>
          </View>
          <View style={metricCard}>
            <Text style={{ color: colors.muted, fontSize: 10, fontWeight: '800' }}>COMMON FORMAT</Text>
            <Text style={{ color: colors.white, fontSize: 17, fontWeight: '900', marginTop: 8 }}>{isLoading ? 'Checking…' : stats.commonCodec ?? 'Not reported'}</Text>
            <Text style={{ color: colors.muted, fontSize: 10, marginTop: 5 }}>{stats ? `${stats.sampleCount} station listings sampled` : 'Sampling station listings'}</Text>
          </View>
        </View>
      )}
      <Text style={{ color: '#A9B3B6', fontSize: 10, lineHeight: 15, marginTop: 10 }}>Based on station directory checks and broadcaster-listed bitrates. This is a directory sample, not measured signal strength or your internet speed.</Text>
    </View>
  );
}

export default function ExplorePage() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ code?: string }>();
  const [countries, setCountries] = useState<Country[]>(() => WORLD_COUNTRIES.map(c => ({ name:c.name, iso_3166_1:c.code, stationcount:0, directoryAvailable:false })));
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'globe' | 'list'>('globe');
  const [selected, setSelected] = useState<Country | null>(()=>{const first=WORLD_COUNTRIES.find(c=>c.code===(params.code||'US').toUpperCase())||WORLD_COUNTRIES[0];return {name:first.name,iso_3166_1:first.code,stationcount:0,directoryAvailable:false};});
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [stats, setStats] = useState<CountryConnectionStats | null>(null);
  const [category,setCategory] = useState<'radio'|'news'|'tv'|'movies'>('radio');
  const [favoritesOnly,setFavoritesOnly] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const { toggleCountry, isCountrySaved, toggleStation, isStationSaved } = usePreferences();
  const { playStation, currentStation } = useRadioPlayer();

  useEffect(() => {
    let alive = true;
    radioCountries(250).then(items => {
      if (!alive) return;
      setCountries(items);
      setSelected(prev => items.find(c => c.iso_3166_1 === (params.code || prev?.iso_3166_1 || 'US').toUpperCase()) || items[0] || null);
      if(items[0]?.directoryAvailable===false)setError('Radio directory counts are temporarily unavailable. Country browsing still works.');else setError('');
    }).catch(() => { if (alive) setError('Live directory could not be reached. You can still browse places.'); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive=false; };
  }, [params.code]);
  const code=selected?.iso_3166_1;
  useEffect(() => {
    if (!code) return;
    let alive=true;
    setStats(null);setStations([]);
    searchStations({countryCode:code,limit:60,hideBroken:false,tag:category==='news'?'news':undefined}).then(items=>{
      if(!alive)return;setStations(items);setStats(summarizeStations(code,items));
    }).catch(()=>{if(alive)setStats({countryCode:code,status:'error',sampleCount:0,checkedCount:0,onlineCount:0,medianBitrate:null,commonCodec:null});});
    return ()=>{alive=false;};
  },[code,category]);
  const filtered = useMemo(() => countries.filter(country => (!favoritesOnly || isCountrySaved(country.iso_3166_1)) && (country.name.toLowerCase().includes(query.toLowerCase()) || country.iso_3166_1.toLowerCase().includes(query.toLowerCase()))), [countries, query, favoritesOnly, isCountrySaved]);
  const visibleCountries = showAll ? filtered : filtered.slice(0, 48);
  const plottedCountries = countries.filter((country) => worldCountryByCode.get(country.iso_3166_1.toUpperCase())?.latitude != null);
  const diameter = Math.min(590, Math.max(250, width - (width < 980 ? 76 : 330)));
  const localTv=tvProviders.filter(p=>selected && p.countryCodes.includes(selected.iso_3166_1));

  const openCountry = (country: Country) => router.push({ pathname: '/country/[code]', params: { code: country.iso_3166_1.toUpperCase() } });
  const pickRandom = () => {
    if (!countries.length) return;
    const available = countries.filter(c=>c.stationcount>0);
    const pool=available.length?available:countries;
    const country = pool[Math.floor(Math.random() * pool.length)];
    setSelected(country);
  };

  return (
    <AppShell>
      <PageHeader eyebrow="Explore the globe" title="Where should we tune in?" description="Find radio by country, check official TV and news links where available, and see local broadcast times around the world." right={<Pressable onPress={pickRandom} style={{ backgroundColor: colors.yellow, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 12 }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Surprise me</Text></Pressable>} />
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        {(['globe', 'list'] as const).map((item) => <Pressable key={item} onPress={() => setMode(item)} accessibilityRole="button" accessibilityState={{ selected: mode === item }} style={{ borderRadius: 13, paddingHorizontal: 15, paddingVertical: 10, borderWidth: 1, borderColor: mode === item ? colors.blue : colors.line, backgroundColor: mode === item ? colors.tint : colors.panel }}><Text style={{ color: mode === item ? colors.white : colors.muted, fontWeight: '800', fontSize: 12 }}>{item === 'globe' ? '◉  Interactive globe' : '☷  Country list'}</Text></Pressable>)}
      </View>
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 28 }} /> : null}
      {error ? <Text style={{ color: colors.coral, marginVertical: 12 }}>{error}</Text> : null}
      {mode === 'globe' ? (
        <View style={{ borderRadius: 24, padding: width < 600 ? 15 : 24, marginBottom: 22, backgroundColor: '#15181A', borderWidth: 1, borderColor: '#363C3F', alignItems: 'center' }}>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View><Text style={{ color: colors.white, fontSize: 16, fontWeight: '900' }}>World media explorer</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>Radio listings and verified official TV/news links</Text></View>
            <View style={{ borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#182D40', borderWidth: 1, borderColor: '#395D75' }}><Text style={{ color: colors.accent, fontSize: 10, fontWeight: '900' }}>{plottedCountries.length} countries mapped</Text></View>
          </View>
          <SignalGlobe countries={plottedCountries} selectedCode={selected?.iso_3166_1} onSelect={setSelected} diameter={diameter} stations={stations} activeStation={currentStation} onStation={station=>router.push({pathname:'/station/[uuid]',params:{uuid:station.stationuuid}})} />
          {selected ? <View style={{ width: '100%', maxWidth: 540, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 17, backgroundColor: '#25292C', borderWidth: 1, borderColor: '#363C3F' }}>
            <Text style={{ fontSize: 30 }}>{flagFor(selected.iso_3166_1)}</Text>
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: colors.white, fontSize: 14, fontWeight: '900' }}>{selected.name}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{selected.directoryAvailable === false ? 'Radio count unavailable' : `${selected.stationcount.toLocaleString()} directory stations`}</Text></View>
            <Pressable onPress={() => openCountry(selected)} style={{ borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.yellow }}><Text style={{ color: colors.ink, fontSize: 11, fontWeight: '900' }}>Open profile</Text></Pressable>
          </View> : <Text style={{ color: colors.muted }}>Choose a marked country to open its profile.</Text>}
        </View>
      ) : null}
      {selected ? <View style={{padding:18,borderRadius:22,backgroundColor:colors.tint,borderWidth:1,borderColor:'#363C3F',marginBottom:22}}>
        <Text style={{color:colors.white,fontSize:21,fontWeight:'900'}}>{flagFor(selected.iso_3166_1)} {selected.name}</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginVertical:12}}>
          {(['radio','news','tv','movies'] as const).map(c=><Pressable key={c} onPress={()=>setCategory(c)} accessibilityState={{selected:c===category}} style={{padding:11,borderRadius:12,backgroundColor:c===category?colors.tint:colors.panel,borderWidth:1,borderColor:c===category?colors.blue:colors.line}}><Text style={{color:colors.white,fontWeight:'800'}}>{{radio:'Radio',news:'News radio',tv:'TV & news',movies:'Movies'}[c]}</Text></Pressable>)}
        </View>
        <ConnectionSummary countryName={selected.name} stats={stats?.countryCode===code?stats:null}/>
        {category==='radio'||category==='news'?<>
          <Text style={{color:colors.white,fontWeight:'900',fontSize:14,marginTop:10,marginBottom:8}}>Tune by broadcast type</Text>
          <RadioBandPicker compact value="all" onChange={band=>router.push({pathname:'/radio',params:{countrycode:code,band,tag:category==='news'?'News':'All'}})}/>
          {officialRadioMatches({countryCode:code,tag:category==='news'?'news':undefined}).slice(0,3).map(station=><View key={station.stationuuid} style={{marginTop:8}}><StationCard station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/></View>)}
          {stats===null?<ActivityIndicator color={colors.blue} style={{padding:18}}/>:null}
          {stations.filter(s=>s.lastcheckok!==0).slice(0,5).map(station=><View key={station.stationuuid} style={{marginTop:8}}><StationCard station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/></View>)}
          {stats?.status==='ready'&&!stations.some(s=>s.lastcheckok!==0)?<Text style={{color:colors.muted,marginTop:12}}>No available stations in this sample.</Text>:null}
          <Pressable onPress={()=>router.push({pathname:'/radio',params:{countrycode:code,tag:category==='news'?'News':'All'}})} style={{paddingVertical:13}}><Text style={{color:colors.blue,fontWeight:'900'}}>Browse all radio in {selected.name}</Text></Pressable>
        </>:category==='tv'?<>
          {localTv.map(p=><Pressable key={p.name} onPress={()=>Linking.openURL(p.href)} style={{padding:14,marginTop:8,borderRadius:12,backgroundColor:colors.panel}}><Text style={{color:colors.white,fontWeight:'900'}}>{p.name}</Text><Text style={{color:colors.muted,marginTop:4}}>Open official service · {p.region}</Text></Pressable>)}
          {!localTv.length?<Text style={{color:colors.muted,marginTop:12}}>No checked TV destinations are listed for this country yet.</Text>:null}
          <Pressable onPress={()=>router.push({pathname:'/live-tv',params:{countrycode:code}})} style={{paddingVertical:13}}><Text style={{color:colors.blue,fontWeight:'900'}}>Browse TV and news directory</Text></Pressable>
        </>:<><Text style={{color:colors.muted,marginTop:12}}>Movie origin is not consistently labeled by the archive. Search titles without assuming their production location.</Text><Pressable onPress={()=>router.push({pathname:'/movies',params:{q:selected.name}})} style={{paddingVertical:13}}><Text style={{color:colors.blue,fontWeight:'900'}}>Search titles mentioning {selected.name}</Text></Pressable></>}
      </View>:null}
      <WorldClockPanel countryCode={selected?.iso_3166_1} countryName={selected?.name} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
        <View><Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>{mode === 'globe' ? 'Browse all countries' : 'Country directory'}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>Every country is listed; radio station counts come from Radio Browser.</Text></View>
        {selected ? <Pressable onPress={() => toggleCountry(selected)}><Text style={{ color: isCountrySaved(selected.iso_3166_1) ? colors.yellow : colors.blue, fontSize: 12, fontWeight: '900' }}>{isCountrySaved(selected.iso_3166_1) ? '★ Saved' : '☆ Save place'}</Text></Pressable> : null}
      </View>
      <Pressable onPress={()=>setFavoritesOnly(v=>!v)} style={{alignSelf:'flex-start',padding:10,marginBottom:10,borderRadius:12,backgroundColor:colors.panel}}><Text style={{color:favoritesOnly?colors.yellow:colors.blue,fontWeight:'800'}}>{favoritesOnly?'★ Saved places only':'☆ Show saved places'}</Text></Pressable>
      <TextInput value={query} onChangeText={(value) => { setQuery(value); setShowAll(false); }} placeholder="Search a country or code" placeholderTextColor="#A9B3B6" accessibilityLabel="Search countries" style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, color: colors.white, paddingHorizontal: 14, marginBottom: 14 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 20 }}>
        {visibleCountries.map((country) => (
          <View key={country.iso_3166_1} style={{ flexGrow: 1, flexBasis: width >= 1200 ? '30%' as never : width >= 700 ? '45%' as never : '100%' as never, minWidth: width >= 1200 ? 260 : width >= 700 ? 240 : undefined, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, backgroundColor: selected?.iso_3166_1 === country.iso_3166_1 ? colors.tint : '#1C1F22', borderWidth: 1, borderColor: selected?.iso_3166_1 === country.iso_3166_1 ? colors.accent : '#363C3F', borderLeftWidth: selected?.iso_3166_1 === country.iso_3166_1 ? 3 : 1 }}>
            <Text style={{ fontSize: 23 }}>{flagFor(country.iso_3166_1)}</Text>
            <Pressable onPress={() => setSelected(country)} style={{ flex: 1 }} accessibilityLabel={`Select ${country.name}`}>
              <Text numberOfLines={2} style={{ color: colors.white, fontSize: 13, lineHeight: 17, fontWeight: '900' }}>{country.name}</Text>
              <Text numberOfLines={2} style={{ color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 3 }}>{country.directoryAvailable === false ? 'Radio count unavailable' : country.stationcount ? `${country.stationcount.toLocaleString()} radio directory stations` : 'No radio listings returned yet'}</Text>
            </Pressable>
            <Pressable onPress={() => { setSelected(country); openCountry(country); }} accessibilityLabel={`Open ${country.name} profile`} style={{ paddingHorizontal: 7, paddingVertical: 8, borderRadius: 9, backgroundColor: '#25292C' }}><Text style={{ color: colors.blue, fontSize: 11, fontWeight: '900' }}>View</Text></Pressable>
            <Pressable onPress={() => toggleCountry(country)} accessibilityLabel={isCountrySaved(country.iso_3166_1) ? 'Remove country favorite' : 'Save country'} hitSlop={5} style={{ width: 30, height: 34, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: isCountrySaved(country.iso_3166_1) ? colors.yellow : colors.muted }}>{isCountrySaved(country.iso_3166_1) ? '★' : '☆'}</Text></Pressable>
          </View>
        ))}
      </View>
      {!loading && !error && visibleCountries.length === 0 ? <Text style={{ color: colors.muted, marginTop: 16 }}>No matching countries found.</Text> : null}
      {!showAll && filtered.length > visibleCountries.length ? <Pressable onPress={() => setShowAll(true)} style={{ alignSelf: 'center', marginBottom: 18, paddingHorizontal: 17, paddingVertical: 11, borderRadius: 13, borderWidth: 1, borderColor: colors.line }}><Text style={{ color: colors.blue, fontWeight: '800' }}>Show all {filtered.length} countries</Text></Pressable> : null}
    </AppShell>
  );
}
