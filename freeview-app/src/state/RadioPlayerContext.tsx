import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import type { RadioStation } from '../types';
import { registerStationPlay } from '../services/radio';
import { usePreferences } from './PreferencesContext';

type PlayerValue = {
  currentStation: RadioStation | null;
  playing: boolean;
  loading: boolean;
  error: string | null;
  playStation: (station: RadioStation) => Promise<void>;
  togglePlayback: () => void;
  stop: () => void;
};

const PlayerContext = createContext<PlayerValue | null>(null);

export function RadioPlayerProvider({ children }: React.PropsWithChildren) {
  const player = useAudioPlayer(null, { updateInterval: 800 });
  const status = useAudioPlayerStatus(player);
  const { recordStationPlay } = usePreferences();
  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => undefined);
  }, []);

  const playStation = useCallback(async (station: RadioStation) => {
    setCurrentStation(station);
    setLoading(true);
    setError(null);
    recordStationPlay(station);
    try {
      const streamUrl = station.url_resolved || station.url;
      if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) throw new Error('This station does not have a valid stream link.');
      player.replace(streamUrl);
      player.setActiveForLockScreen(true, { title: station.name, artist: station.country || 'Radio' });
      player.play();
      void registerStationPlay(station);
    } catch {
      setError('This stream could not start. Try another station or open the station website.');
      setCurrentStation(null);
    } finally {
      setLoading(false);
    }
  }, [player, recordStationPlay]);

  const stop = useCallback(() => {
    player.pause();
    player.setActiveForLockScreen(false);
    setCurrentStation(null);
    setError(null);
  }, [player]);

  const value = useMemo<PlayerValue>(() => ({
    currentStation,
    playing: Boolean(status.playing),
    loading,
    error,
    playStation,
    togglePlayback: () => status.playing ? player.pause() : player.play(),
    stop,
  }), [currentStation, status.playing, loading, error, playStation, player, stop]);

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function useRadioPlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('useRadioPlayer must be used within RadioPlayerProvider');
  return value;
}
