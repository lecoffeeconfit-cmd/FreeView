import React from 'react';
import { Text, View } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { colors } from '../src/theme';

const section = { color: colors.white, fontSize: 17, fontWeight: '900' as const, marginTop: 22, marginBottom: 7 };
const body = { color: colors.muted, fontSize: 14, lineHeight: 22 };

export default function PrivacyPage() {
  return <AppShell><PageHeader eyebrow="Privacy" title="Your data stays yours" description="This first release keeps discovery open and uses only the data needed for favorites and optional sync." />
    <View style={{ maxWidth: 820, paddingBottom: 28 }}>
      <Text style={section}>Guest use</Text><Text style={body}>Favorites, saved countries, and recent radio stations are stored on this device through the app's local storage. They are not sent to FreeView while you use guest mode. Clearing app or browser storage removes those items.</Text>
      <Text style={section}>Catalog searches and playback</Text><Text style={body}>Radio searches are sent to the Radio Browser directory. Movie searches are sent to the Internet Archive search API. When you play radio or open a TV or movie provider, your device connects to that station or provider directly. Those services may receive your IP address and requests under their own privacy policies.</Text>
      <Text style={section}>Live captions</Text><Text style={body}>On compatible desktop browsers, you can explicitly share a browser tab’s audio and run browser-provided on-device speech recognition and translation. FreeView does not upload or save the audio or transcript. Your browser may download language models when you request them. You can stop sharing at any time.</Text>
      <Text style={section}>Optional accounts</Text><Text style={body}>Account sync is disabled until a dedicated FreeView Supabase project is configured. If enabled, Supabase processes account details and saved items under its service terms and the FreeView database policies. The client uses only a public/publishable key; no service-role credential belongs in this app.</Text>
      <Text style={section}>Analytics and tracking</Text><Text style={body}>This initial release does not include advertising trackers or behavioral analytics. Search terms are sent only to the public catalogs needed to return results.</Text>
      <Text style={section}>Deletion and contact</Text><Text style={body}>Local data can be cleared from the browser or app settings. Account deletion is available in Settings when the dedicated backend and deletion function are configured. A verified support contact is still required before public launch. This draft describes the current build and must be reviewed before public launch.</Text>
      <Text style={{ ...body, marginTop: 20, color: colors.blue }}>Last updated: December 28, 2026</Text>
    </View>
  </AppShell>;
}
