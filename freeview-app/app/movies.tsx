import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { colors } from '../src/theme';
import { MediaIcon } from '../src/components/MediaIcon';
import type { FreeMovie } from '../src/types';
import { movieArtworkUrl, moviePageUrl, searchPublicDomainMovies } from '../src/services/movies';
import { usePreferences } from '../src/state/PreferencesContext';

function MovieCard({ movie, saved, onSave }: { movie: FreeMovie; saved: boolean; onSave: () => void }) {
  const router=useRouter();
  const { width } = useWindowDimensions();
  const contentWidth=Math.min(1440,width-(width>=980?216:0))-(width>=980?56:32);
  const columns=contentWidth>=940?4:contentWidth>=650?3:contentWidth>=380?2:1;
  const cardWidth=(contentWidth-12*(columns-1))/columns;
  return (
    <View style={{ width: cardWidth, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.panel, borderWidth: 1, borderColor: '#363C3F', marginBottom: 13 }}>
      <Image source={{ uri: movieArtworkUrl(movie) }} style={{ width: '100%', height: Math.min(270,cardWidth*1.15), backgroundColor: '#25292C' }} resizeMode="cover" />
      <View style={{ padding: 14 }}>
        <Text numberOfLines={2} style={{ color: colors.white, fontSize: 15, fontWeight: '900', minHeight: 38 }}>{movie.title}</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>{movie.year || 'Release year not listed'} · Internet Archive</Text>
        <Text numberOfLines={3} style={{ color: '#A9B3B6', fontSize: 12, lineHeight: 17, marginTop: 9 }}>{movie.description || 'Public-domain catalog item. Check the provider page for available formats and item details.'}</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          <Pressable onPress={() => router.push({pathname:'/movie',params:{id:movie.identifier}})} style={{ flex: 1, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent:'center', paddingVertical: 11, minHeight:44 }}><Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>Details & watch</Text></Pressable>
          <Pressable onPress={onSave} accessibilityLabel={saved ? 'Remove saved movie' : 'Save movie'} style={{ width: 42, borderRadius: 12, backgroundColor: '#25292C', alignItems: 'center', justifyContent: 'center' }}><MediaIcon name={saved?'bookmarkFilled':'bookmark'} color={saved?colors.favorite:colors.white} size={21}/></Pressable>
        </View>
      </View>
    </View>
  );
}

