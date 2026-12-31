import React, { useState } from 'react';
import { Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SignalGlobe } from './SignalGlobe';
import { WORLD_COUNTRIES } from '../data/worldCatalog';
import { colors } from '../theme';
import { MediaIcon } from './MediaIcon';
import type { Country } from '../types';

// Geographic reference points, not claims of stream availability.
const featuredCodes = new Set(['US','CA','MX','CO','BR','AR','GB','FR','NO','ES','DE','EG','NG','ZA','KE','TR','SA','IN','PK','JP','CN','KR','TH','SG','ID','AU','NZ','PH','CL','PE']);
const featuredCountries: Country[] = WORLD_COUNTRIES.filter(c => featuredCodes.has(c.code)).map(c => ({ name: c.name, iso_3166_1: c.code, stationcount: 0 }));

export function HomeHero() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const wideShell = width >= 980;
  const contentWidth = Math.min(1440, width - (wideShell ? 216 : 0)) - (wideShell ? 56 : 32);
  const horizontal = contentWidth >= 700;
  const padding = horizontal ? 25 : 20;
  const globeSize = horizontal ? Math.min(310, Math.floor(contentWidth * .42)) : Math.max(150, Math.min(260, contentWidth - padding * 2));
  const explore = () => router.push('/explore');
  const submit = () => { if (search.trim()) router.push({ pathname: '/search', params: { q: search.trim() } }); };

  return <View style={{backgroundColor:colors.sapphirePanel,borderWidth:1,borderColor:colors.sapphireLine,borderRadius:23,padding,marginBottom:29,overflow:'hidden'}}>
    <View pointerEvents="none" style={{position:'absolute',right:-145,top:-220,width:565,height:565,borderRadius:300,backgroundColor:'#3268A7',opacity:.23}}/>
    <View style={{flexDirection:horizontal?'row':'column',alignItems:horizontal?'center':'stretch',gap:horizontal?18:6}}>
      <View style={{flex:horizontal?1:undefined,minWidth:0}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:7,marginBottom:14}}><View style={{width:7,height:7,borderRadius:4,backgroundColor:colors.accent}}/><Text style={{color:colors.accent,fontSize:11,fontWeight:'800',letterSpacing:1.3}}>FREE ENTERTAINMENT · WORLDWIDE</Text></View>
        <Text accessibilityRole="header" style={{color:colors.white,fontSize:horizontal?48:34,lineHeight:horizontal?52:39,fontWeight:'800',letterSpacing:-1.8}}>The world is{ '\n' }<Text style={{color:colors.accent}}>on your screen.</Text></Text>
        <Text style={{color:'#CFD9E9',marginTop:14,fontSize:15,lineHeight:23,maxWidth:450}}>Tune into AM, FM and internet radio. Discover official live TV, news and free public-domain movies from around the globe.</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:9,marginTop:20}}>
          <Pressable accessibilityRole="button" onPress={explore} style={({pressed})=>({backgroundColor:colors.accent,borderRadius:24,minHeight:47,paddingHorizontal:17,flexDirection:'row',alignItems:'center',gap:8,opacity:pressed?.8:1})}><MediaIcon name="globe" color={colors.ink} size={21}/><Text style={{color:colors.ink,fontWeight:'800',fontSize:14}}>Explore the world</Text><MediaIcon name="arrow" color={colors.ink} size={15}/></Pressable>
          <Pressable accessibilityRole="button" onPress={()=>router.push('/radio')} style={({pressed})=>({backgroundColor:pressed?'#2B4563':colors.tint,borderWidth:1,borderColor:colors.tintLine,borderRadius:24,minHeight:47,paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:8})}><MediaIcon name="play" color={colors.accent} size={18}/><Text style={{color:colors.white,fontSize:14,fontWeight:'800'}}>Listen to radio</Text></Pressable>
          <Pressable accessibilityRole="link" onPress={()=>router.push('/live-tv')} style={{minHeight:42,flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:7}}><MediaIcon name="tv" color={colors.blue} size={18}/><Text style={{color:colors.blue,fontSize:13,fontWeight:'800'}}>Watch TV</Text></Pressable>
        </View>
      </View>
      <View style={{width:horizontal?globeSize:'100%',alignItems:'center',justifyContent:'center',alignSelf:'center'}}>
        <SignalGlobe presentation="hero" countries={featuredCountries} diameter={globeSize} onOpen={explore} onSelect={country=>router.push({pathname:'/country/[code]',params:{code:country.iso_3166_1}})}/>
        <Pressable accessibilityRole="link" onPress={explore} style={{paddingVertical:7,paddingHorizontal:8,minHeight:32,justifyContent:'center'}}><Text style={{color:colors.accent,fontSize:12,textAlign:'center',fontWeight:'700'}}>Explore {WORLD_COUNTRIES.length} countries &amp; territories ›</Text></Pressable>
      </View>
    </View>
    <View style={{flexDirection:'row',alignItems:'center',gap:10,marginTop:horizontal?15:12,borderRadius:24,paddingHorizontal:15,minHeight:48,backgroundColor:'#111A29',borderWidth:1,borderColor:'#34485F'}}>
      <MediaIcon name="search" color={colors.accent} size={20}/>
      <TextInput accessibilityLabel="Search FreeView" value={search} onChangeText={setSearch} onSubmitEditing={submit} placeholder="Search stations, movies, languages, places…" placeholderTextColor={colors.muted} style={{flex:1,minWidth:0,color:colors.white,fontSize:14,paddingVertical:10}} returnKeyType="search"/>
      <Pressable onPress={submit} accessibilityRole="button" accessibilityLabel="Search FreeView" style={{minHeight:44,justifyContent:'center'}}><Text style={{color:colors.accent,fontWeight:'800'}}>Search</Text></Pressable>
    </View>
  </View>;
}
