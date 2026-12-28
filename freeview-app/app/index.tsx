import React, { useEffect, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { ActivityIndicator, ImageBackground, Linking, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { StationCard } from '../src/components/StationCard';
import { colors, shadow } from '../src/theme';
import type { FreeMovie, RadioStation } from '../src/types';
import { RadioBandPicker } from '../src/components/RadioBandPicker';
import { popularStations,officialRadioMatches } from '../src/services/radio';
import { searchPublicDomainMovies, movieArtworkUrl, moviePageUrl } from '../src/services/movies';
import { usePreferences } from '../src/state/PreferencesContext';
import { useRadioPlayer } from '../src/state/RadioPlayerContext';

const categories = [
  { icon: '▣', title: 'Live TV', note: 'Official streams and broadcaster pages', color: colors.blue, route: '/live-tv' },
  { icon: '▶', title: 'Free movies', note: 'Public-domain titles with clear rights metadata', color: colors.yellow, route: '/movies' },
  { icon: '◖', title: 'Radio worldwide', note: 'AM, FM, internet, satellite and local stations', color: colors.green, route: '/radio' },
  { icon: '◎', title: 'Explore countries', note: 'Discover global media and check local times', color: colors.coral, route: '/explore' },
  { icon: '▣', title: 'Live news', note: 'Official news broadcasters', color: colors.blue, route: '/live-tv?category=News' },
  { icon: 'CC', title: 'Live captions', note: 'Browser-based speech captions and translation', color: colors.green, route: '/captions' },
  { icon: '♡', title: 'My library', note: 'Your saved stations, TV, movies and places', color: colors.yellow, route: '/library' },
] as const;

function MovieTile({ movie, saved, onSave }: { movie: FreeMovie; saved: boolean; onSave: () => void }) {
  const router = useRouter();
  return (
    <View style={{ width: 196, marginRight: 12 }}>
      <Pressable onPress={() => router.push({ pathname: '/movie', params: { id: movie.identifier } })} style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: colors.panel, height: 240 }}>
        <ImageBackground source={{ uri: movieArtworkUrl(movie) }} resizeMode="cover" style={{ flex: 1, backgroundColor: '#22364B' }}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.white, fontSize: 12, fontWeight: '900', letterSpacing: 1 }}>PUBLIC DOMAIN</Text></View>
          <View style={{ padding: 12, backgroundColor: 'rgba(10,16,26,0.92)' }}>
            <Text numberOfLines={2} style={{ color: colors.white, fontSize: 13, fontWeight: '900' }}>{movie.title}</Text>
            <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{movie.year || 'Archive collection'}</Text>
          </View>
        </ImageBackground>
        <Pressable onPress={(event) => { event.stopPropagation(); onSave(); }} style={{ position: 'absolute', right: 9, top: 9, width: 32, height: 32, borderRadius: 16, backgroundColor: '#101722', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: saved ? colors.yellow : colors.white, fontSize: 18 }}>{saved ? '★' : '☆'}</Text></Pressable>
      </Pressable>
      <Pressable onPress={() => Linking.openURL(moviePageUrl(movie))} style={{ paddingVertical: 7 }}><Text style={{ color: colors.blue, fontSize: 12, fontWeight: '800' }}>View authorized page</Text></Pressable>
    </View>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { toggleStation, toggleMovie, isStationSaved, isMovieSaved, recentlyPlayed, stations:savedStations } = usePreferences();
  const { playStation } = useRadioPlayer();
  const [search, setSearch] = useState('');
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

  const submitSearch = () => { if (search.trim()) router.push({ pathname: '/search', params: { q: search.trim() } }); };
  const columns = width >= 1100 ? 4 : 2;
  const cardWidth = columns === 4 ? '24%' : '48%';

  return (
    <AppShell>
      <View style={{ borderRadius: 30, padding: width >= 700 ? 34 : 24, minHeight: 295, overflow: 'hidden', backgroundColor: '#1B3548', borderWidth: 1, borderColor: '#356078', marginBottom: 30 }}>
        <View style={{ position: 'absolute', right: -25, top: -52, width: 300, height: 300, borderRadius: 150, backgroundColor: '#23546A', opacity: 0.5 }} />
        <View style={{ position: 'absolute', right: 105, top: 72, width: 145, height: 145, borderRadius: 80, backgroundColor: '#2C5260', opacity: 0.7 }} />
        <View style={{ position: 'absolute', right: 36, top: 63, width: 105, height: 105, borderRadius: 25, backgroundColor: colors.yellow, transform: [{ rotate: '16deg' }], alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.ink, fontSize: 42, fontWeight: '900' }}>▶</Text></View>
        <View style={{ maxWidth: 680 }}>
          <Text style={{ color: colors.yellow, fontSize: 12, letterSpacing: 1.7, fontWeight: '900', marginBottom: 12 }}>A WORLD OF FREE ENTERTAINMENT</Text>
          <Text style={{ color: colors.white, fontSize: width >= 700 ? 46 : 35, fontWeight: '900', lineHeight: width >= 700 ? 52 : 40, letterSpacing: -1.4 }}>Find your next{ '\n' }favorite sound or story.</Text>
          <Text style={{ color: '#CBD7E3', fontSize: 15, lineHeight: 23, marginTop: 12, maxWidth: 500 }}>Explore radio from around the globe, official live broadcasts, and films with public-domain rights information.</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <Pressable onPress={() => router.push('/radio')} style={{ borderRadius: 14, backgroundColor: colors.yellow, paddingHorizontal: 17, paddingVertical: 12 }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Listen to radio</Text></Pressable>
            <Pressable onPress={() => router.push('/explore')} style={{ borderRadius: 14, borderWidth: 1, borderColor: '#7892A8', paddingHorizontal: 17, paddingVertical: 12 }}><Text style={{ color: colors.white, fontWeight: '800' }}>Explore the world</Text></Pressable>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24, borderRadius: 16, paddingHorizontal: 14, height: 48, backgroundColor: '#101B27', borderWidth: 1, borderColor: '#496176', maxWidth: 650 }}>
          <Text style={{ color: colors.blue, fontSize: 20 }}>⌕</Text>
          <TextInput value={search} onChangeText={setSearch} onSubmitEditing={submitSearch} placeholder="Search stations, movies, languages, places…" placeholderTextColor="#90A0B2" style={{ flex: 1, color: colors.white, fontSize: 14 }} returnKeyType="search" />
          <Pressable onPress={submitSearch} accessibilityLabel="Search FreeView"><Text style={{ color: colors.yellow, fontWeight: '900' }}>Search</Text></Pressable>
        </View>
      </View>

      <PageHeader eyebrow="Pick your mood" title="Your world, one tap away" description="Choose how you want to discover entertainment." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 32 }}>
        {categories.map((category, index) => (
          <Pressable key={category.title} onPress={() => router.push(category.route as never)} style={({ pressed }) => ({ width: cardWidth as never, minHeight: 128, borderRadius: 20, padding: 17, backgroundColor: index % 2 ? '#182638' : '#172537', borderWidth: 1, borderColor: '#293C52', transform: [{ scale: pressed ? 0.985 : 1 }], ...shadow })}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: `${category.color}1F`, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}><Text style={{ color: category.color, fontSize: 20, fontWeight: '900' }}>{category.icon}</Text></View>
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 15 }}>{category.title}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }}>{category.note}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{padding:18,borderRadius:20,backgroundColor:'#122639',borderWidth:1,borderColor:'#31516B',marginBottom:24}}>
        <Text style={{color:colors.white,fontSize:20,fontWeight:'900',marginBottom:5}}>Your radio dial</Text>
        <Text style={{color:colors.muted,fontSize:13,marginBottom:12}}>Find broadcasts by type, then select a country or area.</Text>
        <RadioBandPicker value="all" compact onChange={band=>router.push({pathname:'/radio',params:{band}})}/>
      </View>
      {recentlyPlayed.length?<><Text style={{color:colors.white,fontSize:22,fontWeight:'900',marginBottom:12}}>Recently played</Text><View style={{gap:8,marginBottom:22}}>{recentlyPlayed.slice(0,3).map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View></>:null}
      {savedStations.length?<><Text style={{color:colors.white,fontSize:22,fontWeight:'900',marginBottom:12}}>Your favorite stations</Text><View style={{gap:8,marginBottom:22}}>{savedStations.slice(0,3).map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved onSave={()=>toggleStation(station)}/>)}</View></>:null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
        <View><Text style={{ color: colors.white, fontSize: 22, fontWeight: '900' }}>Popular radio</Text><Text style={{ color: colors.muted, fontSize: 13, marginTop: 3 }}>Real stations from the Radio Browser directory</Text></View>
        <Link href="/radio" asChild><Pressable><Text style={{ color: colors.blue, fontWeight: '900' }}>Browse all</Text></Pressable></Link>
      </View>
      <View style={{gap:8,marginBottom:18}}>{official.map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View>
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 20 }} /> : null}
      {loadError && !stations.length ? <Text style={{ color: colors.muted, marginVertical: 12 }}>The live directory could not be reached. Try again in a moment.</Text> : null}
      <View style={{ gap: 10, marginBottom: 34 }}>{stations.map((station) => <StationCard key={station.stationuuid} station={station} onPlay={() => playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={() => toggleStation(station)} />)}</View>

      <View style={{ marginBottom: 12 }}><Text style={{ color: colors.white, fontSize: 22, fontWeight: '900' }}>Films with clear rights metadata</Text><Text style={{ color: colors.muted, fontSize: 13, marginTop: 3 }}>Only Internet Archive items whose listed license identifies public-domain use.</Text></View>
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 20 }} /> : null}
      {movies.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 }}>{movies.map((movie) => <MovieTile key={movie.identifier} movie={movie} saved={isMovieSaved(movie.identifier)} onSave={() => toggleMovie(movie)} />)}</View> : !loading ? <Text style={{ color: colors.muted, marginBottom: 24 }}>{loadError ? 'The movie catalog could not be reached right now.' : 'No public-domain films matched this catalog request.'}</Text> : null}
    </AppShell>
  );
}
