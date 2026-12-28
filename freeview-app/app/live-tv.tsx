import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { colors, shadow } from '../src/theme';
import { tvProviders } from '../src/services/providers';

export default function LiveTvPage() {
  return (
    <AppShell>
      <PageHeader eyebrow="Official destinations" title="Live TV, with the rights in view" description="Start with verified broadcaster pages. FreeView links to the source website; it does not rebroadcast a channel or bypass location, sign-in, or ad requirements." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 22 }}>
        {tvProviders.map((provider, index) => (
          <View key={provider.name} style={{ width: '48%' as never, minWidth: 270, borderRadius: 22, padding: 20, backgroundColor: index === 0 ? '#152B3D' : '#20283A', borderWidth: 1, borderColor: '#30465C', ...shadow }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: `${provider.accent}20`, borderWidth: 1, borderColor: `${provider.accent}70`, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: provider.accent, fontSize: 21, fontWeight: '900' }}>{index === 0 ? '✦' : 'P'}</Text></View>
              <Text style={{ color: provider.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>{provider.badge}</Text>
            </View>
            <Text style={{ color: colors.white, fontSize: 22, fontWeight: '900' }}>{provider.name}</Text>
            <Text style={{ color: colors.blue, fontSize: 12, fontWeight: '800', marginTop: 5 }}>{provider.region}</Text>
            <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 14, minHeight: 63 }}>{provider.description}</Text>
            <Pressable onPress={() => Linking.openURL(provider.href)} style={{ marginTop: 18, minHeight: 44, borderRadius: 13, backgroundColor: provider.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Open official service</Text></Pressable>
          </View>
        ))}
      </View>
      <View style={{ borderRadius: 18, padding: 17, backgroundColor: '#192536', borderWidth: 1, borderColor: colors.line }}>
        <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>Why the catalog starts small</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 }}>A channel only appears here after its official viewing destination and access terms are checked. Local station feeds can be limited to their broadcast areas; international feeds may vary by country. We do not list unverified IPTV playlists.</Text>
      </View>
    </AppShell>
  );
}
