import React, { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Image, Linking, Text, View } from 'react-native';
import { AppShell, ActionButton, PageHeader } from '../src/components/AppShell';
import { colors } from '../src/theme';
import type { FreeMovie } from '../src/types';
import { movieArtworkUrl, moviePageUrl } from '../src/services/movies';
import { usePreferences } from '../src/state/PreferencesContext';

export default function MoviePage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [movie, setMovie] = useState<FreeMovie | null>(null);
  const [loading, setLoading] = useState(true);
  const { toggleMovie, isMovieSaved } = usePreferences();
  useEffect(() => {
    if (!id) { setLoading(false); return; }
    fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`)
      .then((response) => { if (!response.ok) throw new Error('No item'); return response.json(); })
      .then((body) => {
        const metadata = body.metadata || {};
        const rights = String(metadata.licenseurl || '').toLowerCase();
        setMovie(rights.includes('publicdomain') ? { identifier: id, title: metadata.title || id, year: metadata.year || metadata.date, description: metadata.description, language: metadata.language, licenseurl: metadata.licenseurl } : null);
      })
      .catch(() => setMovie(null))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AppShell>
      <PageHeader eyebrow="Provider item" title={movie?.title || (loading ? 'Checking item rights…' : 'Item unavailable')} description="FreeView checks the license field before displaying a public-domain badge and keeps the viewing experience on the Internet Archive." />
      {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 32 }} /> : null}
      {movie ? <View style={{ maxWidth: 740, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line }}>
        <Image source={{ uri: movieArtworkUrl(movie) }} style={{ width: '100%', height: 360, backgroundColor: '#23374B' }} resizeMode="cover" />
        <View style={{ padding: 22 }}>
          <Text style={{ color: colors.green, fontSize: 11, fontWeight: '900', letterSpacing: 1.2 }}>PUBLIC-DOMAIN LICENSE FIELD FOUND</Text>
          <Text style={{ color: colors.white, fontSize: 14, lineHeight: 22, marginTop: 12 }}>{movie.description || 'The contributor lists a public-domain license. Review the item page for complete file and rights information.'}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 10 }}>License metadata: {movie.licenseurl}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <ActionButton label="Open Internet Archive" onPress={() => Linking.openURL(moviePageUrl(movie))} />
            <ActionButton label={isMovieSaved(movie.identifier) ? 'Remove from library' : 'Save to library'} secondary onPress={() => toggleMovie(movie)} />
          </View>
        </View>
      </View> : !loading ? <Text style={{ color: colors.muted, lineHeight: 21 }}>This item is missing or does not list a public-domain license. It is not shown as a FreeView movie.</Text> : null}
    </AppShell>
  );
}
