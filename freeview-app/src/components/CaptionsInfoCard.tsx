import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { colors } from '../theme';

export function CaptionsInfoCard({ sourceName, sourceLanguage, sourceUrl }: { sourceName: string; sourceLanguage?: string; sourceUrl?: string }) {
  return (
    <View style={{ borderRadius: 18, padding: 16, marginTop: 16, backgroundColor: '#182839', borderWidth: 1, borderColor: '#36536A' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#203C4E' }}><Text style={{ color: colors.blue, fontSize: 16, fontWeight: '900' }}>CC</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>Captions & languages</Text>
          <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{sourceLanguage ? `Listed station language: ${sourceLanguage}` : sourceName}</Text>
        </View>
      </View>
      <Text style={{ color: '#CBD6E2', fontSize: 14, lineHeight: 21, marginTop: 12 }}>
        Turn on captions or translated subtitles in the broadcaster’s player when it offers them. FreeView receives a station or provider link, not its caption track, so it cannot generate or translate live speech from this outside stream.
      </Text>
      {sourceUrl ? <Pressable onPress={() => Linking.openURL(sourceUrl)} style={{ alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 12, backgroundColor: '#233B50' }}><Text style={{ color: colors.blue, fontSize: 12, fontWeight: '900' }}>Open station site</Text></Pressable> : null}
    </View>
  );
}
