import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import type { TvProvider } from '../services/providers';
import { colors } from '../theme';

export function OfficialTvPlayer({ provider }: { provider: TvProvider }) {
  return (
    <View style={{ minHeight: 150, padding: 20, backgroundColor: colors.panelRaised, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: colors.white, fontWeight: '800', textAlign: 'center' }}>Watch on the broadcaster’s official service</Text>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(provider.href)} style={{ marginTop: 14, backgroundColor: colors.accent, minHeight: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center' }}>
        <Text style={{ color: colors.ink, fontWeight: '800' }}>Open {provider.name}</Text>
      </Pressable>
    </View>
  );
}
