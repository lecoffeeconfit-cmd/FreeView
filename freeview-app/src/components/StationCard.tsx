import React from 'react';
import { useRouter } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import type { RadioStation } from '../types';
import {stationBands,stationFrequency,bandLabel} from '../services/radioBands';
import {isHttpUrl} from '../services/urls';
import { colors } from '../theme';

export function StationCard({ station, onPlay, saved, onSave }: { station: RadioStation; onPlay: () => void; saved: boolean; onSave: () => void }) {
  const router = useRouter();
  const bands=stationBands(station),frequency=stationFrequency(station);
  return (
    <View style={{ minHeight: 102, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: '#2A3C52', backgroundColor: '#172334' }}>
      {isHttpUrl(station.favicon) ? <Image source={{ uri: station.favicon }} style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: '#23344A' }} /> : <View style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: '#263D55', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.blue, fontSize: 23 }}>◖</Text></View>}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Pressable onPress={() => router.push({ pathname: '/station/[uuid]', params: { uuid: station.stationuuid } })} accessibilityLabel={`Open details for ${station.name}`}>
          <Text numberOfLines={1} style={{ color: colors.white, fontSize: 14, fontWeight: '900' }}>{station.name}</Text>
        </Pressable>
        <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{[station.country, station.state, station.city, station.language?.split(',')[0], station.codec,station.bitrate?station.bitrate+" kbps":null].filter(Boolean).join(' · ') || 'Internet radio'}</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:5,marginTop:5}}>
          {bands.map(b=><View key={b} style={{paddingHorizontal:7,paddingVertical:3,borderRadius:7,backgroundColor:'#20374D'}}><Text style={{color:colors.blue,fontSize:10,fontWeight:'900'}}>{bandLabel(b)}</Text></View>)}
          {frequency?<Text style={{color:colors.muted,fontSize:10,paddingVertical:3}}>{frequency}</Text>:null}
          {station.source==='official'?<Text style={{color:colors.green,fontSize:10,paddingVertical:3}}>Official source</Text>:null}
          {station.externalOnly?<Text style={{color:colors.yellow,fontSize:10,paddingVertical:3}}>Opens broadcaster ↗</Text>:null}
        </View>
        <Text numberOfLines={1} style={{ color: '#77899F', fontSize: 11, marginTop: 3 }}>{station.tags?.split(',').slice(0, 3).join(' · ') || 'Live stream'}</Text>
      </View>
      <Pressable onPress={onSave} accessibilityLabel={saved ? 'Remove favorite station' : 'Save favorite station'} style={{ padding: 8 }}><Text style={{ color: saved ? colors.yellow : colors.muted, fontSize: 18 }}>{saved ? '★' : '☆'}</Text></Pressable>
      <Pressable onPress={onPlay} accessibilityLabel={station.externalOnly?`Open ${station.name} broadcaster`:`Play ${station.name}`} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yellow }}><Text style={{ color: colors.ink, fontWeight: '900' }}>{station.externalOnly?'↗':'▶'}</Text></Pressable>
    </View>
  );
}
