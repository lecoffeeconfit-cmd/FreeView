import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { recordStationPlay } = usePreferences();
  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [volume,setVolumeState]=useState(1);
  const [sleepUntil,setSleepUntil]=useState<number|null>(null);
  const [error, setError] = useState<string | null>(null);

  const startedAt=useRef<number|null>(null);
  const attempt=useRef(0), timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
  const [startupMs,setStartupMs]=useState<number|null>(null),[bufferingCount,setBufferingCount]=useState(0);
  const hasStarted=useRef(false);
  const selectedStation=useRef<RadioStation|null>(null);
  const recordRef=useRef(recordStationPlay);recordRef.current=recordStationPlay;
  const clearTimeoutRef=()=>{if(timeout.current){clearTimeout(timeout.current);timeout.current=null;}};
  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;
    audio.onplaying = () => { clearTimeoutRef(); if(startedAt.current!==null&&!hasStarted.current){setStartupMs(Math.round(performance.now()-startedAt.current));hasStarted.current=true;if(selectedStation.current)recordRef.current(selectedStation.current);} setPlaying(true); setLoading(false); setError(null); };
    audio.onwaiting=()=>{if(!audio.paused){setLoading(true);if(hasStarted.current)setBufferingCount(n=>n+1);}};
    audio.onended=()=>{setPlaying(false);setLoading(false);};
    audio.onpause = () => {setPlaying(false);if(audio.paused)setLoading(false);};
    audio.onerror = () => { clearTimeoutRef();if(!audio.getAttribute('src'))return; setPlaying(false); setLoading(false); setError('This stream could not play in your browser. Try its official station website or choose another station.'); };
    return () => { clearTimeoutRef();audio.onplaying=null;audio.onpause=null;audio.onerror=null;audio.onwaiting=null;audio.pause();audio.removeAttribute('src');audio.load();audioRef.current=null; };
  }, []);

  const playStation = useCallback(async (station: RadioStation) => {
    if(station.externalOnly){
      if(isHttpUrl(station.homepage)){try{await Linking.openURL(station.homepage);setError(null);}catch{setError('Could not open the broadcaster website.');}}else setError('The broadcaster does not have a valid website.');
      return;
    }
    const audio = audioRef.current;
    const streamUrls=[...new Set([station.url_resolved,station.url,...(station.alternativeUrls||[])].filter(isHttpUrl))];
    const streamUrl=streamUrls.find(u=>u.startsWith('https://'))||streamUrls[0];
    if (!audio || !isHttpUrl(streamUrl)) {
      setError('This station does not have a valid stream link.');
      return;
    }
    const id=++attempt.current;clearTimeoutRef();startedAt.current=performance.now();hasStarted.current=false;setStartupMs(null);setBufferingCount(0);
    setCurrentStation(station);
    setLoading(true);
    setError(null);
    selectedStation.current=station;
    audio.src = streamUrl;
    const start = audio.play();
    timeout.current=setTimeout(()=>{if(attempt.current===id&&!hasStarted.current){attempt.current++;audio.pause();setLoading(false);setError('Connection timed out. Try another station or the official website.');}},20000);
    void registerStationPlay(station);
    try { await start; }
    catch {
      if(id!==attempt.current)return;clearTimeoutRef();
      const alternative=streamUrls.find(u=>u!==streamUrl&&u.startsWith('https://'));
      if(alternative){try{audio.src=alternative;setLoading(true);setError(null);timeout.current=setTimeout(()=>{if(attempt.current===id&&!hasStarted.current){attempt.current++;audio.pause();setLoading(false);setError('The alternative stream timed out. Try the station website.');}},18000);await audio.play();return;}catch{if(id!==attempt.current)return;clearTimeoutRef();}}
      setLoading(false);
      setPlaying(false);
      setError('Your browser could not start this stream. Try another station or open the station website.');
    }
  }, []);

  const stop = useCallback(() => {
    selectedStation.current=null;attempt.current++;clearTimeoutRef();startedAt.current=null;hasStarted.current=false;setStartupMs(null);setBufferingCount(0);
    audioRef.current?.pause();
    if (audioRef.current){audioRef.current.removeAttribute('src');audioRef.current.load();}
    setSleepUntil(null);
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

  const setVolume=useCallback((v:number)=>{const value=Math.min(1,Math.max(0,v));if(audioRef.current)audioRef.current.volume=value;setVolumeState(value)},[]);
  const setSleepTimer=useCallback((minutes:number)=>setSleepUntil(minutes>0?Date.now()+minutes*60000:null),[]);
  useEffect(()=>{if(!sleepUntil)return;const timer=setTimeout(stop,Math.max(0,sleepUntil-Date.now()));return()=>clearTimeout(timer)},[sleepUntil,stop]);
  const value = useMemo<PlayerValue>(() => ({ currentStation, playing, loading, error, volume,setVolume,sleepUntil,setSleepTimer,startupMs,bufferingCount,playStation, togglePlayback, stop }), [currentStation, playing, loading, error, volume,setVolume,sleepUntil,setSleepTimer,startupMs,bufferingCount,playStation, togglePlayback, stop]);
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function useRadioPlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('useRadioPlayer must be used within RadioPlayerProvider');
  return value;
}
