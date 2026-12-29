import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { StationCard } from '../src/components/StationCard';
import { colors } from '../src/theme';
import type { FreeMovie, RadioStation } from '../src/types';
import { searchStations } from '../src/services/radio';
import { moviePageUrl, searchPublicDomainMovies } from '../src/services/movies';
import { tvProviders } from '../src/services/providers';
import { usePreferences } from '../src/state/PreferencesContext';
import { WORLD_COUNTRIES } from '../src/data/worldCatalog';
import { useRadioPlayer } from '../src/state/RadioPlayerContext';

export default function SearchPage() {
  const params = useLocalSearchParams<{ q?: string }>();
  const router = useRouter();
  const [query, setQuery] = useState(params.q || '');
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [movies, setMovies] = useState<FreeMovie[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitted,setSubmitted]=useState(params.q||'');
  const [message, setMessage] = useState('');
  const { toggleStation, toggleMovie, isStationSaved, isMovieSaved } = usePreferences();
  const { playStation } = useRadioPlayer();

  const run = async (value = query) => {
    const q = value.trim();
    if (!q) return;
    setLoading(true); setMessage('');setSubmitted(q);
    const place=WORLD_COUNTRIES.find(c=>c.code.toLowerCase()===q.toLowerCase()||c.name.toLowerCase()===q.toLowerCase());
    try {
      const [radio, films] = await Promise.allSettled([searchStations(place?{countryCode:place.code,limit:18}:{query:q,limit:18}), searchPublicDomainMovies(q)]);
      setStations(radio.status === 'fulfilled' ? radio.value : []);
      setMovies(films.status === 'fulfilled' ? films.value.slice(0, 8) : []);
      if (radio.status === 'rejected' && films.status === 'rejected') setMessage('Search sources are temporarily unavailable. Try again shortly.');
      else if ((radio.status === 'fulfilled' && radio.value.length === 0) && (films.status === 'fulfilled' && films.value.length === 0)) setMessage('No results found yet. Try a broader search.');
    } finally { setLoading(false); }
  };

  useEffect(() => { if (params.q) { setQuery(params.q); run(params.q); } }, [params.q]);
  const countryResults=query.trim()?WORLD_COUNTRIES.filter(c=>c.code.toLowerCase()===query.trim().toLowerCase()||c.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0,8):[];
  const providerResults = tvProviders.filter((provider) => `${provider.name} ${provider.region} ${provider.description}`.toLowerCase().includes(query.toLowerCase())||countryResults.some(c=>provider.countryCodes.includes(c.code)));

  return (
    <AppShell>
      <PageHeader eyebrow="Universal search" title="Search FreeView" description="Radio and movie results come from live catalogs. TV results link to official provider pages." />
      <View style={{ flexDirection: 'row', gap: 9, marginBottom: 18 }}>
        <TextInput value={query} onChangeText={setQuery} onSubmitEditing={() => run()} placeholder="Try jazz, Japan, classic comedy…" placeholderTextColor="#A9B3B6" style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, color: colors.white, paddingHorizontal: 14 }} returnKeyType="search" />
        <Pressable onPress={() => run()} style={{ height: 48, borderRadius: 14, backgroundColor: colors.yellow, paddingHorizontal: 20, justifyContent: 'center' }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Search</Text></Pressable>
      </View>
      {countryResults.length?<><Text style={{color:colors.white,fontSize:19,fontWeight:'900',marginBottom:10}}>Countries & territories</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:18}}>{countryResults.map(c=><Pressable key={c.code} onPress={()=>router.push({pathname:'/country/[code]',params:{code:c.code}})} style={{padding:12,borderRadius:13,backgroundColor:colors.panelRaised}}><Text style={{color:colors.blue,fontWeight:'800'}}>{c.name} · {c.code}</Text></Pressable>)}</View></>:null}
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 26 }} /> : null}
      {message ? <Text style={{ color: colors.muted, marginBottom: 18 }}>{message}</Text> : null}
      {stations.length ? <><View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}><Text style={{ color: colors.white, fontSize: 19, fontWeight: '900' }}>Radio</Text><Pressable onPress={() => router.push({ pathname: '/radio', params: WORLD_COUNTRIES.some(c=>c.name.toLowerCase()===submitted.toLowerCase()||c.code.toLowerCase()===submitted.toLowerCase())?{countrycode:WORLD_COUNTRIES.find(c=>c.name.toLowerCase()===submitted.toLowerCase()||c.code.toLowerCase()===submitted.toLowerCase())?.code}:{q:submitted} })}><Text style={{ color: colors.blue, fontWeight: '800' }}>More</Text></Pressable></View><View style={{ gap: 9, marginBottom: 24 }}>{stations.slice(0, 6).map((station) => <StationCard key={station.stationuuid} station={station} onPlay={() => playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={() => toggleStation(station)} />)}</View></> : null}
      {movies.length ? <><Text style={{ color: colors.white, fontSize: 19, fontWeight: '900', marginBottom: 10 }}>Public-domain movies</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>{movies.map((movie) => <View key={movie.identifier} style={{ width: 230, padding: 14, borderRadius: 16, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text numberOfLines={2} style={{ color: colors.white, fontWeight: '900' }}>{movie.title}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>{movie.year || 'Internet Archive'}</Text><View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}><Pressable onPress={() => Linking.openURL(moviePageUrl(movie))}><Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12 }}>Open provider</Text></Pressable><Pressable onPress={() => toggleMovie(movie)}><Text style={{ color: isMovieSaved(movie.identifier) ? colors.yellow : colors.muted, fontWeight: '900' }}>{isMovieSaved(movie.identifier) ? '★' : '☆'}</Text></Pressable></View></View>)}</View></> : null}
      {providerResults.length ? <><Text style={{ color: colors.white, fontSize: 19, fontWeight: '900', marginBottom: 10 }}>Official TV providers</Text>{providerResults.map((provider) => <Pressable key={provider.name} onPress={() => Linking.openURL(provider.href)} style={{ padding: 15, marginBottom: 9, borderRadius: 16, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text style={{ color: colors.white, fontWeight: '900' }}>{provider.name}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{provider.region} · Open official service</Text></Pressable>)}</> : null}
    </AppShell>
  );
}
