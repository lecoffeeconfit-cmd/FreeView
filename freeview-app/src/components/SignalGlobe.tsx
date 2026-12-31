import React, { useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, Animated, Image, Pressable, Text, View } from 'react-native';
import type { Country, RadioStation } from '../types';
import { WORLD_COUNTRIES } from '../data/worldCatalog';
import { colors } from '../theme';

export type GlobeProps = {
  countries: Country[];
  selectedCode?: string;
  onSelect: (country: Country) => void;
  diameter: number;
  stations?: RadioStation[];
  onStation?: (station: RadioStation) => void;
  activeStation?: RadioStation | null;
  presentation?: 'explore' | 'hero';
  onOpen?: () => void;
};

const RAD = Math.PI / 180;
const countryCoordinates = new Map(WORLD_COUNTRIES.map((country) => [country.code, country] as const));

function project(latitude: number, longitude: number) {
  const lat = latitude * RAD;
  const lon = (longitude + 10) * RAD;
  const depth = Math.cos(lat) * Math.cos(lon);
  if (depth < -0.04) return null;
  return { x: 50 + Math.cos(lat) * Math.sin(lon) * 43, y: 50 - Math.sin(lat) * 43 };
}

export function SignalGlobe({ countries, selectedCode, onSelect, diameter, stations = [], onStation, activeStation, presentation = 'explore', onOpen }: GlobeProps) {
  const pulse = useRef(new Animated.Value(0)).current;
  const orbit = useRef(new Animated.Value(0)).current;
  const isHero = presentation === 'hero';
  const [reduceMotion, setReduceMotion] = React.useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (mounted) setReduceMotion(enabled); }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(0);
      orbit.setValue(0);
      return;
    }
    const pulseLoop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1500, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1500, useNativeDriver: true }),
    ]));
    const orbitLoop = Animated.loop(Animated.timing(orbit, { toValue: 1, duration: 36000, useNativeDriver: true }));
    pulseLoop.start();
    orbitLoop.start();
    return () => { pulseLoop.stop(); orbitLoop.stop(); };
  }, [orbit, pulse, reduceMotion]);

  const stationPoints = useMemo(() => stations.flatMap((station) => {
    if (typeof station.geo_lat !== 'number' || typeof station.geo_long !== 'number') return [];
    const point = project(station.geo_lat, station.geo_long);
    return point ? [{ station, point }] : [];
  }).slice(0, 28), [stations]);

  if (isHero) return <Pressable accessibilityRole="button" accessibilityLabel="Explore the world map" onPress={onOpen} style={{ width: '100%', maxWidth: diameter, alignSelf: 'center' }}>
    <Image source={require('../assets/home-earth.png')} resizeMode="contain" style={{ width: '100%', aspectRatio: 1 }} />
    <Text style={{ color: colors.blue, textAlign: 'center', fontSize: 12, fontWeight: '700' }}>Explore the world map ↗</Text>
  </Pressable>;

  const sphereSize = diameter * 0.88;
  const ringRotation = orbit.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '348deg'] });
  const markers = countries.flatMap((country) => {
    const location = countryCoordinates.get(country.iso_3166_1);
    if (location?.latitude == null || location.longitude == null) return [];
    const point = project(location.latitude, location.longitude);
    return point ? [{ country, point }] : [];
  });

  return <View style={{ width: diameter, height: diameter + 30, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginVertical: 10 }}>
    <View pointerEvents="none" style={{ position: 'absolute', width: '78%', height: '74%', borderRadius: diameter, backgroundColor: '#2D9CBB', opacity: 0.14, shadowColor: '#55D9F8', shadowOpacity: 0.7, shadowRadius: 36, elevation: 14 }} />
    <Animated.View pointerEvents="none" style={{ position: 'absolute', width: '108%', height: '41%', borderRadius: diameter, borderWidth: 1, borderColor: '#F4C77E', opacity: 0.62, transform: [{ perspective: 900 }, { rotateX: '68deg' }, { rotateZ: ringRotation }] }} />
    <View pointerEvents="none" style={{ position: 'absolute', width: '93%', height: '34%', borderRadius: diameter, borderWidth: 1, borderColor: '#67D7EC', opacity: 0.33, transform: [{ perspective: 900 }, { rotateX: '68deg' }, { rotateZ: '27deg' }] }} />
    <View style={{ position: 'relative', width: sphereSize, height: sphereSize, borderRadius: sphereSize, overflow: 'hidden', backgroundColor: '#116DA0', borderWidth: 1.5, borderColor: '#91E6FA', shadowColor: '#50D7FF', shadowOpacity: 0.3, shadowRadius: 20, shadowOffset: { width: 0, height: 9 }, elevation: 11 }}>
      <Image source={require('../assets/home-earth.png')} resizeMode="cover" style={{ width: '100%', height: '100%', borderRadius: sphereSize }} />
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, borderRadius: sphereSize, borderWidth: 1, borderColor: '#B8F3FF', backgroundColor: '#041321', opacity: 0.12 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: '8%', top: '7%', width: '58%', height: '21%', borderRadius: sphereSize, backgroundColor: '#D4FAFF', opacity: 0.15, transform: [{ rotate: '-24deg' }] }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: '4%', width: '30%', height: '92%', borderTopRightRadius: sphereSize, borderBottomRightRadius: sphereSize, backgroundColor: '#020B19', opacity: 0.2 }} />
      {markers.map(({ country, point }) => {
        const isSelected = country.iso_3166_1 === selectedCode;
        const size = isSelected ? 13 : country.stationcount ? 7 : 5;
        const left = `${point.x}%` as `${number}%`;
        const top = `${point.y}%` as `${number}%`;
        return <Pressable key={country.iso_3166_1} onPress={() => onSelect(country)} accessibilityRole="button" accessibilityLabel={`${country.name}, ${country.stationcount} radio directory stations`} hitSlop={5} style={{ position: 'absolute', left, top, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: size, borderWidth: isSelected ? 2 : 1, borderColor: '#F6FAFB', backgroundColor: isSelected ? '#FFD18C' : country.stationcount ? '#72D7F0' : '#B9D0D5', opacity: country.stationcount || isSelected ? 0.92 : 0.52, shadowColor: isSelected ? '#FFD18C' : '#68E3FF', shadowOpacity: 0.8, shadowRadius: isSelected ? 9 : 5, elevation: 4 }} />;
      })}
      {stationPoints.map(({ station, point }) => {
        const isActive = activeStation?.stationuuid === station.stationuuid;
        const size = isActive ? 10 : 6;
        return <Pressable key={`station-${station.stationuuid}`} onPress={() => onStation?.(station)} accessibilityRole="button" accessibilityLabel={`Open ${station.name}`} hitSlop={6} style={{ position: 'absolute', left: `${point.x}%`, top: `${point.y}%`, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: size, borderWidth: isActive ? 2 : 1, borderColor: '#F8FBF9', backgroundColor: isActive ? '#FFD18C' : '#C9B4F4', shadowColor: isActive ? '#FFD18C' : '#C9B4F4', shadowOpacity: 0.85, shadowRadius: 7, elevation: 5 }} />;
      })}
      {selectedCode ? (() => {
        const selectedLocation = countryCoordinates.get(selectedCode);
        const point = selectedLocation?.latitude != null && selectedLocation.longitude != null ? project(selectedLocation.latitude, selectedLocation.longitude) : null;
        return point ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: `${point.x}%`, top: `${point.y}%`, width: 23, height: 23, marginLeft: -11.5, marginTop: -11.5, borderRadius: 12, borderWidth: 2, borderColor: '#FFD18C', opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.72] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1.35] }) }] }} /> : null;
      })() : null}
      <View pointerEvents="none" style={{ position: 'absolute', top: 11, right: 11, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: '#071722', borderWidth: 1, borderColor: '#356B78' }}><Text style={{ color: '#83E4ED', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 }}>WORLD MEDIA</Text></View>
    </View>
    <View pointerEvents="none" style={{ position: 'absolute', bottom: 2, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: '#101B24', borderWidth: 1, borderColor: '#314552' }}><Text style={{ color: '#A9B3B6', fontSize: 10, fontWeight: '700' }}>Tap a glowing point to explore a location</Text></View>
  </View>;
}
