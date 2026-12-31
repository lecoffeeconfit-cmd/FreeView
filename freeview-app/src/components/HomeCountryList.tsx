import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { WORLD_COUNTRIES } from '../data/worldCatalog';
import { radioCountries } from '../services/radio';
import type { Country } from '../types';
import { colors } from '../theme';
import { MediaIcon } from './MediaIcon';

const fallbackCountries: Country[] = WORLD_COUNTRIES.map((country) => ({
  name: country.name,
  iso_3166_1: country.code,
  stationcount: 0,
  directoryAvailable: false,
}));

function flagFor(code: string) {
  return /^[A-Z]{2}$/i.test(code)
    ? String.fromCodePoint(...code.toUpperCase().split('').map((letter) => 127397 + letter.charCodeAt(0)))
    : '◎';
}

export function HomeCountryList() {
  const router = useRouter();
  const [countries, setCountries] = useState(fallbackCountries);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    radioCountries(250)
      .then((items) => { if (active) setCountries(items); })
      .catch(() => undefined)
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filteredCountries = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return countries;
    return countries.filter((country) => country.name.toLocaleLowerCase().includes(term) || country.iso_3166_1.toLowerCase().includes(term));
  }, [countries, query]);

  return <View style={{ padding: 16, marginBottom: 26, borderRadius: 20, backgroundColor: colors.sapphirePanel, borderWidth: 1, borderColor: colors.sapphireLine }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 13 }}>
      <View style={{ width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tint, borderWidth: 1, borderColor: colors.tintLine }}><MediaIcon name="globe" color={colors.accent} size={23} /></View>
      <View style={{ flex: 1, minWidth: 190 }}>
        <Text style={{ color: colors.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>EXPLORE THE WORLD</Text>
        <Text style={{ color: colors.white, fontSize: 19, fontWeight: '900', marginTop: 3 }}>Choose a country</Text>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 }}>Open its radio, local time and available media.</Text>
      </View>
      <Pressable onPress={() => router.push('/explore')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: colors.tint, borderWidth: 1, borderColor: colors.tintLine }}>
        <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '800' }}>Open globe</Text><MediaIcon name="arrow" color={colors.accent} size={14} />
      </Pressable>
    </View>

    <View style={{ height: 45, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, marginBottom: 10, borderRadius: 13, backgroundColor: colors.field, borderWidth: 1, borderColor: colors.line }}>
      <MediaIcon name="search" color={colors.accent} size={18} />
      <TextInput value={query} onChangeText={setQuery} placeholder="Find a country or code" placeholderTextColor={colors.muted} accessibilityLabel="Find a country" style={{ flex: 1, minWidth: 0, color: colors.white, fontSize: 13 }} />
      {loading ? <ActivityIndicator size="small" color={colors.accent} /> : null}
    </View>

    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator style={{ maxHeight: 322, borderRadius: 13 }} contentContainerStyle={{ gap: 6, paddingRight: 3 }} keyboardShouldPersistTaps="handled">
      {filteredCountries.map((country) => <Pressable
        key={country.iso_3166_1}
        onPress={() => router.push({ pathname: '/country/[code]', params: { code: country.iso_3166_1 } })}
        accessibilityRole="link"
        accessibilityLabel={`Open ${country.name}, ${country.stationcount} directory radio stations`}
        style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 12, backgroundColor: pressed ? '#21384A' : '#1B232E', borderWidth: 1, borderColor: pressed ? colors.accent : '#303E4E', borderLeftWidth: 3, borderLeftColor: pressed ? colors.accent : colors.tintLine })}
      >
        <Text style={{ width: 30, textAlign: 'center', fontSize: 21 }}>{flagFor(country.iso_3166_1)}</Text>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={2} style={{ color: colors.white, fontSize: 13, lineHeight: 17, fontWeight: '800' }}>{country.name}</Text>
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 10, marginTop: 2 }}>{country.directoryAvailable === false ? 'Radio listings count unavailable' : country.stationcount ? `${country.stationcount.toLocaleString()} radio listings` : 'No listings reported yet'}</Text>
        </View>
        <View style={{ minWidth: 26, alignItems: 'center', justifyContent: 'center' }}><MediaIcon name="arrow" color={colors.accent} size={16} /></View>
      </Pressable>)}
      {!filteredCountries.length ? <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 22 }}>No country matches that search.</Text> : null}
    </ScrollView>
    <Text style={{ color: colors.muted, fontSize: 10, marginTop: 9 }}>{filteredCountries.length} countries and territories · scroll to browse</Text>
  </View>;
}
