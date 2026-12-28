import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {Linking} from 'react-native';
import type { RadioStation } from '../types';
import {isHttpUrl} from '../services/urls';
import { registerStationPlay } from '../services/radio';
import { usePreferences } from './PreferencesContext';

type PlayerValue = {
  currentStation: RadioStation | null;
  playing: boolean;
  loading: boolean;
  error: string | null;
  volume: number;
  setVolume: (volume:number)=>void;
  sleepUntil: number|null;
  setSleepTimer: (minutes:number)=>void;
  startupMs?:number|null;
  bufferingCount?:number;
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
  const [volume,setVolumeState]=useState(1);
  const [sleepUntil,setSleepUntil]=useState<number|null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => undefined);
  }, []);

  const playStation = useCallback(async (station: RadioStation) => {
    if(station.externalOnly){
      if(isHttpUrl(station.homepage)){try{await Linking.openURL(station.homepage);setError(null);}catch{setError('Could not open the broadcaster website.');}}else setError('The broadcaster does not have a valid website.');
      return;
    }
    setCurrentStation(station);
    setLoading(true);
    setError(null);
    recordStationPlay(station);
    try {
      const streamUrl = station.url_resolved || station.url;
      if (!isHttpUrl(streamUrl)) throw new Error('This station does not have a valid stream link.');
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
    setSleepUntil(null);
    setCurrentStation(null);
    setError(null);
  }, [player]);

  const setVolume=useCallback((v:number)=>{const value=Math.min(1,Math.max(0,v));player.volume=value;setVolumeState(value)},[player]);
  const setSleepTimer=useCallback((minutes:number)=>setSleepUntil(minutes>0?Date.now()+minutes*60000:null),[]);
  useEffect(()=>{if(!sleepUntil)return;const timer=setTimeout(stop,Math.max(0,sleepUntil-Date.now()));return()=>clearTimeout(timer)},[sleepUntil,stop]);
  const value = useMemo<PlayerValue>(() => ({
    currentStation,
    playing: Boolean(status.playing),
    loading,
    error,
    volume,setVolume,sleepUntil,setSleepTimer,
    playStation,
    togglePlayback: () => status.playing ? player.pause() : player.play(),
    stop,
  }), [currentStation, status.playing, loading, error, volume,setVolume,sleepUntil,setSleepTimer,playStation, player, stop]);

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function useRadioPlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('useRadioPlayer must be used within RadioPlayerProvider');
  return value;
}
