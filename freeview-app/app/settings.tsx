import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import { AppShell, PageHeader } from '../src/components/AppShell';
import {usePreferences} from '../src/state/PreferencesContext';
import { colors } from '../src/theme';
import { createEmailAccount, deleteCurrentAccount, hasAuthConfiguration, signInWithEmail, signInWithProvider, signOut, supabase } from '../src/services/supabase';

function notify(message: string) {
  if (typeof window !== 'undefined' && 'alert' in window) window.alert(message);
  else Alert.alert('FreeView', message);
}

export default function SettingsPage() {
  const {stations,movies,countries,tv,mergeFavorites,ready,clearHistory}=usePreferences();
  const configured = hasAuthConfiguration();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'sign-in' | 'create'>('sign-in');
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setAccountEmail(data.session?.user.email ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setAccountEmail(session?.user.email ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not complete that action.'); }
    finally { setBusy(false); }
  };

  const backup=()=>run(async()=>{
    if(!supabase||!ready)return;
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError||!user)throw new Error('Sign in to back up favorites.');
    const {error}=await supabase.from('user_libraries').upsert({user_id:user.id,library:{stations,movies,countries,tv},updated_at:new Date().toISOString()});
    if(error)throw new Error('Backup unavailable. Verify the FreeView database migration.');
    notify('Favorites backed up. Listening history stays on this device.');
  });
  const restore=()=>run(async()=>{
    if(!supabase||!ready)return;
    const {data,error}=await supabase.from('user_libraries').select('library').maybeSingle();
    if(error)throw new Error('Restore unavailable. Verify the FreeView database migration.');
    if(!data){notify('No backup yet.');return;}
    const b=data.library;
    if(!b||!Array.isArray(b.stations)||!Array.isArray(b.movies)||!Array.isArray(b.countries)||!Array.isArray(b.tv))throw new Error('Invalid backup.');
    mergeFavorites({stations:b.stations.filter((v:any)=>typeof v?.stationuuid==='string'&&typeof v?.name==='string'&&typeof v?.url==='string'),movies:b.movies.filter((v:any)=>typeof v?.identifier==='string'&&typeof v?.title==='string'),countries:b.countries.filter((v:any)=>typeof v==='string'&&/^[A-Z]{2}$/.test(v)),tv:b.tv.filter((v:any)=>typeof v==='string')});
    notify('Backed-up favorites merged with this device.');
  });
  const requestAccountDeletion = () => {
    const remove = () => run(async () => {
      await deleteCurrentAccount();
      setAccountEmail(null);
      notify('Your FreeView account and cloud-synced data have been deleted.');
    });
    const prompt = 'Delete your FreeView account and its cloud-synced data? This cannot be undone. Device-only favorites will remain on this device.';
    if (Platform.OS === 'web') {
      if (window.confirm(prompt)) remove();
    } else {
      Alert.alert('Delete account?', prompt, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: remove },
      ]);
    }
  };

  return (
    <AppShell>
      <PageHeader eyebrow="Your experience" title="Settings" description="Choose what to save and how you want FreeView to work. Basic discovery and playback do not require an account." />
      <View style={{ maxWidth: 760, padding: 20, borderRadius: 22, backgroundColor: '#172435', borderWidth: 1, borderColor: '#2B3E53', marginBottom: 16 }}>
        <Text style={{ color: colors.white, fontSize: 19, fontWeight: '900' }}>Optional account sync</Text>
        {accountEmail ? <>
          <Text style={{ color: colors.muted, marginTop: 8 }}>Signed in as {accountEmail}</Text>
          <Text style={{color:colors.muted,marginTop:8}}>Back up saved stations, movies, TV providers and countries to this account. Backup replaces the previous snapshot; restore merges favorites into this device. History remains local.</Text>
          <View style={{flexDirection:'row',flexWrap:'wrap',gap:9,marginTop:12}}><Pressable disabled={busy||!ready} onPress={()=>{if(Platform.OS==='web'){if(window.confirm('Replace your cloud favorites backup with favorites from this device?'))backup()}else Alert.alert('Replace backup?','Upload favorites from this device?',[{text:'Cancel',style:'cancel'},{text:'Back up',onPress:backup}])}} style={{backgroundColor:colors.yellow,padding:12,borderRadius:12}}><Text style={{color:colors.ink,fontWeight:'900'}}>Back up favorites</Text></Pressable><Pressable disabled={busy||!ready} onPress={restore} style={{backgroundColor:colors.panelRaised,padding:12,borderRadius:12}}><Text style={{color:colors.white,fontWeight:'900'}}>Restore favorites</Text></Pressable></View>
          <Pressable onPress={() => run(async () => { await signOut(); setAccountEmail(null); })} style={{ marginTop: 16, alignSelf: 'flex-start', borderRadius: 12, backgroundColor: '#26384C', paddingHorizontal: 16, paddingVertical: 11 }}><Text style={{ color: colors.white, fontWeight: '900' }}>Sign out</Text></Pressable>
          <Pressable onPress={requestAccountDeletion} style={{ marginTop: 10, alignSelf: 'flex-start', borderRadius: 12, borderWidth: 1, borderColor: '#8A4B52', paddingHorizontal: 16, paddingVertical: 10 }}><Text style={{ color: '#FFAAA6', fontWeight: '900' }}>Delete account</Text></Pressable>
        </> : configured ? <>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 }}>Sign in to sync favorites. Email, Google, and Apple sign-in use the dedicated FreeView backend configuration.</Text>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email" placeholderTextColor="#8290A2" style={{ height: 46, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: '#101A27', color: colors.white, paddingHorizontal: 13, marginTop: 16 }} />
          <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" placeholderTextColor="#8290A2" style={{ height: 46, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: '#101A27', color: colors.white, paddingHorizontal: 13, marginTop: 9 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 12 }}>
            <Pressable disabled={busy} onPress={() => run(() => mode === 'sign-in' ? signInWithEmail(email, password) : createEmailAccount(email, password))} style={{ borderRadius: 12, backgroundColor: colors.yellow, paddingHorizontal: 15, paddingVertical: 11 }}><Text style={{ color: colors.ink, fontWeight: '900' }}>{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}</Text></Pressable>
            <Pressable onPress={() => setMode(mode === 'sign-in' ? 'create' : 'sign-in')} style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 10 }}><Text style={{ color: colors.white, fontWeight: '800' }}>{mode === 'sign-in' ? 'Create account' : 'I have an account'}</Text></Pressable>
            <Pressable onPress={() => run(() => signInWithProvider('google'))} style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 10 }}><Text style={{ color: colors.white, fontWeight: '800' }}>Continue with Google</Text></Pressable>
            <Pressable onPress={() => run(() => signInWithProvider('apple'))} style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 10 }}><Text style={{ color: colors.white, fontWeight: '800' }}>Continue with Apple</Text></Pressable>
          </View>
        </> : <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 }}>Your favorites stay on this device. Account sync can be turned on after a separate FreeView backend and its sign-in providers are configured.</Text>}
      </View>
      <View style={{ maxWidth: 760, padding: 20, borderRadius: 22, backgroundColor: '#172435', borderWidth: 1, borderColor: '#2B3E53', marginBottom: 16 }}>
        <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>Privacy and content</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 }}>FreeView stores guest favorites on this device. Radio and movie searches are sent to the selected public catalog. Playback happens at the broadcaster or station URL.</Text>
        <Pressable onPress={()=>{clearHistory();notify('Listening history cleared.')}} style={{marginTop:12}}><Text style={{color:colors.blue,fontWeight:'800'}}>Clear listening history</Text></Pressable>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 }}><Link href="/privacy" asChild><Pressable><Text style={{ color: colors.blue, fontWeight: '800' }}>Privacy Policy</Text></Pressable></Link><Link href="/terms" asChild><Pressable><Text style={{ color: colors.blue, fontWeight: '800' }}>Terms of Service</Text></Pressable></Link><Link href="/support" asChild><Pressable><Text style={{color:colors.blue,fontWeight:"800"}}>Support & report a source</Text></Pressable></Link></View>
      </View>
      <View style={{ maxWidth: 760, padding: 20, borderRadius: 22, backgroundColor: '#172435', borderWidth: 1, borderColor: '#2B3E53', marginBottom: 20 }}>
        <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900' }}>About this first release</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 }}>Live radio and public-domain movie search are connected. Television currently links to a small set of verified official providers. More sources need a rights and access review before they are added.</Text>
      </View>
      <Link href="/admin" asChild><Pressable style={{ alignSelf: 'flex-start', marginBottom: 22, paddingVertical: 9 }}><Text style={{ color: colors.muted, fontWeight: '800' }}>Admin control center</Text></Pressable></Link>
    </AppShell>
  );
}
