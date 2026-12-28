import React from 'react';
import { Text, View } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { colors } from '../src/theme';

const section = { color: colors.white, fontSize: 17, fontWeight: '900' as const, marginTop: 22, marginBottom: 7 };
const body = { color: colors.muted, fontSize: 14, lineHeight: 22 };

export default function TermsPage() {
  return <AppShell><PageHeader eyebrow="Terms" title="How FreeView works" description="FreeView helps you discover public catalogs and official entertainment destinations." />
    <View style={{ maxWidth: 820, paddingBottom: 28 }}>
      <Text style={section}>Links, metadata, and streams</Text><Text style={body}>FreeView is a discovery interface. Radio stream information is community-submitted to Radio Browser. Movie listings are drawn from Internet Archive metadata. Television cards link to official broadcaster sites. FreeView does not host or retransmit video or radio media in this release.</Text>
      <Text style={section}>Provider terms and availability</Text><Text style={body}>Each broadcaster or station controls its service, availability, advertising, account requirements, territory restrictions, and playback rules. Please use the official provider destination and follow its terms. A public listing does not guarantee a stream will work or be available in every place.</Text>
      <Text style={section}>Rights information</Text><Text style={body}>Movie results are filtered using license metadata supplied for an Internet Archive item. That metadata is not a legal guarantee. Review the provider's item page and license before copying, sharing, or reusing any work. FreeView does not claim ownership of listed titles, station names, logos, or artwork.</Text>
      <Text style={section}>Service changes</Text><Text style={body}>Catalog entries can change or become unavailable. FreeView may remove links that are broken, unsafe, or no longer consistent with provider requirements.</Text>
      <Text style={section}>Contact and launch review</Text><Text style={body}>These terms are a launch draft. A verified FreeView support contact and legal review are required before a public launch.</Text>
      <Text style={{ ...body, marginTop: 20, color: colors.blue }}>Last updated: November 29, 2026</Text>
    </View>
  </AppShell>;
}
