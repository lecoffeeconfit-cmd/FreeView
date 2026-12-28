import React from 'react';
import {Text,Pressable,View} from 'react-native';
import {useRadioPlayer} from '../state/RadioPlayerContext';
import {colors} from '../theme';

export function RadioControls(){
  const {currentStation,volume,setVolume,sleepUntil,setSleepTimer,startupMs,bufferingCount}=useRadioPlayer();
  if(!currentStation)return null;
  const chip=(label:string,action:()=>void,active=false)=><Pressable key={label} accessibilityRole="button" onPress={action} style={{paddingHorizontal:13,paddingVertical:9,borderRadius:11,backgroundColor:colors.panelRaised,borderWidth:1,borderColor:active?colors.blue:colors.line}}><Text style={{color:active?colors.blue:colors.white,fontWeight:'800'}}>{label}</Text></Pressable>;
  return <View style={{padding:15,backgroundColor:colors.panel,borderRadius:16,borderWidth:1,borderColor:colors.line,marginBottom:16,gap:10}}>
    <Text style={{color:colors.white,fontWeight:'900'}}>Player controls · {currentStation.name}</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8}}>
      <Text style={{color:colors.muted}}>Volume {Math.round(volume*100)}%</Text>
      {chip('−',()=>setVolume(volume-.1))}{chip('+',()=>setVolume(volume+.1))}{chip(volume===0?'Unmute':'Mute',()=>setVolume(volume===0?1:0))}
    </View>
    <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8}}>
      <Text style={{color:colors.muted}}>Sleep timer</Text>
      {[15,30,60].map(m=>chip(m+' min',()=>setSleepTimer(m)))}
      {chip('Off',()=>setSleepTimer(0),!sleepUntil)}
    </View>
    {sleepUntil?<Text style={{color:colors.blue}}>Stops at {new Date(sleepUntil).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})} while FreeView is running.</Text>:null}
    <Text style={{color:colors.muted,fontSize:12}}>Reported bitrate: {currentStation.bitrate?currentStation.bitrate+' kbps':'Not listed'}{startupMs!=null?' · Startup '+(startupMs/1000).toFixed(1)+'s · Buffering events '+(bufferingCount||0):''}. Bitrate is stream metadata, not measured internet speed.</Text>
  </View>
}
