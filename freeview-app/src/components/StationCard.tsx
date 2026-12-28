import React from 'react';
import { useRouter } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import type { RadioStation } from '../types';
import { colors } from '../theme';

export function StationCard({ station, onPlay, saved, onSave }: { station: RadioStation; onPlay: () => void; saved: boolean; onSave: () => void }) {
  const router = useRouter();
  return (
    <View style={{ minHeight: 102, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: '#2A3C52', backgroundColor: '#172334' }}>
      {station.favicon ? <Image source={{ uri: station.favicon }} style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: '#23344A' }} /> : <View style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: '#263D55', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.blue, fontSize: 23 }}>◖</Text></View>}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Pressable onPress={() => router.push({ pathname: '/station/[uuid]', params: { uuid: station.stationuuid } })} accessibilityLabel={`Open details for ${station.name}`}>
          <Text numberOfLines={1} style={{ color: colors.white, fontSize: 14, fontWeight: '900' }}>{station.name}</Text>
        </Pressable>
        <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{[station.country, station.language?.split(',')[0], station.codec].filter(Boolean).join(' · ') || 'Internet radio'}</Text>
        <Text numberOfLines={1} style={{ color: '#77899F', fontSize: 11, marginTop: 3 }}>{station.tags?.split(',').slice(0, 3).join(' · ') || 'Live stream'}</Text>
      </View>
      <Pressable onPress={onSave} accessibilityLabel={saved ? 'Remove favorite station' : 'Save favorite station'} style={{ padding: 8 }}><Text style={{ color: saved ? colors.yellow : colors.muted, fontSize: 18 }}>{saved ? '★' : '☆'}</Text></Pressable>
      <Pressable onPress={onPlay} accessibilityLabel={`Play ${station.name}`} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yellow }}><Text style={{ color: colors.ink, fontWeight: '900' }}>▶</Text></Pressable>
    </View>
  );
}
