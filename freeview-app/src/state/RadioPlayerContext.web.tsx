import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { recordStationPlay } = usePreferences();
  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;
    audio.onplaying = () => { setPlaying(true); setLoading(false); setError(null); };
    audio.onpause = () => setPlaying(false);
    audio.onerror = () => { setPlaying(false); setLoading(false); setError('This stream could not play in your browser. Try its official station website or choose another station.'); };
    return () => { audio.pause(); audio.src = ''; audioRef.current = null; };
  }, []);

  const playStation = useCallback(async (station: RadioStation) => {
    const audio = audioRef.current;
    const streamUrl = station.url_resolved || station.url;
    if (!audio || !streamUrl || !/^https?:\/\//i.test(streamUrl)) {
      setError('This station does not have a valid stream link.');
      return;
    }
    setCurrentStation(station);
    setLoading(true);
    setError(null);
    recordStationPlay(station);
    audio.src = streamUrl;
    const start = audio.play();
    void registerStationPlay(station);
    try { await start; }
    catch {
      setLoading(false);
      setPlaying(false);
      setError('Your browser could not start this stream. Try another station or open the station website.');
    }
  }, [recordStationPlay]);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.src = '';
    setCurrentStation(null);
    setError(null);
    setLoading(false);
  }, []);

  const togglePlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      setLoading(true);
      audio.play().catch(() => { setLoading(false); setError('Playback could not resume.'); });
    } else audio.pause();
  }, []);

  const value = useMemo<PlayerValue>(() => ({ currentStation, playing, loading, error, playStation, togglePlayback, stop }), [currentStation, playing, loading, error, playStation, togglePlayback, stop]);
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function useRadioPlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('useRadioPlayer must be used within RadioPlayerProvider');
  return value;
}
