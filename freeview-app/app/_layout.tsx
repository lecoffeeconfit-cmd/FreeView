import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'react-native';
import { PreferencesProvider } from '../src/state/PreferencesContext';
import { RadioPlayerProvider } from '../src/state/RadioPlayerContext';

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <RadioPlayerProvider>
        <StatusBar barStyle="light-content" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0E1421' } }} />
      </RadioPlayerProvider>
    </PreferencesProvider>
  );
}
