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
    if (!supabase) { setMessage('Account sync is not configured.'); return; }
    const finish = async () => {
      try {
        const url = typeof window !== 'undefined' ? window.location.href : undefined;
        if (url?.includes('code=')) {
          const { error } = await supabase.auth.exchangeCodeForSession(url);
          if (error) throw error;
        }
        setMessage('You are signed in.');
        setTimeout(() => router.replace('/settings'), 700);
      } catch { setMessage('Sign-in could not be completed. Please return to Settings and try again.'); }
    };
    finish();
  }, [router]);
  return <AppShell><PageHeader eyebrow="Account" title="Signing you in" description={message} />{message === 'Finishing sign-in…' ? <ActivityIndicator color={colors.blue} /> : <Text style={{ color: colors.muted }}>{message}</Text>}</AppShell>;
}
