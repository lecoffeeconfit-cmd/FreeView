import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { AppShell, PageHeader } from '../../src/components/AppShell';
import { colors } from '../../src/theme';
import { supabase } from '../../src/services/supabase';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState('Finishing sign-in…');
  useEffect(() => {
    const client = supabase;
    if (!client) { setMessage('Account sync is not configured.'); return; }
    const finish = async () => {
      try {
        const url = typeof window !== 'undefined' ? window.location.href : undefined;
        const code=url?new URL(url).searchParams.get('code'):null;
        if(code){const {error}=await client.auth.exchangeCodeForSession(code);if(error)throw error;}
        const {data,error}=await client.auth.getSession();
        if(error||!data.session)throw new Error('No active session');
        setMessage('You are signed in.');
        setTimeout(() => router.replace('/settings'), 700);
      } catch { setMessage('Sign-in could not be completed. Please return to Settings and try again.'); }
    };
    finish();
  }, [router]);
  return <AppShell><PageHeader eyebrow="Account" title="Signing you in" description={message} />{message === 'Finishing sign-in…' ? <ActivityIndicator color={colors.blue} /> : <Text style={{ color: colors.muted }}>{message}</Text>}</AppShell>;
}
