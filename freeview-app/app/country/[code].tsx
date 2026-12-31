import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppShell, ActionButton, PageHeader } from '../../src/components/AppShell';
import { WORLD_COUNTRIES } from '../../src/data/worldCatalog';
import { WorldClockPanel } from '../../src/components/WorldClockPanel';
import { StationCard } from '../../src/components/StationCard';
import { colors } from '../../src/theme';
import type { Country, RadioStation } from '../../src/types';
import {RadioBandPicker} from '../../src/components/RadioBandPicker';
import { radioCountries, searchStations, officialRadioMatches } from '../../src/services/radio';
import { tvProviders } from '../../src/services/providers';
import { usePreferences } from '../../src/state/PreferencesContext';
import { useRadioPlayer } from '../../src/state/RadioPlayerContext';

function flagFor(code: string) {
  return /^[A-Z]{2}$/i.test(code)
    ? String.fromCodePoint(...code.toUpperCase().split('').map((letter) => 127397 + letter.charCodeAt(0)))
    : '◎';
}

function chips(values: string[], color = colors.blue) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 9 }}>{values.map((value) => <View key={value} style={{ borderRadius: 16, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text style={{ color, fontSize: 11, fontWeight: '800' }}>{value}</Text></View>)}</View>;
}

export default function CountryProfilePage() {
  const { code: rawCode } = useLocalSearchParams<{ code?: string }>();
  const code = (rawCode ?? '').toUpperCase();
  const router = useRouter();
  const [country, setCountry] = useState<Country | null>(null);
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toggleCountry, isCountrySaved, toggleStation, isStationSaved } = usePreferences();
  const { playStation } = useRadioPlayer();

  useEffect(() => {
    if (!/^[A-Z]{2}$/.test(code)) {
      setError('This country link is not valid. Return to Explore and choose a country.');
      setLoading(false);
      return;
    }
    let alive = true;
    const local=WORLD_COUNTRIES.find(c=>c.code===code);
    setCountry({name:local?.name||code,iso_3166_1:code,stationcount:0,directoryAvailable:false});setStations([]);setLoading(true);setError('');
    radioCountries(250).then(countries=>{if(alive){const found=countries.find(c=>c.iso_3166_1===code);if(found)setCountry(found);}}).catch(()=>{});
    searchStations({countryCode:code,limit:30})
      .then(results=>{if(alive)setStations(results);})
      .catch(() => { if (alive) setError('Country radio data is not available right now. You can still explore TV, movies, and local time.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [code]);

  const languages = useMemo(() => Array.from(new Set(stations.flatMap((station) => (station.language || '').split(',').map((item) => item.trim()).filter(Boolean)))).slice(0, 8), [stations]);
  const genres = useMemo(() => Array.from(new Set(stations.flatMap((station) => (station.tags || '').split(',').map((item) => item.trim()).filter(Boolean)))).slice(0, 12), [stations]);
  const officialTv = tvProviders.filter((provider) => provider.countryCodes.includes(code));
  const officialRadio=officialRadioMatches({countryCode:code});
  const regions=Array.from(new Set(stations.map(s=>s.state?.trim()).filter((value):value is string=>Boolean(value)))).sort();

  return <AppShell>
    <PageHeader eyebrow="Country profile" title={`${country ? `${flagFor(country.iso_3166_1)}  ${country.name}` : code || 'Country'}`} description="A country page built from current directory data. Station counts and languages reflect the results available from the linked catalog." right={country ? <Pressable onPress={() => toggleCountry(country)} style={{ paddingHorizontal: 13, paddingVertical: 10, borderRadius: 13, borderWidth: 1, borderColor: isCountrySaved(code) ? colors.yellow : colors.line, backgroundColor: '#1C1F22' }}><Text style={{ color: isCountrySaved(code) ? colors.yellow : colors.white, fontWeight: '900' }}>{isCountrySaved(code) ? '★ Saved' : '☆ Save country'}</Text></Pressable> : undefined} />
    {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 30 }} /> : null}
    {error ? <Text style={{ color: colors.coral, marginBottom: 18 }}>{error}</Text> : null}
    {country ? <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
        <View style={{ minWidth: 165, flex: 1, padding: 16, borderRadius: 17, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>Directory station count</Text><Text style={{ color: colors.white, fontSize: 25, fontWeight: '900', marginTop: 4 }}>{country.directoryAvailable===false?'—':country.stationcount.toLocaleString()}</Text></View>
        <View style={{ minWidth: 165, flex: 1, padding: 16, borderRadius: 17, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>Current radio results</Text><Text style={{ color: colors.white, fontSize: 25, fontWeight: '900', marginTop: 4 }}>{stations.length}</Text></View>
        <View style={{ minWidth: 165, flex: 1, padding: 16, borderRadius: 17, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>Official TV destinations</Text><Text style={{ color: colors.white, fontSize: 25, fontWeight: '900', marginTop: 4 }}>{officialTv.length}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 22 }}>
        <ActionButton label={`Listen to ${country.name} news radio`} onPress={() => router.push({ pathname: '/radio', params: { countrycode: code, tag: 'News' } })} />
        <ActionButton label={`Browse ${country.name} TV`} secondary onPress={() => router.push({ pathname: '/live-tv', params: { countrycode: code } })} />
        <ActionButton label="World clock" secondary onPress={() => router.push({pathname:'/explore',params:{code}})} />
      </View>

      <View style={{padding:16,borderRadius:20,backgroundColor:colors.tint,borderWidth:1,borderColor:colors.tintLine,marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10,marginBottom:10}}>
          <View style={{flex:1,minWidth:190}}>
            <Text style={{color:colors.accent,fontSize:10,fontWeight:'900',letterSpacing:1}}>LOCAL RADIO · {country.iso_3166_1}</Text>
            <Text style={{color:colors.white,fontSize:20,fontWeight:'900',marginTop:4}}>Radio from {country.name}</Text>
            <Text style={{color:colors.muted,fontSize:12,lineHeight:18,marginTop:4}}>Station and show listings for this location.</Text>
          </View>
          <View style={{paddingHorizontal:11,paddingVertical:8,borderRadius:12,backgroundColor:'#15181A',borderWidth:1,borderColor:'#363C3F'}}>
            <Text style={{color:colors.accent,fontSize:11,fontWeight:'900'}}>{loading?'Loading…':`${stations.length} results`}</Text>
          </View>
        </View>
        <Text style={{color:colors.white,fontSize:13,fontWeight:'900',marginBottom:8}}>Choose a broadcast type</Text>
        <RadioBandPicker compact value="all" onChange={band=>router.push({pathname:'/radio',params:{countrycode:code,band}})}/>
        {officialRadio.length?<View style={{gap:8,marginBottom:14}}><Text style={{color:colors.white,fontWeight:'900',fontSize:15}}>Official radio destinations</Text>{officialRadio.map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View>:null}
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8,marginBottom:9}}>
          <Text style={{color:colors.white,fontSize:15,fontWeight:'900'}}>Stations and shows</Text>
          <Text style={{color:colors.muted,fontSize:11}}>Community directory results</Text>
        </View>
        {loading&&!stations.length?<ActivityIndicator color={colors.blue} style={{padding:18}}/>:stations.length?<View style={{gap:8}}>{stations.map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View>:<Text style={{color:colors.muted,fontSize:13,lineHeight:19,paddingVertical:7}}>No radio stations were returned for this country. Try the radio directory or another broadcast type.</Text>}
        <Pressable onPress={() => router.push({ pathname: '/radio', params: { countrycode: code } })} style={{alignSelf:'flex-start',paddingVertical:13,paddingHorizontal:2}}><Text style={{color:colors.blue,fontWeight:'900'}}>Browse all radio in {country.name} ↗</Text></Pressable>
      </View>
      <WorldClockPanel countryCode={code} countryName={country.name}/>
      {regions.length?<View style={{marginBottom:20}}><Text style={{color:colors.white,fontSize:18,fontWeight:'900'}}>Regional radio</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:10}}>{regions.map(region=><Pressable key={region} onPress={()=>router.push({pathname:'/radio',params:{countrycode:code,state:region}})} style={{padding:11,borderRadius:13,backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line}}><Text style={{color:colors.blue,fontWeight:'800'}}>{region}</Text></Pressable>)}</View></View>:null}
      <View style={{ borderRadius: 20, padding: 18, marginBottom: 20, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}>
        <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>Languages in these station listings</Text>
        {languages.length ? chips(languages) : <Text style={{ color: colors.muted, marginTop: 7 }}>The returned stations did not provide language metadata.</Text>}
        <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900', marginTop: 17 }}>Station tags and genres</Text>
        {genres.length ? chips(genres, colors.accent) : <Text style={{ color: colors.muted, marginTop: 7 }}>No genre tags were supplied in these results.</Text>}
      </View>

      <View style={{ borderRadius: 20, padding: 18, marginBottom: 20, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}>
        <Text style={{ color: colors.white, fontSize: 19, fontWeight: '900' }}>Official television</Text>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 5 }}>Only providers with a checked country entry appear here. FreeView opens the broadcaster's own service; access can still vary by territory.</Text>
        {officialTv.length ? officialTv.map((provider) => <View key={provider.name} style={{ padding: 14, marginTop: 12, borderRadius: 15, backgroundColor: '#25292C', borderWidth: 1, borderColor: '#363C3F' }}><Text style={{ color: colors.white, fontWeight: '900' }}>{provider.name}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{provider.region}</Text><Pressable onPress={() => Linking.openURL(provider.href)} style={{ alignSelf: 'flex-start', marginTop: 10 }}><Text style={{ color: colors.blue, fontWeight: '900' }}>Open official destination</Text></Pressable></View>) : <Text style={{ color: colors.muted, marginTop: 12 }}>FreeView has no checked official TV destination for this country in the current directory.</Text>}
      </View>

      <View style={{ borderRadius: 20, padding: 18, marginBottom: 24, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}>
        <Text style={{ color: colors.white, fontSize: 19, fontWeight: '900' }}>Movies and more</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 6 }}>The current movie catalog is not reliably tagged by country of origin. Search titles that mention {country.name}, then check the provider page for item details and rights information.</Text>
        <View style={{ flexDirection: 'row', gap: 9, flexWrap: 'wrap', marginTop: 15 }}>
          <ActionButton label={`Search ${country.name} titles`} onPress={() => router.push({ pathname: '/movies', params: { q: country!.name } })} />
          <ActionButton label="Browse movies" secondary onPress={() => router.push('/movies')} />
        </View>
      </View>
    </> : null}
  </AppShell>;
}
