import React, { useEffect, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { ActivityIndicator, ImageBackground, Linking, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { AppShell } from '../src/components/AppShell';
import { HomeHero } from '../src/components/HomeHero';
import { HomeCountryList } from '../src/components/HomeCountryList';
import { MediaIcon } from '../src/components/MediaIcon';
import { StationCard } from '../src/components/StationCard';
import { colors } from '../src/theme';
import type { FreeMovie, RadioStation } from '../src/types';
import { RadioBandPicker } from '../src/components/RadioBandPicker';
import { popularStations,officialRadioMatches } from '../src/services/radio';
import { searchPublicDomainMovies, movieArtworkUrl, moviePageUrl } from '../src/services/movies';
import { usePreferences } from '../src/state/PreferencesContext';
import { useRadioPlayer } from '../src/state/RadioPlayerContext';

const categories = [
  { icon: 'tv', title: 'Live TV', note: 'Official channels & broadcasts', color: colors.coral, surface: '#382627', route: '/live-tv' },
  { icon: 'film', title: 'Free movies', note: 'Classic films & free viewing', color: colors.violet, surface: '#2F293D', route: '/movies' },
  { icon: 'radio', title: 'Radio worldwide', note: 'AM, FM, internet & satellite', color: colors.accent, surface: colors.tint, route: '/radio' },
  { icon: 'globe', title: 'Explore', note: 'Countries, stations & time zones', color: colors.blue, surface: '#24383E', route: '/explore' },
  { icon: 'news', title: 'Live news', note: 'Official news broadcasters', color: colors.coral, surface: colors.panel, route: '/live-tv?category=News' },
  { icon: 'captions', title: 'Live captions', note: 'Speech captions & translation', color: colors.blue, surface: colors.panel, route: '/captions' },
  { icon: 'library', title: 'My library', note: 'Your saved entertainment', color: colors.favorite, surface: colors.panel, route: '/library' },
] as const;

function ShelfHeading({ title, note, route }: { title:string; note?:string; route?:'/radio'|'/movies'|'/library' }) {
  return <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:13}}>
    <View style={{flex:1,minWidth:0}}><Text accessibilityRole="header" style={{color:colors.white,fontSize:22,fontWeight:'800',letterSpacing:-.45}}>{title}</Text>{note?<Text style={{color:colors.muted,fontSize:12,marginTop:4,lineHeight:18}}>{note}</Text>:null}</View>
    {route?<Link href={route} asChild><Pressable style={{flexDirection:'row',alignItems:'center',gap:4,paddingVertical:8}}><Text style={{color:colors.accent,fontSize:12,fontWeight:'800'}}>View all</Text><MediaIcon name="arrow" color={colors.accent} size={14}/></Pressable></Link>:null}
  </View>;
}

