import React from 'react';
import {useRouter} from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';
import {isHttpUrl} from '../services/urls';
import { colors } from '../theme';

export function CaptionsInfoCard({ sourceName, sourceLanguage, sourceUrl }: { sourceName: string; sourceLanguage?: string; sourceUrl?: string }) {
  const router=useRouter();
  return (
    <View style={{ borderRadius: 18, padding: 16, marginTop: 16, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tint }}><Text style={{ color: colors.blue, fontSize: 16, fontWeight: '900' }}>CC</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>Captions & languages</Text>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{sourceLanguage ? `Listed station language: ${sourceLanguage}` : sourceName}</Text>
        </View>
      </View>
      <Text style={{ color: '#D3DBE4', fontSize: 14, lineHeight: 21, marginTop: 12 }}>
        Turn on the broadcaster's subtitles when available, or open FreeView’s live caption studio to caption spoken tab audio on a supported desktop browser.
      </Text>
      <Pressable onPress={()=>router.push('/captions')} style={{alignSelf:'flex-start',marginTop:12,paddingHorizontal:15,paddingVertical:11,borderRadius:12,backgroundColor:colors.yellow}}><Text style={{color:colors.ink,fontSize:13,fontWeight:'900'}}>Open live captions</Text></Pressable>
      {isHttpUrl(sourceUrl) ? <Pressable onPress={() => Linking.openURL(sourceUrl)} style={{ alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 12, backgroundColor: '#25292C' }}><Text style={{ color: colors.blue, fontSize: 12, fontWeight: '900' }}>Open station site</Text></Pressable> : null}
    </View>
  );
}
