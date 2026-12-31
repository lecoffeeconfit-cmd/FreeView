import React,{useEffect,useRef,useState} from 'react';
import {useLocalSearchParams} from 'expo-router';
import {ActivityIndicator,Pressable,Text,TextInput,View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AppShell,PageHeader} from '../src/components/AppShell';
import {CaptionsInfoCard} from '../src/components/CaptionsInfoCard';
import {StationCard} from '../src/components/StationCard';
import {RadioControls} from '../src/components/RadioControls';
import {CountryPicker} from '../src/components/CountryPicker';
import {RadioBandPicker} from '../src/components/RadioBandPicker';
import {colors} from '../src/theme';
import type {RadioStation} from '../src/types';
import {discoverRadio,officialRadioMatches} from '../src/services/radio';
import {BAND_OPTIONS,type BandFilter} from '../src/services/radioBands';
import {usePreferences} from '../src/state/PreferencesContext';
import {useRadioPlayer} from '../src/state/RadioPlayerContext';

const genres=['All','News','Jazz','Rock','Pop','Classical','Talk','K-pop','Electronic','Sports','Community','College','Country','Hip Hop'];
const pageSize=30;
const areaKey='freeview.preferred-radio-area.v1';
type Filters={query:string;country:string;region:string;language:string;genre:string;band:BandFilter};
const empty:Filters={query:'',country:'',region:'',language:'',genre:'All',band:'all'};
const field={height:46,borderRadius:13,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel,color:colors.white,paddingHorizontal:13} as const;
const chip={borderWidth:1,borderRadius:12,paddingHorizontal:12,paddingVertical:10,borderColor:colors.line,backgroundColor:colors.panel} as const;
const searchOptions=(f:Filters)=>({query:f.query,countryCode:f.country,state:f.region,language:f.language,tag:f.genre==='All'?undefined:f.genre,band:f.band});

