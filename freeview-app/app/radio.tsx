import React, { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { CaptionsInfoCard } from '../src/components/CaptionsInfoCard';
import { StationCard } from '../src/components/StationCard';
import { colors } from '../src/theme';
import type { RadioStation } from '../src/types';
import { popularStations, searchStations } from '../src/services/radio';
import { usePreferences } from '../src/state/PreferencesContext';
import { useRadioPlayer } from '../src/state/RadioPlayerContext';

const genres = ['All', 'News', 'Jazz', 'Rock', 'Pop', 'Classical', 'Talk', 'K-pop', 'Electronic'];

export default function RadioPage() {
  const params = useLocalSearchParams<{ countrycode?: string; q?: string; tag?: string }>();
  const [query, setQuery] = useState(params.q || '');
  const [countryCode, setCountryCode] = useState(params.countrycode || '');
  const [tag, setTag] = useState(params.tag || 'All');
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toggleStation, isStationSaved } = usePreferences();
  const { playStation, currentStation, error: playbackError } = useRadioPlayer();

  const load = async (nextQuery = query, nextTag = tag, nextCode = countryCode) => {
    setLoading(true); setError('');
    try {
      const result = nextQuery.trim() || nextTag !== 'All' || nextCode
        ? await searchStations({ query: nextQuery, tag: nextTag === 'All' ? undefined : nextTag, countryCode: nextCode, limit: 30 })
        : await popularStations(30);
      setStations(result);
    } catch {
      setStations([]); setError('The radio directory is temporarily unavailable. Please try again.');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    const initialTag = genres.includes(params.tag || '') ? params.tag || 'All' : 'All';
    setTag(initialTag);
    load(params.q || '', initialTag, params.countrycode || '');
  }, [params.q, params.countrycode, params.tag]);

  const applySearch = () => load();
  return (
    <AppShell>
      <PageHeader eyebrow="Listen live" title="Radio around the world" description="Search real internet radio stations by name, country, or genre. Your favorites stay on this device when you browse as a guest." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <TextInput value={query} onChangeText={setQuery} onSubmitEditing={applySearch} placeholder="Station, city, or language" placeholderTextColor="#8290A2" style={{ flexGrow: 1, minWidth: 220, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, color: colors.white, paddingHorizontal: 14 }} returnKeyType="search" />
        <TextInput value={countryCode} onChangeText={(value) => setCountryCode(value.toUpperCase().slice(0, 2))} onSubmitEditing={applySearch} placeholder="Country code" placeholderTextColor="#8290A2" autoCapitalize="characters" maxLength={2} style={{ width: 125, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, color: colors.white, paddingHorizontal: 14 }} />
        <Pressable onPress={applySearch} style={{ height: 48, borderRadius: 14, backgroundColor: colors.yellow, paddingHorizontal: 20, justifyContent: 'center' }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Search</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {genres.map((genre) => <Pressable key={genre} onPress={() => { setTag(genre); load(query, genre, countryCode); }} style={{ borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8, borderWidth: 1, borderColor: tag === genre ? colors.blue : colors.line, backgroundColor: tag === genre ? '#1B3C50' : colors.panel }}><Text style={{ color: tag === genre ? colors.white : colors.muted, fontSize: 12, fontWeight: '800' }}>{genre}</Text></Pressable>)}
      </View>
      <View style={{ padding: 13, marginBottom: 18, borderRadius: 15, borderWidth: 1, borderColor: '#2B445A', backgroundColor: '#15283A' }}><Text style={{ color: '#BED2E1', fontSize: 12, lineHeight: 18 }}>Radio Browser is a community directory. Broadcasters and users submit stream links; availability, territory, and playback permissions depend on each station. FreeView opens the stream URL supplied by the directory.</Text></View>
      <CaptionsInfoCard sourceName="radio stream" />
      {currentStation ? <Text style={{ color: colors.green, fontSize: 12, fontWeight: '800', marginBottom: 10 }}>Now playing: {currentStation.name}</Text> : null}
      {playbackError ? <Text style={{ color: colors.coral, marginBottom: 12 }}>{playbackError}</Text> : null}
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 26 }} /> : null}
      {error ? <Text style={{ color: colors.coral, marginVertical: 16 }}>{error}</Text> : null}
      {!loading && !error && stations.length === 0 ? <Text style={{ color: colors.muted, marginVertical: 16 }}>No stations matched. Try a shorter search or another country code.</Text> : null}
      <View style={{ gap: 10, marginBottom: 20 }}>{stations.map((station) => <StationCard key={station.stationuuid} station={station} onPlay={() => playStation(station)} saved={isStationSaved(station.stationuuid)} onSave={() => toggleStation(station)} />)}</View>
    </AppShell>
  );
}
