import React, { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { CountryPicker } from '../src/components/CountryPicker';
import { MediaIcon } from '../src/components/MediaIcon';
import { OfficialTvPlayer } from '../src/components/OfficialTvPlayer';
import { CaptionsInfoCard } from '../src/components/CaptionsInfoCard';
import { WORLD_COUNTRIES } from '../src/data/worldCatalog';
import { colors, shadow } from '../src/theme';
import { tvProviders, type TvProvider } from '../src/services/providers';
import { usePreferences } from '../src/state/PreferencesContext';

const filters = ['All', 'News', 'Public TV', 'Movies', 'Culture', 'Local'] as const;
type Group = { key: string; label: string; code?: string; providers: TvProvider[] };

function flagFor(code: string) {
  return /^[A-Z]{2}$/i.test(code)
    ? String.fromCodePoint(...code.toUpperCase().split('').map(letter => 127397 + letter.charCodeAt(0)))
    : '🌐';
}

export default function LiveTvPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ countrycode?: string; category?: string }>();
  const { width } = useWindowDimensions();
  const { tv, toggleTv } = usePreferences();
  const [code, setCode] = useState(params.countrycode || '');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(params.category || 'All');
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    setCode(params.countrycode || '');
    setCategory(params.category || 'All');
  }, [params.countrycode, params.category]);

  const results = useMemo(() => tvProviders.filter(provider =>
    (!code || provider.countryCodes.includes(code) || provider.global) &&
    (category === 'All' || (category === 'Local'
      ? !provider.global && provider.countryCodes.length === 1
      : provider.badge.toLowerCase().includes(category.toLowerCase()))) &&
    (!query.trim() || [provider.name, provider.region, provider.description, provider.badge].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  ), [code, category, query]);

  useEffect(() => {
    if (playing && !results.some(provider => provider.name === playing)) setPlaying(null);
  }, [playing, results]);

  const groups = useMemo<Group[]>(() => {
    const grouped = new Map<string, Group>();
    for (const provider of results) {
      const sourceCode = provider.countryCodes[0];
      const key = !code && provider.global ? 'world' : code || sourceCode || 'world';
      const label = key === 'world'
        ? 'Worldwide'
        : WORLD_COUNTRIES.find(country => country.code === key)?.name || provider.region.split('·')[0].trim();
      const group = grouped.get(key) || { key, label, code: key === 'world' ? undefined : key, providers: [] };
      group.providers.push(provider);
      grouped.set(key, group);
    }
    return [...grouped.values()].sort((a, b) => a.key === 'world' ? -1 : b.key === 'world' ? 1 : a.label.localeCompare(b.label));
  }, [results, code]);

  const countriesWithChannels = useMemo(() => {
    const codes = [...new Set(tvProviders.flatMap(provider => provider.countryCodes))];
    return codes
      .map(countryCode => ({ countryCode, name: WORLD_COUNTRIES.find(country => country.code === countryCode)?.name || countryCode }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const activeProvider = results.find(provider => provider.name === playing);
  const shellIsWide = width >= 980;
  const contentWidth = Math.min(1440, width - (shellIsWide ? 216 : 0)) - (shellIsWide ? 56 : 32);
  const columns = contentWidth >= 980 ? 3 : contentWidth >= 560 ? 2 : 1;
  const cardWidth = columns === 1 ? '100%' : (contentWidth - (columns - 1) * 12) / columns;

  const watch = (provider: TvProvider) => {
    if (provider.embedUrl) setPlaying(provider.name);
    else void Linking.openURL(provider.href);
  };

  return <AppShell>
    <PageHeader
      eyebrow="Official streams and destinations"
      title="Live TV, by country"
      description="Find live news and television from checked broadcaster sources. Play here when the broadcaster allows embedding, or open its own player."
    />

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
      <CountryPicker code={code} onChange={next => { setCode(next); setPlaying(null); }} />
      <TextInput
        value={query}
        onChangeText={setQuery}
        accessibilityLabel="Search TV providers"
        placeholder="Search channels, language, region…"
        placeholderTextColor={colors.muted}
        style={{ flexGrow: 1, minWidth: 180, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.field, color: colors.white, paddingHorizontal: 14 }}
      />
    </View>

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
      {filters.map(item => <Pressable
        key={item}
        accessibilityRole="button"
        accessibilityState={{ selected: category.toLowerCase() === item.toLowerCase() }}
        onPress={() => { setCategory(item); setPlaying(null); }}
        style={{ minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: category === item ? colors.accent : colors.line, backgroundColor: category === item ? colors.tint : colors.panel }}
      ><Text style={{ color: category === item ? colors.accent : colors.muted, fontWeight: '800' }}>{item}</Text></Pressable>)}
    </View>

    {!code && !query.trim() && category === 'All' ? <View style={{ marginBottom: 22 }}>
      <Text style={{ color: colors.white, fontSize: 13, fontWeight: '800', marginBottom: 9 }}>Countries with listed TV services</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {countriesWithChannels.map(item => <Pressable
          key={item.countryCode}
          accessibilityRole="button"
          onPress={() => setCode(item.countryCode)}
          style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, paddingHorizontal: 11 }}
        ><Text>{flagFor(item.countryCode)}</Text><Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>{item.name}</Text></Pressable>)}
      </View>
    </View> : null}

    {activeProvider ? <View style={{ marginBottom: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.white, fontSize: 20, fontWeight: '900' }}>{activeProvider.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{activeProvider.region}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close TV player" onPress={() => setPlaying(null)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.panelRaised, alignItems: 'center', justifyContent: 'center' }}>
          <MediaIcon name="close" color={colors.white} size={19} />
        </Pressable>
      </View>
      <OfficialTvPlayer provider={activeProvider} />
    </View> : null}

    <View style={{ padding: 14, marginBottom: 20, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel }}>
      <Text style={{ color: colors.white, fontSize: 13, fontWeight: '800' }}>{results.length} official services in this view</Text>
      <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 }}>This reviewed directory is growing; it is not a complete list of every TV channel worldwide. Broadcasters control playback and regional access.</Text>
    </View>

    {!results.length ? <View style={{ alignItems: 'center', padding: 28, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel }}>
      <MediaIcon name="tv" color={colors.muted} size={32} />
      <Text style={{ color: colors.white, fontWeight: '800', marginTop: 10 }}>No listed TV services match this search.</Text>
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 5 }}>Try another country or clear the search.</Text>
    </View> : null}

    {groups.map(group => <View key={group.key} style={{ marginBottom: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11, gap: 12 }}>
        <Pressable
          accessibilityRole={group.code ? 'link' : undefined}
          onPress={() => group.code && router.push({ pathname: '/country/[code]', params: { code: group.code } })}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 38 }}
        >
          <Text style={{ fontSize: 22 }}>{group.code ? flagFor(group.code) : '🌐'}</Text>
          <Text style={{ color: colors.white, fontSize: 19, fontWeight: '900' }}>{group.label}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{group.providers.length}</Text>
        </Pressable>
        {group.code ? <Pressable onPress={() => router.push({ pathname: '/country/[code]', params: { code: group.code } })}><Text style={{ color: colors.blue, fontSize: 12, fontWeight: '800' }}>Country profile ↗</Text></Pressable> : null}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {group.providers.map(provider => {
          const savedHref = [provider.href, ...(provider.legacyHrefs || [])].find(href => tv.includes(href));
          const saved = Boolean(savedHref);
          const embedAvailable = Boolean(provider.embedUrl);
          const kind = provider.badge.split('·')[0].trim();
          return <View key={provider.name} style={{
            width: cardWidth,
            minWidth: 0,
            borderRadius: 18,
            overflow: 'hidden',
            backgroundColor: colors.panel,
            borderWidth: 1,
            borderColor: colors.line,
            ...shadow,
          }}>
            <View style={{ aspectRatio: 16 / 9, minHeight: 118, backgroundColor: '#172923', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <View pointerEvents="none" style={{ position: 'absolute', width: 190, height: 190, borderRadius: 100, borderWidth: 1, borderColor: provider.accent + '42', right: -32, top: -60 }} />
              <View pointerEvents="none" style={{ position: 'absolute', width: 122, height: 122, borderRadius: 70, borderWidth: 1, borderColor: provider.accent + '35', left: -40, bottom: -61 }} />
              <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: provider.accent + '20', borderWidth: 1, borderColor: provider.accent + '70', alignItems: 'center', justifyContent: 'center' }}>
                <MediaIcon name="tv" color={provider.accent} size={31} />
              </View>
              <View style={{ position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, minHeight: 25, borderRadius: 13, backgroundColor: '#0C1513' }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.coral }} />
                <Text style={{ color: colors.white, fontSize: 10, fontWeight: '900' }}>{kind}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={saved ? 'Remove saved channel' : 'Save channel'} onPress={() => toggleTv(savedHref || provider.href)} style={{ position: 'absolute', right: 10, top: 9, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0C1513' }}>
                <MediaIcon name={saved ? 'bookmarkFilled' : 'bookmark'} color={saved ? colors.favorite : colors.white} size={19} />
              </Pressable>
            </View>
            <View style={{ padding: 14 }}>
              <Text numberOfLines={2} style={{ color: colors.white, fontSize: 16, lineHeight: 21, fontWeight: '900', minHeight: 42 }}>{provider.name}</Text>
              <Text numberOfLines={1} style={{ color: colors.blue, fontSize: 11, fontWeight: '700', marginTop: 5 }}>{provider.region}{provider.global ? ' · Worldwide feed' : ''}</Text>
              <Text numberOfLines={3} style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 9, minHeight: 54 }}>{provider.description}</Text>
              <Pressable
                accessibilityRole={embedAvailable ? 'button' : 'link'}
                onPress={() => watch(provider)}
                style={({ pressed }) => ({ marginTop: 11, minHeight: 43, borderRadius: 22, backgroundColor: colors.accent, opacity: pressed ? .82 : 1, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 7 })}
              >
                <MediaIcon name={embedAvailable ? 'play' : 'arrow'} color={colors.ink} size={15} />
                <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>{embedAvailable ? 'Watch here' : 'Open broadcaster'}</Text>
              </Pressable>
            </View>
          </View>;
        })}
      </View>
    </View>)}

    <CaptionsInfoCard sourceName="official broadcaster" />
  </AppShell>;
}
