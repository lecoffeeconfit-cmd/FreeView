import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Country, RadioStation } from '../types';
import { colors } from '../theme';

export type GlobeProps = {
  countries: Country[];
  selectedCode?: string;
  onSelect: (country: Country) => void;
  diameter: number;
  stations?: RadioStation[];
  onStation?: (station: RadioStation) => void;
  activeStation?: RadioStation | null;
};

// Native platforms retain accessible geographic browsing until a native globe renderer is added.
export function SignalGlobe({ countries, selectedCode, onSelect }: GlobeProps) {
  const selected = countries.findIndex(c => c.iso_3166_1 === selectedCode);
  const move = (delta: number) => {
    if (countries.length) onSelect(countries[(Math.max(0, selected) + delta + countries.length) % countries.length]);
  };
  return <View style={{ alignItems: 'center', gap: 14, padding: 18 }}>
    <Text style={{ fontSize: 65 }}>🌐</Text>
    <Text style={{ color: colors.white, fontWeight: '800', fontSize: 19 }}>{countries[selected]?.name || 'Explore the world'}</Text>
    <View style={{ flexDirection: 'row', gap: 20 }}>
      <Pressable onPress={() => move(-1)}><Text style={{ color: colors.blue, fontSize: 16 }}>Previous country</Text></Pressable>
      <Pressable onPress={() => move(1)}><Text style={{ color: colors.blue, fontSize: 16 }}>Next country</Text></Pressable>
    </View>
    <Text style={{ color: colors.muted }}>Use the country directory below to explore all locations.</Text>
  </View>;
}
