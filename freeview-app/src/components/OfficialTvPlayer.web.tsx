import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import type { TvProvider } from '../services/providers';
import { colors } from '../theme';

export function OfficialTvPlayer({ provider }: { provider: TvProvider }) {
  return (
    <View style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#0B1110', borderWidth: 1, borderColor: colors.line }}>
      {provider.embedUrl ? (
        <iframe
          title={provider.name + ' official live stream'}
          src={provider.embedUrl}
          style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', border: 0, backgroundColor: '#050706' }}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
      ) : (
        <View style={{ aspectRatio: '16 / 9', minHeight: 220, alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: colors.panelRaised }}>
          <Text style={{ color: colors.white, fontWeight: '800', textAlign: 'center' }}>This broadcaster only supports playback on its own site.</Text>
        </View>
      )}
      <View style={{ paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Text style={{ color: colors.muted, fontSize: 12, flex: 1 }}>Official stream · access may depend on your location</Text>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(provider.href)} style={{ minHeight: 38, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 19, backgroundColor: colors.panelRaised }}>
          <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '800' }}>Open broadcaster ↗</Text>
        </Pressable>
      </View>
    </View>
  );
}
