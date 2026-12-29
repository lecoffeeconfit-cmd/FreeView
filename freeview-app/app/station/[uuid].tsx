import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppShell, ActionButton, PageHeader } from '../../src/components/AppShell';
import { CaptionsInfoCard } from '../../src/components/CaptionsInfoCard';
import { colors } from '../../src/theme';
import type { RadioStation } from '../../src/types';
import {stationBands,stationFrequency,bandLabel} from '../../src/services/radioBands';
import {isHttpUrl} from '../../src/services/urls';
import { stationById } from '../../src/services/radio';
import { usePreferences } from '../../src/state/PreferencesContext';
import { useRadioPlayer } from '../../src/state/RadioPlayerContext';

export default function StationDetailPage() {
  const { uuid } = useLocalSearchParams<{ uuid?: string }>();
  const router = useRouter();
  const [station, setStation] = useState<RadioStation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toggleStation, isStationSaved } = usePreferences();
  const { playStation, currentStation, playing, loading: playerLoading, error: playbackError, togglePlayback, startupMs, bufferingCount } = useRadioPlayer();

  useEffect(() => {
    if (!uuid || !/^[a-z0-9-]{10,80}$/i.test(uuid)) {
      setError('This station link is not valid. Return to Radio to browse available stations.');
      setLoading(false);
      return;
    }
    setLoading(true);setError('');setStation(null);
    let alive = true;
    stationById(uuid).then((result) => { if (alive) setStation(result); })
      .catch(() => { if (alive) setError('Station details are temporarily unavailable.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [uuid]);

  const isPlaying = station?.stationuuid === currentStation?.stationuuid && playing;
  const busy = station?.stationuuid === currentStation?.stationuuid && playerLoading;

  return <AppShell>
    <PageHeader eyebrow="Station details" title={station?.name || (loading ? 'Loading station…' : 'Station unavailable')} description={station?.source==='official'?'Official broadcaster listening destination. Availability and permissions remain with the broadcaster.':'Station information comes from the community-maintained Radio Browser directory. Availability and permissions are controlled by the broadcaster.'} />
    {loading ? <ActivityIndicator color={colors.blue} style={{ padding: 30 }} /> : null}
    {error ? <Text style={{ color: colors.coral, marginBottom: 18 }}>{error}</Text> : null}
    {station ? <View style={{ maxWidth: 760, borderRadius: 23, padding: 21, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F' }}>
      <View style={{ width: 68, height: 68, borderRadius: 22, backgroundColor: '#25292C', alignItems: 'center', justifyContent: 'center', marginBottom: 15 }}><Text style={{ color: colors.blue, fontSize: 30 }}>◖</Text></View>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>{[station.country, station.state, station.language?.split(',')[0]].filter(Boolean).join(' · ') || 'Internet radio station'}</Text>
      <Text style={{ color: colors.white, fontSize: 13, lineHeight: 20, marginTop: 12 }}>{station.source==='official'?'This destination was checked against the broadcaster’s own information. Playback and geographic availability may vary.':'Stream information is community-submitted. FreeView does not guarantee ownership or availability in every location.'}</Text>
      <CaptionsInfoCard sourceName={station.name} sourceLanguage={station.language?.split(',')[0]} sourceUrl={station.homepage} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
        {stationBands(station).map(b=><View key={b} style={{padding:8,borderRadius:12,backgroundColor:'#25292C'}}><Text style={{color:colors.blue,fontWeight:'900',fontSize:12}}>{bandLabel(b)}</Text></View>)}
        {stationFrequency(station)?<Text style={{color:colors.white,padding:8}}>{stationFrequency(station)}</Text>:null}
        {station.codec ? <View style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, backgroundColor: '#25292C' }}><Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>{station.codec}{station.bitrate ? ` · ${station.bitrate} kbps` : ''}</Text></View> : null}
        {station.tags?.split(',').slice(0, 6).map((tag) => <View key={tag} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, backgroundColor: '#25292C' }}><Text style={{ color: colors.blue, fontSize: 11, fontWeight: '800' }}>{tag.trim()}</Text></View>)}
      </View>
      {currentStation?.stationuuid===station.stationuuid&&startupMs!=null?<Text style={{color:colors.muted,marginTop:12}}>Playback startup: {(startupMs/1000).toFixed(1)} seconds · buffering events: {bufferingCount||0}</Text>:null}
      {playbackError && currentStation?.stationuuid === station.stationuuid ? <Text style={{ color: colors.coral, marginTop: 14 }}>{playbackError}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 21 }}>
        <ActionButton label={station.externalOnly?'Open official player ↗':busy ? 'Connecting…' : isPlaying ? 'Pause station' : 'Play station'} onPress={() => isPlaying?togglePlayback():playStation(station)} />
        <ActionButton label={isStationSaved(station.stationuuid) ? 'Remove favorite' : 'Save station'} secondary onPress={() => toggleStation(station)} />
        {isHttpUrl(station.homepage) ? <ActionButton label="Station website" secondary onPress={() => Linking.openURL(station.homepage!)} /> : null}
        {isHttpUrl(station.sourceUrl)?<ActionButton label="Source information" secondary onPress={()=>Linking.openURL(station.sourceUrl!)}/>:null}
        {isHttpUrl(station.satelliteSourceUrl)?<ActionButton label="Satellite channel guide" secondary onPress={()=>Linking.openURL(station.satelliteSourceUrl!)}/>:null}
        <ActionButton label="Report a problem" secondary onPress={() => router.push({ pathname: '/support', params: { kind: 'report', stationUuid: station.stationuuid, stationName: station.name, stationHomepage: station.homepage || '' } })} />
      </View>
    </View> : !loading && !error ? <Text style={{ color: colors.muted }}>This station no longer appears in the directory. Try another result.</Text> : null}
  </AppShell>;
}