function MovieTile({ movie, saved, onSave, width }: { movie: FreeMovie; saved: boolean; onSave: () => void; width: number }) {
  const router = useRouter();
  return <View style={{width}}>
    <Pressable onPress={()=>router.push({pathname:'/movie',params:{id:movie.identifier}})} accessibilityLabel={`Open ${movie.title}`}>
      <ImageBackground source={{uri:movieArtworkUrl(movie)}} resizeMode="cover" style={{height:Math.min(260,width*1.18),backgroundColor:colors.panelRaised,borderRadius:13,overflow:'hidden'}}>
        <View style={{alignSelf:'flex-start',margin:8,paddingHorizontal:7,paddingVertical:5,borderRadius:6,backgroundColor:'rgba(16,18,20,.87)'}}><Text style={{color:colors.white,fontSize:9,fontWeight:'800'}}>PUBLIC DOMAIN</Text></View>
        <View style={{flex:1}}/>
        <View style={{margin:9,width:36,height:36,borderRadius:18,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center'}}><MediaIcon name="play" color={colors.ink} size={21}/></View>
      </ImageBackground>
      <Text numberOfLines={2} style={{color:colors.white,fontWeight:'800',fontSize:14,marginTop:9,lineHeight:18}}>{movie.title}</Text>
      <Text style={{color:colors.muted,fontSize:11,marginTop:3}}>{movie.year||'Archive collection'}</Text>
    </Pressable>
    <Pressable onPress={onSave} accessibilityLabel={saved?'Remove saved movie':'Save movie'} style={{position:'absolute',right:8,top:8,width:33,height:33,borderRadius:17,backgroundColor:'rgba(16,18,20,.9)',alignItems:'center',justifyContent:'center'}}><MediaIcon name={saved?'bookmarkFilled':'bookmark'} color={saved?colors.favorite:colors.white} size={19}/></Pressable>
    <Pressable onPress={()=>Linking.openURL(moviePageUrl(movie))} style={{paddingVertical:8,flexDirection:'row',alignItems:'center',gap:5}}><Text style={{color:colors.blue,fontSize:11,fontWeight:'700'}}>View authorized page</Text><MediaIcon name="arrow" color={colors.blue} size={11}/></Pressable>
  </View>;
}

export default function HomePage() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { toggleStation, toggleMovie, isStationSaved, isMovieSaved, recentlyPlayed, stations:savedStations } = usePreferences();
  const { playStation } = useRadioPlayer();
  const [stations, setStations] = useState<RadioStation[]>([]);
  const official=officialRadioMatches({}).slice(0,4);
  const [movies, setMovies] = useState<FreeMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    Promise.allSettled([popularStations(6), searchPublicDomainMovies()])
      .then(([radio, films]) => {
        if (radio.status === 'fulfilled') setStations(radio.value.slice(0, 4));
        if (films.status === 'fulfilled') setMovies(films.value.slice(0, 5));
        if (radio.status === 'rejected' || films.status === 'rejected') setLoadError(true);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  const availableWidth = Math.min(1440,width-(width>=980?216:0))-(width>=980?56:32);
  const movieColumns = availableWidth >= 1000 ? 4 : availableWidth >= 680 ? 3 : availableWidth >= 340 ? 2 : 1;
  const movieCardWidth = (availableWidth - (movieColumns - 1) * 14) / movieColumns;

  return <AppShell>
    <HomeHero />
    <HomeCountryList />
    <View style={{marginBottom:25}}>
      <ShelfHeading title="Browse FreeView" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:9,paddingBottom:3}}>
        <Pressable accessibilityRole="link" accessibilityState={{selected:true}} onPress={()=>router.push('/')} style={({pressed})=>({minHeight:40,paddingHorizontal:16,borderRadius:22,backgroundColor:pressed?colors.accentDark:colors.accent,alignItems:'center',justifyContent:'center'})}><Text style={{color:colors.ink,fontSize:13,fontWeight:'800'}}>All</Text></Pressable>
        {categories.map(category=><Pressable key={category.title} accessibilityRole="link" accessibilityLabel={`${category.title}. ${category.note}`} onPress={()=>router.push(category.route as never)} style={({pressed})=>({minHeight:40,paddingHorizontal:14,borderRadius:22,backgroundColor:pressed?colors.panelRaised:colors.panel,borderWidth:1,borderColor:colors.line,flexDirection:'row',alignItems:'center',gap:7})}>
          <MediaIcon name={category.icon} color={category.color} size={17}/><Text style={{color:colors.white,fontSize:13,fontWeight:'700'}}>{category.title}</Text>
        </Pressable>)}
      </ScrollView>
    </View>

    <View style={{marginBottom:25}}>
      <ShelfHeading title="Watch something classic" note="Internet Archive films with listed public-domain rights" route="/movies"/>
      {loading?<ActivityIndicator color={colors.accent} style={{padding:18}}/>:null}
      {movies.length?<View style={{flexDirection:'row',flexWrap:'wrap',gap:14}}>{movies.map(movie=><MovieTile key={movie.identifier} movie={movie} width={movieCardWidth} saved={isMovieSaved(movie.identifier)} onSave={()=>toggleMovie(movie)}/>)}</View>:!loading?<Text style={{color:colors.muted,marginBottom:12}}>{loadError?'The movie catalog could not be reached right now.':'No public-domain films matched this catalog request.'}</Text>:null}
    </View>

    {recentlyPlayed.length?<View style={{marginBottom:26}}><ShelfHeading title="Continue listening" note="Your recently played stations" route="/radio"/><View style={{gap:8}}>{recentlyPlayed.slice(0,3).map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View></View>:null}
    {savedStations.length?<View style={{marginBottom:26}}><ShelfHeading title="Your favorite stations" route="/library"/><View style={{gap:8}}>{savedStations.slice(0,3).map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved onSave={()=>toggleStation(station)}/>)}</View></View>:null}
    <View style={{padding:17,borderRadius:16,backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line,marginBottom:28}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:11,marginBottom:12}}><View style={{width:42,height:42,borderRadius:12,backgroundColor:colors.tint,alignItems:'center',justifyContent:'center'}}><MediaIcon name="radio" color={colors.accent} size={24}/></View><View style={{flex:1}}><Text style={{color:colors.white,fontSize:18,fontWeight:'800'}}>Your radio dial</Text><Text style={{color:colors.muted,fontSize:12,marginTop:4}}>Choose a broadcast type, then a country or area.</Text></View></View>
      <RadioBandPicker value="all" compact onChange={band=>router.push({pathname:'/radio',params:{band}})}/>
    </View>
    <ShelfHeading title="Popular radio" note="Official listening destinations and stations from Radio Browser" route="/radio"/>
    <View style={{gap:8,marginBottom:12}}>{official.map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View>
    {loading?<ActivityIndicator color={colors.accent} style={{padding:20}}/>:null}
    {loadError&&!stations.length?<Text style={{color:colors.muted,marginVertical:12}}>The live directory could not be reached. Try again in a moment.</Text>:null}
    <View style={{gap:8,marginBottom:24}}>{stations.map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View>
  </AppShell>;
}
