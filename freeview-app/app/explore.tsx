import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { WorldClockPanel } from '../src/components/WorldClockPanel';
import { colors, shadow } from '../src/theme';
import type { Country } from '../src/types';
import { WORLD_COUNTRIES } from '../src/data/worldCatalog';
import { radioCountries } from '../src/services/radio';
import { usePreferences } from '../src/state/PreferencesContext';

const worldCountryByCode = new Map(WORLD_COUNTRIES.map((country) => [country.code, country] as const));

function flagFor(code: string) {
  if (!/^[A-Z]{2}$/i.test(code)) return '◎';
  return String.fromCodePoint(...code.toUpperCase().split('').map((letter) => 127397 + letter.charCodeAt(0)));
}

function Globe({ countries, selectedCode, onSelect, diameter }: {
  countries: Country[];
  selectedCode?: string;
  onSelect: (country: Country) => void;
  diameter: number;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1800, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse]);
  useEffect(() => {
    const animation = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 26000, useNativeDriver: true }));
    animation.start();
    return () => animation.stop();
  }, [rotation]);

  const selectedCenter = worldCountryByCode.get(selectedCode?.toUpperCase() || '');
  const centerLongitude = selectedCenter?.longitude ?? 0;
  const markers = countries.flatMap((country) => {
    const data = worldCountryByCode.get(country.iso_3166_1.toUpperCase());
    if (data?.latitude == null || data.longitude == null) return [];
    const latitude = data.latitude * Math.PI / 180;
    const longitude = (data.longitude - centerLongitude) * Math.PI / 180;
    const depth = Math.cos(latitude) * Math.cos(longitude);
    if (depth < -0.04) return [];
    const point = { x: 50 + Math.cos(latitude) * Math.sin(longitude) * 43, y: 50 - Math.sin(latitude) * 43 };
    return [{ country, point }];
  });
  return (
    <View style={{ width: diameter, height: diameter, alignSelf: 'center', marginVertical: 22 }}>
      <View style={{ position: 'absolute', left: '8%', top: '8%', width: '84%', height: '84%', borderRadius: diameter, borderWidth: 1, borderColor: '#4FC9F3', opacity: 0.18 }} />
      <View style={{ position: 'absolute', left: '2%', top: '2%', width: '96%', height: '96%', borderRadius: diameter, borderWidth: 1, borderColor: '#3B86A8', opacity: 0.3 }} />
      <View style={{ flex: 1, overflow: 'hidden', borderRadius: diameter, borderWidth: 2, borderColor: '#4A9FC1', backgroundColor: '#10283C', ...shadow }}>
        <View style={{ position: 'absolute', inset: 0, backgroundColor: '#183E53', opacity: 0.4 }} />
        {/* Latitude and longitude lines give the map a globe-like, readable frame. */}
        {['23%', '42%', '58%', '77%'].map((top) => <View key={top} style={{ position: 'absolute', left: '-5%', top, width: '110%', height: '16%', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#69B7D0', borderRadius: diameter, opacity: 0.23 }} />)}
        <View style={{ position: 'absolute', left: '25%', top: '-2%', width: '50%', height: '104%', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#69B7D0', borderRadius: diameter, opacity: 0.22 }} />
        <View style={{ position: 'absolute', left: '8%', top: '-2%', width: '84%', height: '104%', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#69B7D0', borderRadius: diameter, opacity: 0.17 }} />
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: '22%', top: '-2%', width: '56%', height: '104%', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#82E5FF', borderRadius: diameter, opacity: 0.23, transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }} />
        {/* Soft, simplified land shapes make the globe recognizable without fake channel markers. */}
        <View style={{ position: 'absolute', left: '13%', top: '23%', width: '27%', height: '19%', borderRadius: 44, backgroundColor: '#3A897E', transform: [{ rotate: '-25deg' }], opacity: 0.72 }} />
        <View style={{ position: 'absolute', left: '36%', top: '43%', width: '12%', height: '29%', borderRadius: 30, backgroundColor: '#438B78', transform: [{ rotate: '13deg' }], opacity: 0.72 }} />
        <View style={{ position: 'absolute', left: '49%', top: '30%', width: '10%', height: '14%', borderRadius: 28, backgroundColor: '#589B7D', transform: [{ rotate: '-20deg' }], opacity: 0.8 }} />
        <View style={{ position: 'absolute', left: '51%', top: '42%', width: '15%', height: '26%', borderRadius: 34, backgroundColor: '#4A947A', transform: [{ rotate: '-7deg' }], opacity: 0.78 }} />
        <View style={{ position: 'absolute', left: '58%', top: '25%', width: '31%', height: '28%', borderRadius: 48, backgroundColor: '#498E7B', transform: [{ rotate: '10deg' }], opacity: 0.76 }} />
        <View style={{ position: 'absolute', left: '77%', top: '62%', width: '13%', height: '11%', borderRadius: 30, backgroundColor: '#559579', transform: [{ rotate: '19deg' }], opacity: 0.78 }} />
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: '45%', top: '45%', width: '10%', height: '10%', borderRadius: diameter, borderWidth: 2, borderColor: colors.yellow, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.42] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.35] })] }} />
        {markers.map(({ country, point }) => {
          const selected = selectedCode === country.iso_3166_1;
          return <Pressable key={country.iso_3166_1} onPress={() => onSelect(country)} accessibilityRole="button" accessibilityLabel={`${country.name}, ${country.stationcount} radio directory stations`} hitSlop={8} style={({ pressed }) => ({ position: 'absolute', left: `${point.x}%`, top: `${point.y}%`, width: selected ? 14 : 8, height: selected ? 14 : 8, marginLeft: selected ? -7 : -4, marginTop: selected ? -7 : -4, borderRadius: 12, borderWidth: selected ? 2 : 1, borderColor: '#FFFFFF', backgroundColor: selected ? colors.yellow : colors.blue, opacity: pressed ? 1 : selected ? 1 : 0.8, transform: [{ scale: pressed ? 1.3 : 1 }], shadowColor: colors.blue, shadowOpacity: 0.85, shadowRadius: 8, elevation: 5 })} />;
        })}
        <View pointerEvents="none" style={{ position: 'absolute', right: 16, top: 16, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10, backgroundColor: '#0D1D2B', borderWidth: 1, borderColor: '#34566B' }}><Text style={{ color: colors.green, fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>DIRECTORY LIVE</Text></View>
      </View>
    </View>
  );
}

export default function ExplorePage() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [countries, setCountries] = useState<Country[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'globe' | 'list'>('globe');
  const [selected, setSelected] = useState<Country | null>(null);
  const [showAll, setShowAll] = useState(false);
  const { toggleCountry, isCountrySaved } = usePreferences();

  useEffect(() => {
    radioCountries(250).then((items) => {
      setCountries(items);
      setSelected(items.find((item) => item.iso_3166_1 === 'US') ?? items[0] ?? null);
    }).catch(() => setError('Country data is not available right now.')).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => countries.filter((country) => country.name.toLowerCase().includes(query.toLowerCase()) || country.iso_3166_1.toLowerCase().includes(query.toLowerCase())), [countries, query]);
  const visibleCountries = showAll ? filtered : filtered.slice(0, 48);
  const plottedCountries = countries.filter((country) => worldCountryByCode.get(country.iso_3166_1.toUpperCase())?.latitude != null);
  const diameter = Math.min(450, Math.max(270, width - (width < 980 ? 76 : 110)));

  const openCountry = (country: Country) => router.push({ pathname: '/country/[code]', params: { code: country.iso_3166_1.toUpperCase() } });
  const pickRandom = () => {
    if (!countries.length) return;
    const country = countries[Math.floor(Math.random() * countries.length)];
    setSelected(country);
  };

  return (
    <AppShell>
      <PageHeader eyebrow="Explore the globe" title="Where should we tune in?" description="Find radio by country, check official TV and news links where available, and see local broadcast times around the world." right={<Pressable onPress={pickRandom} style={{ backgroundColor: colors.yellow, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 12 }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Surprise me</Text></Pressable>} />
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
        {(['globe', 'list'] as const).map((item) => <Pressable key={item} onPress={() => setMode(item)} accessibilityRole="button" accessibilityState={{ selected: mode === item }} style={{ borderRadius: 13, paddingHorizontal: 15, paddingVertical: 10, borderWidth: 1, borderColor: mode === item ? colors.blue : colors.line, backgroundColor: mode === item ? '#19374A' : colors.panel }}><Text style={{ color: mode === item ? colors.white : colors.muted, fontWeight: '800', fontSize: 12 }}>{item === 'globe' ? '◉  Interactive globe' : '☷  Country list'}</Text></Pressable>)}
      </View>
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 28 }} /> : null}
      {error ? <Text style={{ color: colors.coral, marginVertical: 12 }}>{error}</Text> : null}
      {!loading && !error && mode === 'globe' ? (
        <View style={{ borderRadius: 24, padding: width < 600 ? 15 : 24, marginBottom: 22, backgroundColor: '#121F2E', borderWidth: 1, borderColor: '#2B4258', alignItems: 'center' }}>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View><Text style={{ color: colors.white, fontSize: 16, fontWeight: '900' }}>World media explorer</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>Radio listings and verified official TV/news links</Text></View>
            <View style={{ borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#173529', borderWidth: 1, borderColor: '#2A6C53' }}><Text style={{ color: colors.green, fontSize: 10, fontWeight: '900' }}>{plottedCountries.length} countries mapped</Text></View>
          </View>
          <Globe countries={plottedCountries} selectedCode={selected?.iso_3166_1} onSelect={setSelected} diameter={diameter} />
          {selected ? <View style={{ width: '100%', maxWidth: 540, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 17, backgroundColor: '#1A2B3D', borderWidth: 1, borderColor: '#354E67' }}>
            <Text style={{ fontSize: 30 }}>{flagFor(selected.iso_3166_1)}</Text>
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: colors.white, fontSize: 14, fontWeight: '900' }}>{selected.name}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{selected.stationcount.toLocaleString()} directory stations</Text></View>
            <Pressable onPress={() => openCountry(selected)} style={{ borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.yellow }}><Text style={{ color: colors.ink, fontSize: 11, fontWeight: '900' }}>Open profile</Text></Pressable>
          </View> : <Text style={{ color: colors.muted }}>Choose a marked country to open its profile.</Text>}
        </View>
      ) : null}
      {!loading && mode === 'globe' ? <WorldClockPanel countryCode={selected?.iso_3166_1} countryName={selected?.name} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
        <View><Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>{mode === 'globe' ? 'Browse all countries' : 'Country directory'}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>Every country is listed; radio station counts come from Radio Browser.</Text></View>
        {selected ? <Pressable onPress={() => toggleCountry(selected)}><Text style={{ color: isCountrySaved(selected.iso_3166_1) ? colors.yellow : colors.blue, fontSize: 12, fontWeight: '900' }}>{isCountrySaved(selected.iso_3166_1) ? '★ Saved' : '☆ Save place'}</Text></Pressable> : null}
      </View>
      <TextInput value={query} onChangeText={(value) => { setQuery(value); setShowAll(false); }} placeholder="Search a country or code" placeholderTextColor="#8290A2" accessibilityLabel="Search countries" style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, color: colors.white, paddingHorizontal: 14, marginBottom: 14 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 20 }}>
        {visibleCountries.map((country) => (
          <View key={country.iso_3166_1} style={{ width: width >= 1200 ? '31%' as never : width >= 700 ? '48%' as never : '100%' as never, minWidth: width >= 1200 ? 220 : undefined, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, backgroundColor: '#172435', borderWidth: 1, borderColor: '#293C51' }}>
            <Text style={{ fontSize: 23 }}>{flagFor(country.iso_3166_1)}</Text>
            <Pressable onPress={() => openCountry(country)} onLongPress={() => setSelected(country)} style={{ flex: 1 }} accessibilityLabel={`Open ${country.name} country profile`}>
              <Text numberOfLines={1} style={{ color: colors.white, fontSize: 13, fontWeight: '900' }}>{country.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{country.stationcount ? `${country.stationcount.toLocaleString()} radio directory stations` : 'No radio listings returned yet'}</Text>
            </Pressable>
            <Pressable onPress={() => { setSelected(country); if (mode === 'globe') openCountry(country); }} accessibilityLabel={`Open ${country.name} profile`} style={{ paddingHorizontal: 8, paddingVertical: 7 }}><Text style={{ color: colors.blue, fontSize: 11, fontWeight: '900' }}>Open</Text></Pressable>
            <Pressable onPress={() => toggleCountry(country)} accessibilityLabel={isCountrySaved(country.iso_3166_1) ? 'Remove country favorite' : 'Save country'} style={{ padding: 5 }}><Text style={{ color: isCountrySaved(country.iso_3166_1) ? colors.yellow : colors.muted }}>{isCountrySaved(country.iso_3166_1) ? '★' : '☆'}</Text></Pressable>
          </View>
        ))}
      </View>
      {!loading && !error && visibleCountries.length === 0 ? <Text style={{ color: colors.muted, marginTop: 16 }}>No matching countries found.</Text> : null}
      {!showAll && filtered.length > visibleCountries.length ? <Pressable onPress={() => setShowAll(true)} style={{ alignSelf: 'center', marginBottom: 18, paddingHorizontal: 17, paddingVertical: 11, borderRadius: 13, borderWidth: 1, borderColor: colors.line }}><Text style={{ color: colors.blue, fontWeight: '800' }}>Show all {filtered.length} countries</Text></Pressable> : null}
    </AppShell>
  );
}
