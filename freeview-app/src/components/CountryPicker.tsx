import React, {useState} from 'react';
import {Pressable, Text, TextInput, View} from 'react-native';
import {WORLD_COUNTRIES} from '../data/worldCatalog';
import {colors} from '../theme';

export function CountryPicker({code,onChange}:{code:string;onChange:(code:string)=>void}) {
  const [open,setOpen]=useState(false), [query,setQuery]=useState('');
  const matched=WORLD_COUNTRIES.filter(c=>!query.trim()||c.name.toLowerCase().includes(query.toLowerCase())||c.code.toLowerCase()===query.toLowerCase()).slice(0,8);
  return <View style={{minWidth:180,flexGrow:1}}>
    <Pressable accessibilityRole="button" accessibilityLabel="Choose country" onPress={()=>setOpen(!open)} style={{minHeight:48,paddingHorizontal:14,paddingVertical:12,borderRadius:14,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel}}><Text style={{color:colors.white,fontWeight:'700'}}>{WORLD_COUNTRIES.find(c=>c.code===code)?.name||'All countries'} ▾</Text></Pressable>
    {open?<View style={{padding:10,backgroundColor:colors.panelRaised,borderRadius:12,marginTop:4}}>
      <TextInput value={query} onChangeText={setQuery} placeholder="Country name or code" placeholderTextColor="#A9B3B6" style={{color:colors.white,padding:8,borderBottomWidth:1,borderColor:colors.line}}/>
      <Pressable onPress={()=>{onChange('');setOpen(false);setQuery('')}} style={{padding:9}}><Text style={{color:colors.blue}}>All countries</Text></Pressable>
      {matched.map(c=><Pressable key={c.code} onPress={()=>{onChange(c.code);setOpen(false);setQuery('')}} style={{padding:9}}><Text style={{color:colors.white}}>{c.name} · {c.code}</Text></Pressable>)}
      {!matched.length?<Text style={{color:colors.muted,padding:8}}>No country found.</Text>:null}
    </View>:null}
  </View>
}
