import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { WORLD_COUNTRIES, WORLD_TIME_ZONES, type WorldTimeZone } from '../data/worldCatalog';
import { colors } from '../theme';

type Props = { countryCode?: string; countryName?: string };
const countryNames = new Map(WORLD_COUNTRIES.map((item) => [item.code, item.name] as const));
const zoneFormatters = new Map<string, { time: Intl.DateTimeFormat; date: Intl.DateTimeFormat }>();

function zoneCity(timeZone: string) {
  return timeZone.split('/').slice(-1)[0].replace(/_/g, ' ');
}

function regionName(code: string) {
  const country = countryNames.get(code);
  if (country) return country;
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; }
  catch { return code; }
}

function formatZoneTime(timeZone: string, now: Date) {
  try {
    let formatter = zoneFormatters.get(timeZone);
    if (!formatter) {
      formatter = {
        time: new Intl.DateTimeFormat(undefined, { timeZone, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }),
        date: new Intl.DateTimeFormat(undefined, { timeZone, weekday: 'short', month: 'short', day: 'numeric' }),
      };
      zoneFormatters.set(timeZone, formatter);
    }
    return {
      time: formatter.time.format(now),
      date: formatter.date.format(now),
    };
  } catch { return { time: 'Unavailable', date: timeZone }; }
}

function ClockCard({ item, now, countryOverride, width }: { item: WorldTimeZone; now: Date; countryOverride?: string; width: number }) {
  const place = countryOverride || regionName(item.countryCodes[0] || '');
  const clock = formatZoneTime(item.timeZone, now);
  return (
    <View style={{ flexGrow: 1, flexBasis: width >= 1040 ? '30%' as never : width >= 650 ? '45%' as never : '100%' as never, minWidth: width >= 1040 ? 220 : width >= 650 ? 205 : undefined, padding: 13, borderRadius: 16, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}>
      <Text numberOfLines={1} style={{ color: colors.white, fontSize: 13, fontWeight: '900' }}>{place} · {zoneCity(item.timeZone)}</Text>
      <Text style={{ color: colors.yellow, fontSize: 21, fontWeight: '900', marginTop: 7, fontVariant: ['tabular-nums'] }}>{clock.time}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{clock.date}</Text>
      <Text style={{ color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 2 }}>{item.timeZone}</Text>
    </View>
  );
}

export function WorldClockPanel({ countryCode, countryName }: Props) {
  const { width } = useWindowDimensions();
  const [now, setNow] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const normalizedCode = countryCode?.toUpperCase();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const countryZones = useMemo(() => normalizedCode ? WORLD_TIME_ZONES.filter((zone) => zone.countryCodes.includes(normalizedCode)) : [], [normalizedCode]);
  const filteredZones = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return WORLD_TIME_ZONES;
    return WORLD_TIME_ZONES.filter((zone) => term.length===2 && WORLD_COUNTRIES.some(c=>c.code.toLowerCase()===term) ? zone.countryCodes.some(code=>code.toLowerCase()===term) : zone.timeZone.toLowerCase().includes(term) || zoneCity(zone.timeZone).toLowerCase().includes(term) || zone.countryCodes.some((code) => regionName(code).toLowerCase().includes(term) || code.toLowerCase().includes(term)));
  }, [query]);
  const visibleZones = filteredZones.slice(0, showAll ? filteredZones.length : query.trim() ? 24 : 6);
  const localTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(now);
  const placeName = countryName || (normalizedCode ? regionName(normalizedCode) : 'your selected place');

  return (
    <View style={{ borderRadius: 22, padding: width < 600 ? 15 : 20, marginBottom: 22, backgroundColor: '#15181A', borderWidth: 1, borderColor: '#363C3F' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 210 }}>
          <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>World clock</Text>
          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 }}>Check local broadcast times before you tune in.</Text>
        </View>
        <View style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, backgroundColor: '#25292C', borderWidth: 1, borderColor: '#363C3F' }}>
          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800' }}>YOUR DEVICE</Text>
          <Text style={{ color: colors.blue, fontSize: 17, fontWeight: '900', marginTop: 2 }}>{localTime}</Text>
        </View>
      </View>

      {normalizedCode ? <View style={{ marginTop: 17 }}>
        <Text style={{ color: colors.white, fontSize: 14, fontWeight: '900' }}>{placeName} local time{countryZones.length > 1 ? ' zones' : ''}</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{countryZones.length ? `${countryZones.length} mapped time ${countryZones.length === 1 ? 'zone' : 'zones'} · daylight saving changes are applied automatically` : 'No mapped time zone is listed for this country or territory.'}</Text>
        {countryZones.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 10 }}>
          {countryZones.slice(0, 4).map((zone) => <ClockCard key={`${normalizedCode}-${zone.timeZone}`} item={zone} now={now} countryOverride={placeName} width={width} />)}
          {countryZones.length > 4 ? <Pressable onPress={() => setQuery(normalizedCode || '')} style={{ minHeight: 54, paddingHorizontal: 13, justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: colors.line }}><Text style={{ color: colors.blue, fontWeight: '900' }}>Show all {countryZones.length} zones</Text></Pressable> : null}
        </View> : null}
      </View> : null}

      <View style={{ marginTop: 18 }}>
        <Text style={{ color: colors.white, fontSize: 14, fontWeight: '900' }}>Browse every time zone</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{WORLD_TIME_ZONES.length} mapped IANA time-zone entries</Text>
        <TextInput value={query} onChangeText={(value) => { setQuery(value); setShowAll(false); }} placeholder="Search country, city, or time zone" placeholderTextColor="#A9B3B6" accessibilityLabel="Search world time zones" style={{ height: 44, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, color: colors.white, paddingHorizontal: 13, marginTop: 10 }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 10 }}>
          {visibleZones.map((zone) => <ClockCard key={zone.timeZone} item={zone} now={now} width={width} />)}
        </View>
        {filteredZones.length > visibleZones.length ? <Pressable onPress={() => setShowAll(true)} style={{ alignSelf: 'center', marginTop: 13, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.line }}><Text style={{ color: colors.blue, fontWeight: '800' }}>Show all {filteredZones.length} time zones</Text></Pressable> : null}
        {query.trim() && visibleZones.length === 0 ? <Text style={{ color: colors.muted, marginTop: 12 }}>No matching time zones found.</Text> : null}
      </View>
    </View>
  );
}
