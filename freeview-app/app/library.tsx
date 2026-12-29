import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { StationCard } from '../src/components/StationCard';
import { colors } from '../src/theme';
import { usePreferences } from '../src/state/PreferencesContext';
import { useRadioPlayer } from '../src/state/RadioPlayerContext';
import { WORLD_COUNTRIES } from '../src/data/worldCatalog';
import {tvProviders} from '../src/services/providers';
import { moviePageUrl } from '../src/services/movies';

export default function LibraryPage() {
  const router = useRouter();
  const { stations, movies, countries, recentlyPlayed, tv, toggleTv, clearHistory, toggleStation, toggleMovie, toggleCountry, isStationSaved, isMovieSaved } = usePreferences();
  const { playStation } = useRadioPlayer();
  return (
    <AppShell>
      <PageHeader eyebrow="Saved on this device" title="My Library" description="Your favorites and recent radio are available without an account. Optional sign-in can add sync once a dedicated backend is configured." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 25 }}>
        {[{ title: 'Stations', value: stations.length }, { title: 'Movies', value: movies.length }, { title: 'Countries', value: countries.length }].map((item) => <View key={item.title} style={{ flex: 1, minWidth: 145, padding: 16, borderRadius: 17, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800' }}>{item.title}</Text><Text style={{ color: colors.white, fontSize: 25, fontWeight: '900', marginTop: 4 }}>{item.value}</Text></View>)}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}><Text style={{ color: colors.white, fontSize: 20, fontWeight: '900' }}>Favorite stations</Text><Pressable onPress={() => router.push('/radio')}><Text style={{ color: colors.blue, fontWeight: '800' }}>Find more</Text></Pressable></View>
      {stations.length ? <View style={{ gap: 9, marginBottom: 27 }}>{stations.map((station) => <StationCard key={station.stationuuid} station={station} onPlay={() => playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={() => toggleStation(station)} />)}</View> : <Text style={{ color: colors.muted, marginBottom: 24 }}>Tap the star on any station to keep it here.</Text>}
      <Text style={{color:colors.white,fontSize:20,fontWeight:'900',marginBottom:11}}>Saved TV providers</Text>
      {tvProviders.filter(p=>tv.includes(p.href)).length?<View style={{gap:8,marginBottom:24}}>{tvProviders.filter(p=>tv.includes(p.href)).map(p=><View key={p.href} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:14,borderRadius:14,backgroundColor:colors.panel}}><Pressable onPress={()=>Linking.openURL(p.href)} style={{flex:1}}><Text style={{color:colors.white,fontWeight:'800'}}>{p.name}</Text><Text style={{color:colors.blue,marginTop:4}}>Open official service</Text></Pressable><Pressable onPress={()=>toggleTv(p.href)}><Text style={{color:colors.yellow}}>Remove</Text></Pressable></View>)}</View>:<Text style={{color:colors.muted,marginBottom:24}}>Save a TV provider from Live TV.</Text>}
      <Text style={{ color: colors.white, fontSize: 20, fontWeight: '900', marginBottom: 11 }}>Saved movies</Text>
      {movies.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 25 }}>{movies.map((movie) => <View key={movie.identifier} style={{ width: 250, padding: 14, borderRadius: 16, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}><Text numberOfLines={2} style={{ color: colors.white, fontSize: 14, fontWeight: '900' }}>{movie.title}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{movie.year || 'Public domain'}</Text><View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}><Pressable onPress={() => Linking.openURL(moviePageUrl(movie))}><Text style={{ color: colors.blue, fontSize: 12, fontWeight: '800' }}>Open provider page</Text></Pressable><Pressable onPress={() => toggleMovie(movie)}><Text style={{ color: colors.yellow, fontSize: 12, fontWeight: '800' }}>Remove</Text></Pressable></View></View>)}</View> : <Text style={{ color: colors.muted, marginBottom: 24 }}>Save a movie to add it to your list.</Text>}
      <Text style={{ color: colors.white, fontSize: 20, fontWeight: '900', marginBottom: 11 }}>Saved places</Text>
      {countries.length?<View style={{gap:8,marginBottom:24}}>{countries.map(code=>{const name=WORLD_COUNTRIES.find(c=>c.code===code)?.name||code;return <View key={code} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:14,borderRadius:14,backgroundColor:colors.panel}}><Pressable onPress={()=>router.push({pathname:'/country/[code]',params:{code}})}><Text style={{color:colors.white,fontWeight:'800'}}>{name}</Text><Text style={{color:colors.blue,marginTop:4}}>Explore country</Text></Pressable><Pressable accessibilityLabel={`Remove ${name}`} onPress={()=>toggleCountry({name,iso_3166_1:code,stationcount:0})}><Text style={{color:colors.yellow,fontWeight:'900'}}>Remove</Text></Pressable></View>})}</View>:<Text style={{color:colors.muted,marginBottom:24}}>Save places in Explore to find them here.</Text>}
      <Text style={{ color: colors.white, fontSize: 20, fontWeight: '900', marginBottom: 11 }}>Recently played radio</Text>
      {recentlyPlayed.length?<Pressable onPress={clearHistory} style={{alignSelf:"flex-end",marginBottom:10}}><Text style={{color:colors.blue,fontWeight:"800"}}>Clear history</Text></Pressable>:null}
      {recentlyPlayed.length ? <View style={{ gap: 9, marginBottom: 24 }}>{recentlyPlayed.map((station) => <StationCard key={station.stationuuid} station={station} onPlay={() => playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={() => toggleStation(station)} />)}</View> : <Text style={{ color: colors.muted, marginBottom: 24 }}>Your recent stations will appear here.</Text>}
    </AppShell>
  );
}