export default function MoviesPage() {
  const params=useLocalSearchParams<{q?:string}>();
  const [query, setQuery] = useState(params.q||'');
  const [genre,setGenre]=useState(''),[language,setLanguage]=useState(''),[year,setYear]=useState('');
  const [page,setPage]=useState(1),[hasMore,setHasMore]=useState(false);
  const seq=useRef(0);
  const [movies, setMovies] = useState<FreeMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toggleMovie, isMovieSaved } = usePreferences();

  const load = async (value = query, nextGenre=genre,nextLanguage=language,nextYear=year,nextPage=1) => {
    const id=++seq.current;setLoading(true);setError('');
    try {
      const results=await searchPublicDomainMovies(value,{genre:nextGenre,language:nextLanguage,year:nextYear,page:nextPage});
      if(id!==seq.current)return;
      setPage(nextPage);setHasMore(results.length===30);
      setMovies(list=>nextPage===1?results:[...list,...results.filter(m=>!list.some(p=>p.identifier===m.identifier))]);
    }
    catch {if(id===seq.current){setError('The Internet Archive catalog could not be reached. Please try again.');if(nextPage===1)setMovies([]);}}
    finally { if(id===seq.current)setLoading(false); }
  };
  useEffect(() => {setQuery(params.q||'');setGenre('');setLanguage('');setYear('');void load(params.q||'','','','');return()=>{seq.current++}; }, [params.q]);

  return (
    <AppShell>
      <PageHeader eyebrow="Watch with confidence" title="Free public-domain movies" description="Browse Internet Archive entries that explicitly list a public-domain license. FreeView links to each provider page instead of copying or re-streaming media." />
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:16}}>{[{name:'Pluto TV',url:'https://pluto.tv/us/watch/live-tv/'},{name:'Tubi',url:'https://tubitv.com/welcome'}].map(p=><Pressable key={p.name} onPress={()=>Linking.openURL(p.url)} style={{flexGrow:1,padding:15,borderRadius:15,backgroundColor:colors.panelRaised,borderWidth:1,borderColor:colors.line}}><Text style={{color:colors.white,fontWeight:'900'}}>{p.name}</Text><Text style={{color:colors.muted,fontSize:12,marginTop:4}}>Free with ads · regional access · official site ↗</Text></Pressable>)}</View>
      <View style={{ flexDirection: 'row', gap: 9, marginBottom: 14 }}>
        <TextInput value={query} onChangeText={setQuery} onSubmitEditing={() => load()} placeholder="Search titles" placeholderTextColor="#A9B3B6" style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, color: colors.white, paddingHorizontal: 14 }} returnKeyType="search" />
        <Pressable onPress={() => load()} style={{ height: 48, borderRadius: 14, backgroundColor: colors.yellow, paddingHorizontal: 20, justifyContent: 'center' }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Search</Text></Pressable>
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:12}}>{['','Comedy','Documentary','Animation','Drama','Classic','Science fiction'].map(g=><Pressable key={g} onPress={()=>{setGenre(g);void load(query,g)}} style={{padding:10,borderRadius:13,borderWidth:1,borderColor:genre===g?colors.blue:colors.line,backgroundColor:colors.panel}}><Text style={{color:genre===g?colors.blue:colors.muted,fontWeight:'800'}}>{g||'All genres'}</Text></Pressable>)}</View>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:12}}><TextInput value={language} onChangeText={setLanguage} onSubmitEditing={()=>load()} placeholder="Catalog language / code" placeholderTextColor="#A9B3B6" style={{flexGrow:1,minWidth:180,height:46,padding:12,borderRadius:12,borderWidth:1,borderColor:colors.line,color:colors.white,backgroundColor:colors.panel}}/><TextInput value={year} onChangeText={v=>setYear(v.replace(/[^0-9]/g,'').slice(0,4))} onSubmitEditing={()=>load()} placeholder="Release year" placeholderTextColor="#A9B3B6" keyboardType="numeric" style={{flexGrow:1,minWidth:110,height:46,padding:12,borderRadius:12,borderWidth:1,borderColor:colors.line,color:colors.white,backgroundColor:colors.panel}}/><Pressable onPress={()=>load()} style={{padding:14,borderRadius:12,backgroundColor:colors.panelRaised}}><Text style={{color:colors.blue,fontWeight:'800'}}>Apply filters</Text></Pressable></View>
      <View style={{ padding: 13, borderRadius: 15, backgroundColor: '#25292C', borderWidth: 1, borderColor: '#363C3F', marginBottom: 20 }}><Text style={{ color: '#D3DBD8', fontSize: 12, lineHeight: 18 }}>Internet Archive metadata is supplied by item contributors. We filter for a public-domain license field and open the official item page so you can review its details before viewing.</Text></View>
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 30 }} /> : null}
      {error ? <Text style={{ color: colors.coral, marginVertical: 12 }}>{error}</Text> : null}
      {!loading && !error && movies.length === 0 ? <Text style={{ color: colors.muted, marginVertical: 14 }}>No public-domain titles matched this search. Try another title.</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>{movies.map((movie) => <MovieCard key={movie.identifier} movie={movie} saved={isMovieSaved(movie.identifier)} onSave={() => toggleMovie(movie)} />)}</View>
      {hasMore&&!loading?<Pressable onPress={()=>void load(query,genre,language,year,page+1)} style={{alignSelf:"center",padding:14,borderRadius:14,backgroundColor:colors.panelRaised}}><Text style={{color:colors.blue,fontWeight:"800"}}>Load more movies</Text></Pressable>:null}
    </AppShell>
  );
}
