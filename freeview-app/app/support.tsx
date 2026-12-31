import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppShell, PageHeader } from '../src/components/AppShell';
import { colors } from '../src/theme';
import { supabase } from '../src/services/supabase';

type SupportKind = 'report' | 'submit';

function Field({ label, value, onChangeText, placeholder, multiline = false, autoCapitalize = 'sentences' as const }: {
  label: string; value: string; onChangeText: (value: string) => void; placeholder: string; multiline?: boolean; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  return <View style={{ marginTop: 13 }}>
    <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800', marginBottom: 6 }}>{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#A9B3B6" autoCapitalize={autoCapitalize} multiline={multiline} style={{ minHeight: multiline ? 100 : 46, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: '#15181A', color: colors.white, paddingHorizontal: 13, paddingVertical: 12, textAlignVertical: multiline ? 'top' : 'center' }} />
  </View>;
}

export default function SupportPage() {
  const params = useLocalSearchParams<{ kind?: string; stationUuid?: string; stationName?: string; stationHomepage?: string }>();
  const router = useRouter();
  const [kind, setKind] = useState<SupportKind>(params.kind === 'submit' ? 'submit' : 'report');
  const [signedIn, setSignedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [stationUuid, setStationUuid] = useState(params.stationUuid || '');
  const [stationName, setStationName] = useState(params.stationName || '');
  const [stationHomepage, setStationHomepage] = useState(params.stationHomepage || '');
  const [category, setCategory] = useState('broken_stream');
  const [details, setDetails] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [region, setRegion] = useState('');
  const [language, setLanguage] = useState('');
  const [tags, setTags] = useState('');
  const [attribution, setAttribution] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) { setAuthChecked(true); return; }
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session?.user))).finally(() => setAuthChecked(true));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session?.user)));
    return () => listener.subscription.unsubscribe();
  }, []);

  const validHttpUrl = (value: string) => {
    try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:'; }
    catch { return false; }
  };

  const submit = async () => {
    setNotice(''); setError('');
    if (!supabase) { setError('The dedicated FreeView backend is not configured. These reports cannot be sent from this build.'); return; }
    if (!signedIn) { setError('Sign in or create an account to send a report for review.'); return; }
    setBusy(true);
    try {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) throw new Error('Please sign in again before submitting.');
      if (kind === 'report') {
        if (!stationUuid.trim() || !stationName.trim()) throw new Error('Enter the station name and station ID, or open Report a problem from a station page.');
        if (stationHomepage.trim() && !validHttpUrl(stationHomepage.trim())) throw new Error('The station website must use an http or https address.');
        const { error: insertError } = await supabase.from('station_reports').insert({
          station_uuid: stationUuid.trim(),
          station_name: stationName.trim(),
          station_homepage: stationHomepage.trim() || null,
          category,
          details: details.trim() || null,
          submitted_by: data.user.id,
          status: 'open',
        });
        if (insertError) throw insertError;
        setNotice('Your report was sent to the FreeView review queue.');
        setDetails('');
      } else {
        if (!stationName.trim()) throw new Error('Enter the station name.');
        if (!validHttpUrl(streamUrl.trim())) throw new Error('Enter a valid http or https stream URL.');
        if (stationHomepage.trim() && !validHttpUrl(stationHomepage.trim())) throw new Error('The station website must use an http or https address.');
        const normalizedCode = countryCode.trim().toUpperCase();
        if (normalizedCode && !/^[A-Z]{2}$/.test(normalizedCode)) throw new Error('Use a two-letter country code, such as US or JP.');
        const { error: insertError } = await supabase.from('station_submissions').insert({
          station_name: stationName.trim(),
          stream_url: streamUrl.trim(),
          station_homepage: stationHomepage.trim() || null,
          country_code: normalizedCode || null,
          state_or_region: region.trim() || null,
          language: language.trim() || null,
          tags: tags.trim() || null,
          attribution: attribution.trim() || null,
          submitted_by: data.user.id,
          status: 'pending',
        });
        if (insertError) throw insertError;
        setNotice('Your station was sent to the FreeView review queue.');
        setStreamUrl(''); setAttribution(''); setTags('');
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'We could not submit this request. Please try again.');
    } finally { setBusy(false); }
  };

  return <AppShell>
    <PageHeader eyebrow="FreeView help" title="Support and station review" description="Report a broken or unsafe directory entry, or suggest a station for review. FreeView only lists a submitted station after its source and access terms are checked." />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
      {([{ id: 'report', title: 'Report a station' }, { id: 'submit', title: 'Suggest a station' }] as const).map((option) => <Pressable key={option.id} onPress={() => { setKind(option.id); setNotice(''); setError(''); }} accessibilityRole="button" accessibilityState={{ selected: kind === option.id }} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 13, borderWidth: 1, borderColor: kind === option.id ? colors.blue : colors.line, backgroundColor: kind === option.id ? colors.tint : colors.panel }}><Text style={{ color: kind === option.id ? colors.white : colors.muted, fontWeight: '800' }}>{option.title}</Text></Pressable>)}
    </View>

    <View style={{ maxWidth: 760, borderRadius: 22, padding: 19, backgroundColor: '#1C1F22', borderWidth: 1, borderColor: '#363C3F', marginBottom: 22 }}>
      {!authChecked ? <ActivityIndicator color={colors.blue} style={{ padding: 12 }} /> : null}
      {authChecked && !supabase ? <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>The dedicated FreeView backend is not configured, so submissions are paused in this build. Account and report data must stay isolated from other projects.</Text> : null}
      {authChecked && supabase && !signedIn ? <View><Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>Browsing and playback stay open to guests. Sign in only if you want to send this item to the moderation queue.</Text><Pressable onPress={() => router.push('/settings')} style={{ alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.yellow, marginTop: 12 }}><Text style={{ color: colors.ink, fontWeight: '900' }}>Go to account settings</Text></Pressable></View> : null}
      {kind === 'report' ? <>
        <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>Report a directory entry</Text>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }}>Tell us what is wrong so an authorized reviewer can check the source.</Text>
        <Field label="Station name" value={stationName} onChangeText={setStationName} placeholder="Station name" />
        <Field label="Station ID" value={stationUuid} onChangeText={setStationUuid} placeholder="Filled from the station detail page" autoCapitalize="none" />
        <Field label="Station website, if listed" value={stationHomepage} onChangeText={setStationHomepage} placeholder="https://example.org" autoCapitalize="none" />
        <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800', marginTop: 14, marginBottom: 7 }}>Reason</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{[
          ['broken_stream', 'Stream is broken'], ['wrong_metadata', 'Wrong information'], ['rights_or_safety', 'Rights or safety concern'], ['other', 'Other'],
        ].map(([value, label]) => <Pressable key={value} onPress={() => setCategory(value)} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: category === value ? colors.blue : colors.line, backgroundColor: category === value ? colors.tint : '#15181A' }}><Text style={{ color: category === value ? colors.white : colors.muted, fontSize: 11, fontWeight: '800' }}>{label}</Text></Pressable>)}</View>
        <Field label="Details (optional)" value={details} onChangeText={setDetails} placeholder="What happened? Please do not include private information." multiline />
      </> : <>
        <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>Suggest a station</Text>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }}>A suggestion is not published automatically. Reviewers check the stream, source, location, and rights before adding it.</Text>
        <Field label="Station name" value={stationName} onChangeText={setStationName} placeholder="Station name" />
        <Field label="Stream URL" value={streamUrl} onChangeText={setStreamUrl} placeholder="https://…" autoCapitalize="none" />
        <Field label="Official station website (optional)" value={stationHomepage} onChangeText={setStationHomepage} placeholder="https://…" autoCapitalize="none" />
        <View style={{ flexDirection: 'row', gap: 9 }}><View style={{ flex: 1 }}><Field label="Country code" value={countryCode} onChangeText={(value) => setCountryCode(value.toUpperCase().slice(0, 2))} placeholder="US" autoCapitalize="characters" /></View><View style={{ flex: 2 }}><Field label="State or region" value={region} onChangeText={setRegion} placeholder="California" /></View></View>
        <Field label="Language" value={language} onChangeText={setLanguage} placeholder="English" />
        <Field label="Genres or tags" value={tags} onChangeText={setTags} placeholder="News, jazz, community" />
        <Field label="Source or rights notes" value={attribution} onChangeText={setAttribution} placeholder="Official broadcaster page or permission details" multiline />
      </>}
      {notice ? <Text accessibilityRole="alert" style={{ color: colors.green, marginTop: 14, fontSize: 13, fontWeight: '800' }}>{notice}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={{ color: colors.coral, marginTop: 14, fontSize: 13 }}>{error}</Text> : null}
      {authChecked && supabase && signedIn ? <Pressable disabled={busy} onPress={submit} style={{ alignSelf: 'flex-start', paddingHorizontal: 17, paddingVertical: 12, borderRadius: 13, backgroundColor: colors.yellow, marginTop: 17, opacity: busy ? 0.7 : 1 }}><Text style={{ color: colors.ink, fontWeight: '900' }}>{busy ? 'Sending…' : kind === 'report' ? 'Send report for review' : 'Send station for review'}</Text></Pressable> : null}
    </View>
    <Text style={{ maxWidth: 760, color: colors.muted, fontSize: 12, lineHeight: 19, marginBottom: 24 }}>Do not submit a stream unless its operator has made it available for public listening. Publicly reachable URLs are not automatic permission to rebroadcast or redistribute content.</Text>
  </AppShell>;
}
