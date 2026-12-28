import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import 'react-native-url-polyfill/auto';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publicKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = url && publicKey
  ? createClient(url, publicKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType:'pkce',
      },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  if (AppState.currentState === 'active') supabase.auth.startAutoRefresh();
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export function hasAuthConfiguration() {
  return Boolean(supabase);
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error('Account sync is not configured yet.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function createEmailAccount(email: string, password: string) {
  if (!supabase) throw new Error('Account sync is not configured yet.');
  const redirectTo = Platform.OS==='web' ? `${window.location.origin}/auth/callback` : Linking.createURL('auth/callback');
  const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } });
  if (error) throw error;
}

export async function signInWithProvider(provider: 'google' | 'apple') {
  if (!supabase) throw new Error('Account sync is not configured yet.');
  const redirectTo = Platform.OS === 'web'
    ? `${window.location.origin}/auth/callback`
    : Linking.createURL('auth/callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data.url) throw new Error('The sign-in provider did not return an authorization URL.');
  if (Platform.OS === 'web') {
    window.location.assign(data.url);
    return;
  }
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === 'success' && result.url) {
    const code=Linking.parse(result.url).queryParams?.code;
    if(typeof code!=='string')throw new Error('No authorization code returned.');
    const { error: sessionError } = await supabase.auth.exchangeCodeForSession(code);
    if (sessionError) throw sessionError;
  }
}

export async function signOut() {
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }
}

export async function deleteCurrentAccount() {
  if (!supabase) throw new Error('Account sync is not configured yet.');
  const { error } = await supabase.functions.invoke('delete-account', { body: {} });
  if (error) throw error;
  await supabase.auth.signOut();
}