export default function RadioPage(){
  const params=useLocalSearchParams<{countrycode?:string;q?:string;tag?:string;state?:string;language?:string;band?:string}>();
  const [filters,setFilters]=useState<Filters>(empty),[applied,setApplied]=useState<Filters>(empty);
  const [stations,setStations]=useState<RadioStation[]>([]),[loading,setLoading]=useState(true),[hasMore,setHasMore]=useState(false),[available,setAvailable]=useState(true);
  const [advanced,setAdvanced]=useState(false),[savedArea,setSavedArea]=useState<{country:string;region:string}|null>(null),[areaNotice,setAreaNotice]=useState('');
  const requestId=useRef(0),offset=useRef(0);
  const {toggleStation,isStationSaved}=usePreferences();
  const {playStation,currentStation,playing,loading:playerLoading,error:playbackError}=useRadioPlayer();
  const load=async(next:Filters,append=false)=>{
    const id=++requestId.current;
    const nextOffset=append?offset.current:0;
    if(!append){setApplied(next);setStations([]);setHasMore(false);}
    setLoading(true);setAvailable(true);
    try{
      const result=await discoverRadio({...searchOptions(next),limit:pageSize,offset:nextOffset});
      if(id!==requestId.current)return;
      offset.current=nextOffset+pageSize;
      setHasMore(result.hasMore);
      setAvailable(result.directoryAvailable);
      setStations(prev=>append?[...prev,...result.stations.filter(s=>!prev.some(p=>p.stationuuid===s.stationuuid))]:result.stations);
    }catch{if(id===requestId.current){setAvailable(false);setHasMore(false);}}
    finally{if(id===requestId.current)setLoading(false);}
  };
  useEffect(()=>{
    const initial:Filters={query:params.q||'',country:(params.countrycode||'').toUpperCase(),region:params.state||'',language:params.language||'',genre:genres.find(g=>g.toLowerCase()===(params.tag||'').toLowerCase())||'All',band:BAND_OPTIONS.find(b=>b.id===params.band)?.id||'all'};
    setFilters(initial);setAdvanced(Boolean(initial.region||initial.language));void load(initial);
    return()=>{requestId.current++};
  },[params.q,params.countrycode,params.tag,params.state,params.language,params.band]);
  useEffect(()=>{let alive=true;AsyncStorage.getItem(areaKey).then(v=>{if(!alive||!v)return;const a=JSON.parse(v);if(typeof a.country==='string'&&typeof a.region==='string')setSavedArea(a);}).catch(()=>{});return()=>{alive=false}},[]);
  const update=(next:Partial<Filters>,apply=false)=>{
    const value={...filters,...next};setFilters(value);if(apply)void load(value);
  };
  const saveArea=async()=>{
    if(!filters.country){setAreaNotice('Choose your country first.');return;}
    const area={country:filters.country,region:filters.region.trim()};
    try{await AsyncStorage.setItem(areaKey,JSON.stringify(area));setSavedArea(area);setAreaNotice('Your preferred area is saved on this device.');}
    catch{setAreaNotice('Could not save the area on this device.');}
  };
  const curated=officialRadioMatches(searchOptions(applied));
  // Avoid duplicate display of a broadcaster's official endpoint when the directory repeats it.
  const urls=new Set(curated.map(s=>s.url).filter(Boolean));
  const directory=stations.filter(s=>!urls.has(s.url_resolved||s.url));
  const group=BAND_OPTIONS.find(b=>b.id===applied.band);
  return <AppShell>
    <PageHeader eyebrow="Global signal" title="Tune in. Anywhere." description="Find local and international radio by broadcast type, language or location."/>
    <View style={{padding:17,borderRadius:22,backgroundColor:colors.tint,borderColor:'#363C3F',borderWidth:1,marginBottom:18}}>
      <Text style={{color:colors.blue,fontWeight:'900',fontSize:11,letterSpacing:1.1,marginBottom:8}}>CHOOSE YOUR BAND</Text>
      <RadioBandPicker value={filters.band} onChange={band=>update({band},true)}/>
      <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'flex-start',gap:9}}>
        <TextInput value={filters.query} onChangeText={query=>update({query})} onSubmitEditing={()=>load(filters)} placeholder="Station name or frequency" placeholderTextColor="#A9B3B6" style={{...field,flexGrow:2,minWidth:150}} returnKeyType="search"/>
        <CountryPicker code={filters.country} onChange={country=>update({country,region:''},true)}/>
        <Pressable accessibilityRole="button" onPress={()=>setAdvanced(!advanced)} style={{...chip,height:46,justifyContent:'center'}}><Text style={{color:colors.blue,fontWeight:'800'}}>{advanced?'Hide filters':'Area & language'}</Text></Pressable>
        <Pressable onPress={()=>load(filters)} style={{height:46,borderRadius:13,backgroundColor:colors.yellow,paddingHorizontal:18,justifyContent:'center'}}><Text style={{color:colors.ink,fontWeight:'900'}}>Search</Text></Pressable>
      </View>
      {advanced?<View style={{flexDirection:'row',flexWrap:'wrap',gap:9,marginTop:10}}>
        <TextInput value={filters.region} onChangeText={region=>update({region})} onSubmitEditing={()=>load(filters)} placeholder="State / province / region" placeholderTextColor="#A9B3B6" style={{...field,flexGrow:1,minWidth:140}}/>
        <TextInput value={filters.language} onChangeText={language=>update({language})} onSubmitEditing={()=>load(filters)} placeholder="Language" placeholderTextColor="#A9B3B6" style={{...field,flexGrow:1,minWidth:120}}/>
        <Pressable onPress={()=>load(filters)} style={chip}><Text style={{color:colors.blue,fontWeight:'800'}}>Apply</Text></Pressable>
        <Pressable onPress={saveArea} style={chip}><Text style={{color:colors.muted,fontWeight:'800'}}>Save my area</Text></Pressable>
      </View>:null}
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:12}}>
        {savedArea?<Pressable onPress={()=>update({...savedArea},true)} style={chip}><Text style={{color:colors.accent,fontWeight:'800'}}>My area · {savedArea.region||savedArea.country}</Text></Pressable>:null}
        <Pressable onPress={()=>{setFilters(empty);void load(empty);setAreaNotice('')}} style={chip}><Text style={{color:colors.muted,fontWeight:'800'}}>Reset filters</Text></Pressable>
      </View>
      {areaNotice?<Text style={{color:colors.green,fontSize:12,marginTop:8}}>{areaNotice}</Text>:null}
    </View>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:16}}>{genres.map(genre=><Pressable key={genre} onPress={()=>update({genre},true)} accessibilityState={{selected:filters.genre===genre}} style={{borderRadius:18,paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:filters.genre===genre?colors.blue:colors.line,backgroundColor:filters.genre===genre?colors.tint:colors.panel}}><Text style={{color:filters.genre===genre?colors.white:colors.muted,fontWeight:'800',fontSize:12}}>{genre}</Text></Pressable>)}</View>
    {applied.band==='satellite'?<View style={{padding:14,marginBottom:14,borderRadius:15,backgroundColor:colors.tint,borderWidth:1,borderColor:'#363C3F'}}><Text style={{color:colors.white,fontWeight:'800',marginBottom:5}}>Free satellite radio · official online listening</Text><Text style={{color:colors.muted,fontSize:12,lineHeight:18}}>These listings appear on subscription-free satellite services. Listen through the broadcaster's web page; satellite reception itself requires compatible hardware and coverage. Paid satellite services are not unlocked.</Text></View>:null}
    <RadioControls/>
    {currentStation?<Text style={{color:colors.accent,fontSize:12,fontWeight:'800',marginBottom:10}}>{playerLoading?'Connecting to':playing?'Now playing':'Selected'}: {currentStation.name}</Text>:null}
    {playbackError?<Text style={{color:colors.coral,marginBottom:12}}>{playbackError}</Text>:null}
    {curated.length?<View style={{marginBottom:20}}><Text style={{color:colors.white,fontSize:18,fontWeight:'900',marginBottom:5}}>Official listening destinations</Text><Text style={{color:colors.muted,fontSize:12,marginBottom:9}}>Broadcaster-published sources · available independently of the radio directory.</Text><View style={{gap:8}}>{curated.map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View></View>:null}
    {applied.band!=='satellite'?<><Text style={{color:colors.white,fontSize:18,fontWeight:'900',marginBottom:6}}>{group?.label||'Radio'} · community directory</Text><Text style={{color:colors.muted,fontSize:12,lineHeight:18,marginBottom:9}}>AM/FM classifications use reported names, tags and frequencies. Web playback depends on the station, territory and browser.</Text></>:null}
    {loading?<ActivityIndicator color={colors.blue} style={{padding:20}}/>:null}
    {!available?<View style={{padding:13,borderRadius:13,backgroundColor:colors.panel,marginBottom:14}}><Text style={{color:colors.muted,lineHeight:19}}>Live station listings are temporarily unavailable. Official destinations above remain available where listed.</Text><Pressable onPress={()=>load(applied)} style={{alignSelf:'flex-start',marginTop:8}}><Text style={{color:colors.blue,fontWeight:'900'}}>Try again</Text></Pressable></View>:null}
    {!loading&&available&&!directory.length&&!curated.length?<Text style={{color:colors.muted,marginVertical:18}}>{applied.band==='satellite'?'No reviewed free satellite listing matches these filters. Try all countries or choose another band.':'No matching stations were returned. Try another region or choose All radio.'}</Text>:null}
    <View style={{gap:9,marginBottom:20}}>{directory.map(station=><StationCard key={station.stationuuid} station={station} onPlay={()=>playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={()=>toggleStation(station)}/>)}</View>
    {hasMore&&!loading?<Pressable onPress={()=>load(applied,true)} style={{alignSelf:'center',backgroundColor:colors.panelRaised,borderRadius:14,padding:15,marginBottom:20}}><Text style={{color:colors.blue,fontWeight:'800'}}>Load more stations</Text></Pressable>:null}
    <CaptionsInfoCard sourceName="radio stream"/>
  </AppShell>;
}
