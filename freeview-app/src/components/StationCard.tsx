import React from 'react';
import { useRouter } from 'expo-router';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import type { RadioStation } from '../types';
import {stationBands,stationFrequency,bandLabel} from '../services/radioBands';
import {isHttpUrl} from '../services/urls';
import { colors } from '../theme';
import { MediaIcon } from './MediaIcon';

export function StationCard({ station, onPlay, saved, onSave }: { station: RadioStation; onPlay: () => void; saved: boolean; onSave: () => void }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 430;
  const bands=stationBands(station),frequency=stationFrequency(station);
  return (
    <View style={{ width: '100%', minHeight: 96, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: compact ? 9 : 11, padding: compact ? 10 : 12, borderRadius: 15, borderWidth: 1, borderColor: '#363C3F', backgroundColor: '#1C1F22' }}>
      {isHttpUrl(station.favicon) ? <Image source={{ uri: station.favicon }} style={{ width: compact ? 46 : 56, height: compact ? 46 : 56, borderRadius: 10, backgroundColor: '#25292C' }} /> : <View style={{ width: compact ? 46 : 56, height: compact ? 46 : 56, borderRadius: 10, backgroundColor: '#25292C', alignItems: 'center', justifyContent: 'center' }}><MediaIcon name="radio" color={colors.accent} size={25}/></View>}
      <View style={{ flex: 1, minWidth: compact ? 135 : 190 }}>
        <Pressable onPress={() => router.push({ pathname: '/station/[uuid]', params: { uuid: station.stationuuid } })} accessibilityLabel={`Open details for ${station.name}`}>
          <Text numberOfLines={2} style={{ color: colors.white, fontSize: 15, lineHeight: 19, fontWeight: '800' }}>{station.name}</Text>
        </Pressable>
        <Text numberOfLines={2} style={{ color: colors.muted, fontSize: 12, lineHeight: 16, marginTop: 4 }}>{[station.country, station.state, station.city, station.language?.split(',')[0], station.codec,station.bitrate?station.bitrate+" kbps":null].filter(Boolean).join(' · ') || 'Internet radio'}</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:5,marginTop:5}}>
          {bands.map(b=><View key={b} style={{paddingHorizontal:7,paddingVertical:3,borderRadius:7,backgroundColor:colors.tint}}><Text style={{color:colors.accent,fontSize:10,fontWeight:'800'}}>{bandLabel(b)}</Text></View>)}
          {frequency?<Text style={{color:colors.muted,fontSize:10,paddingVertical:3}}>{frequency}</Text>:null}
          {station.source==='official'?<Text style={{color:colors.green,fontSize:10,paddingVertical:3}}>Official source</Text>:null}
          {station.externalOnly?<Text style={{color:colors.yellow,fontSize:10,paddingVertical:3}}>Opens broadcaster ↗</Text>:null}
        </View>
        <Text numberOfLines={2} style={{ color: '#A9B3B6', fontSize: 11, lineHeight: 15, marginTop: 3 }}>{station.tags?.split(',').slice(0, 3).join(' · ') || 'Live stream'}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto' }}>
        <Pressable onPress={onSave} accessibilityLabel={saved ? 'Remove favorite station' : 'Save favorite station'} hitSlop={5} style={{ width: 38, height: 40, alignItems: 'center', justifyContent: 'center' }}><MediaIcon name={saved?'bookmarkFilled':'bookmark'} color={saved?colors.favorite:colors.muted} size={21}/></Pressable>
        <Pressable onPress={onPlay} accessibilityLabel={station.externalOnly?`Open ${station.name} broadcaster`:`Play ${station.name}`} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yellow }}><MediaIcon name={station.externalOnly?'arrow':'play'} color={colors.ink} size={21}/></Pressable>
      </View>
    </View>
  );
}
