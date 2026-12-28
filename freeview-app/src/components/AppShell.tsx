import React from 'react';
import { Link, usePathname, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { colors, shadow } from '../theme';
import { useRadioPlayer } from '../state/RadioPlayerContext';

const navigation = [
  { href: '/', label: 'Home', icon: '⌂' },
  { href: '/live-tv', label: 'Live TV', icon: '▣' },
  { href: '/movies', label: 'Movies', icon: '▶' },
  { href: '/radio', label: 'Radio', icon: '◖' },
  { href: '/explore', label: 'Explore', icon: '◎' },
  { href: '/library', label: 'My Library', icon: '♡' },
] as const;

function BrandMark() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '900' }}>▶</Text>
      </View>
      <View>
        <Text style={{ color: colors.white, fontSize: 18, fontWeight: '900', letterSpacing: -0.5 }}>FreeView</Text>
        <Text style={{ color: colors.muted, fontSize: 11, marginTop: -2 }}>entertainment without borders</Text>
      </View>
    </View>
  );
}

function NavLink({ href, label, icon, compact = false }: { href: string; label: string; icon: string; compact?: boolean }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link href={href as never} asChild>
      <Pressable style={({ pressed }) => ({
        flexDirection: compact ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: compact ? 'center' : 'flex-start',
        gap: compact ? 3 : 12,
        minHeight: compact ? 55 : 48,
        paddingHorizontal: compact ? 8 : 13,
        borderRadius: 15,
        backgroundColor: active ? '#28374B' : pressed ? '#1A2534' : 'transparent',
        borderWidth: active ? 1 : 0,
        borderColor: '#3B526B',
        flex: compact ? 1 : undefined,
      })}>
        <Text style={{ color: active ? colors.yellow : colors.muted, fontSize: compact ? 19 : 18, fontWeight: '700' }}>{icon}</Text>
        <Text style={{ color: active ? colors.white : colors.muted, fontSize: compact ? 10 : 14, fontWeight: active ? '800' : '600' }}>{label}</Text>
      </Pressable>
    </Link>
  );
}

function MiniPlayer() {
  const { currentStation, playing, loading, error, togglePlayback, stop } = useRadioPlayer();
  const router = useRouter();
  if (!currentStation) return null;
  return (
    <View style={{ marginHorizontal: 18, marginBottom: 12, borderRadius: 18, borderWidth: 1, borderColor: '#3E5872', backgroundColor: colors.panelRaised, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11, ...shadow }}>
      <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: '#273A50', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.blue, fontSize: 21 }}>◖</Text>
      </View>
      <Pressable onPress={() => router.push('/radio')} style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: colors.white, fontSize: 13, fontWeight: '800' }}>{currentStation.name}</Text>
        <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11 }}>{error || (loading ? 'Connecting…' : playing ? 'Playing · ' : 'Paused · ') + (currentStation.country || 'Live radio')}</Text>
      </Pressable>
      <Pressable onPress={()=>router.push('/captions')} accessibilityLabel="Live captions" style={{padding:8,borderRadius:9,backgroundColor:colors.panel}}><Text style={{color:colors.blue,fontWeight:'900'}}>CC</Text></Pressable>
      <Pressable onPress={togglePlayback} accessibilityLabel={playing ? 'Pause radio' : 'Resume radio'} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.ink, fontWeight: '900' }}>{loading ? '…' : playing ? 'Ⅱ' : '▶'}</Text>
      </Pressable>
      <Pressable onPress={stop} accessibilityLabel="Stop radio" style={{ padding: 7 }}><Text style={{ color: colors.muted, fontSize: 16 }}>×</Text></Pressable>
    </View>
  );
}

export function PageHeader({ eyebrow, title, description, right }: { eyebrow?: string; title: string; description?: string; right?: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 22, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={{ color: colors.blue, fontSize: 12, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8 }}>{eyebrow}</Text> : null}
        <Text style={{ color: colors.white, fontSize: 34, lineHeight: 40, fontWeight: '900', letterSpacing: -1.2 }}>{title}</Text>
        {description ? <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 7, maxWidth: 720 }}>{description}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function AppShell({ children }: React.PropsWithChildren) {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const router = useRouter();
  const pathname=usePathname();
  const [search, setSearch] = React.useState('');
  const submit = () => { if (search.trim()) router.push({ pathname: '/search', params: { q: search.trim() } }); };

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.ink }}>
      {wide ? (
        <View style={{ width: 238, paddingTop: 30, paddingHorizontal: 17, borderRightWidth: 1, borderRightColor: colors.line, backgroundColor: '#111A28' }}>
          <View style={{ marginBottom: 36, paddingHorizontal: 8 }}><BrandMark /></View>
          <Text style={{ color: '#718198', fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginHorizontal: 12, marginBottom: 10 }}>DISCOVER</Text>
          <View style={{ gap: 5 }}>{navigation.map((item) => <NavLink key={item.href} {...item} />)}</View>
          <NavLink href="/captions" label="Live captions" icon="CC" />
          <View style={{ flex: 1 }} />
          <Link href="/settings" asChild><Pressable style={{ padding: 13, marginBottom: 18, borderRadius: 14, backgroundColor: '#172434' }}><Text style={{ color: colors.muted, fontWeight: '700' }}>⚙  Settings</Text></Pressable></Link>
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ minHeight: 76, paddingHorizontal: wide ? 32 : 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#223043', gap: 12 }}>
          {!wide ? <BrandMark /> : <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>Find something good to watch or hear.</Text>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: wide ? 360 : 43, height: 42, borderRadius: 14, backgroundColor: colors.panel, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: '#2A3B50' }}>
              <Text style={{ color: colors.muted, fontSize: 18 }}>⌕</Text>
              {wide ? <TextInput value={search} onChangeText={setSearch} onSubmitEditing={submit} placeholder="Search radio, movies, places…" placeholderTextColor="#8290A2" returnKeyType="search" style={{ flex: 1, color: colors.white, fontSize: 14, paddingLeft: 8, outlineStyle: 'none' as never }} /> : null}
              {!wide ? <Pressable accessibilityLabel="Search" onPress={() => router.push('/search')} style={{ position: 'absolute', inset: 0 } as never} /> : null}
            </View>
            <Link href="/settings" asChild><Pressable style={{ width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.white }}>⚙</Text></Pressable></Link>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: wide ? 34 : 18, paddingTop: 28, paddingBottom: 18, maxWidth: 1450, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
          {pathname!=='/'?<Pressable accessibilityLabel="Go back" onPress={()=>router.canGoBack()?router.back():router.replace('/')} style={{alignSelf:'flex-start',paddingVertical:8,paddingRight:16,marginBottom:12}}><Text style={{color:colors.blue,fontSize:14,fontWeight:'800'}}>‹ Back</Text></Pressable>:null}
          {children}
        </ScrollView>
        <MiniPlayer />
        {!wide ? (
          <View style={{ flexDirection: 'row', gap: 3, paddingHorizontal: 5, paddingTop: 5, paddingBottom: 5, borderTopWidth: 1, borderTopColor: '#2A3A4E', backgroundColor: '#111A28' }}>
            {navigation.map((item) => <NavLink key={item.href} {...item} compact />)}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function ActionButton({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable onPress={onPress} style={({ pressed }) => ({ paddingHorizontal: 17, minHeight: 45, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: secondary ? colors.panelRaised : colors.yellow, borderWidth: secondary ? 1 : 0, borderColor: colors.line, opacity: pressed ? 0.84 : 1 })}><Text style={{ color: secondary ? colors.white : colors.ink, fontSize: 14, fontWeight: '900' }}>{label}</Text></Pressable>;
}
