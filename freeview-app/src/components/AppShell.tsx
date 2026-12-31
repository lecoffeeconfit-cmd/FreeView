import React from 'react';
import { Link, usePathname, useRouter } from 'expo-router';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { colors, shadow } from '../theme';
import { useRadioPlayer } from '../state/RadioPlayerContext';
import { isHttpUrl } from '../services/urls';
import { MediaIcon, type MediaIconName } from './MediaIcon';

const navigation: { href:string; label:string; short?:string; icon:MediaIconName }[] = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/live-tv', label: 'Live TV', icon: 'tv' },
  { href: '/movies', label: 'Movies', icon: 'film' },
  { href: '/radio', label: 'Radio', icon: 'radio' },
  { href: '/explore', label: 'Explore', icon: 'globe' },
  { href: '/library', label: 'My Library', short: 'Library', icon: 'library' },
];

// Navigation accents use the same brand colors as the rest of FreeView.
const navColors = {
  surface: colors.inkSoft,
  hover: '#242A2E',
  selection: colors.tint,
  selectionLine: colors.tintLine,
  accent: colors.accent,
};

function useReduceMotion() {
  const [reduce, setReduce] = React.useState(() =>
    Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  React.useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setReduce(query.matches);
      update();
      query.addEventListener?.('change', update);
      return () => query.removeEventListener?.('change', update);
    }
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduce(value); }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return reduce;
}

function useNavFeedback(reduceMotion: boolean) {
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const highlight = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(1)).current;
  const engaged = hovered || focused || pressed;
  React.useEffect(() => {
    const options = { duration: reduceMotion ? 0 : 160, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web', isInteraction: false };
    const animation = Animated.parallel([
      Animated.timing(highlight, { ...options, toValue: engaged ? 1 : 0 }),
      Animated.timing(scale, { ...options, toValue: pressed && !reduceMotion ? .96 : 1 }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [engaged, pressed, reduceMotion, highlight, scale]);
  return {
    highlight, scale, focused, engaged,
    handlers: {
      onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false),
      onFocus: () => setFocused(true), onBlur: () => setFocused(false),
      onPressIn: () => setPressed(true), onPressOut: () => setPressed(false),
    }
  };
}

function BrandMark({ compact = false, narrow = false }: { compact?: boolean; narrow?: boolean }) {
  const logoWidth = compact ? (narrow ? 124 : 148) : 184;
  return <Image
    accessibilityLabel="FreeView"
    source={require('../assets/freeview-logo.png')}
    resizeMode="contain"
    style={{ width: logoWidth, height: logoWidth / 3, borderRadius: 9 }}
  />;
}

function NavLink({ href, label, short, icon, compact = false, reduceMotion }: { href: string; label: string; short?:string; icon: MediaIconName; compact?: boolean; reduceMotion: boolean }) {
  const pathname = usePathname();
  const active = pathname === href || (href==='/movies'&&pathname==='/movie') || (href==='/radio'&&pathname.startsWith('/station/')) || (href==='/explore'&&pathname.startsWith('/country/'));
  const feedback = useNavFeedback(reduceMotion);
  const selection = React.useRef(new Animated.Value(active && reduceMotion ? 1 : 0)).current;
  React.useEffect(() => {
    const animation = Animated.timing(selection, {
      toValue: active ? 1 : 0, duration: reduceMotion ? 0 : 240,
      easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [active, reduceMotion, selection]);
  const iconColor = active ? navColors.accent : feedback.engaged ? colors.white : colors.muted;
  return <Link href={href as never} asChild>
    <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityState={{selected:active}} {...feedback.handlers} style={{flex:compact?1:undefined,minWidth:0}}>
      <Animated.View style={{
        flexDirection:compact?'column':'row',alignItems:'center',justifyContent:compact?'center':'flex-start',
        gap:compact?3:10,minHeight:compact?64:48,paddingHorizontal:compact?2:10,borderRadius:12,
        borderWidth:1,borderColor:feedback.focused?navColors.accent:'transparent',
        transform:[{scale:feedback.scale}],overflow:'hidden',
      }}>
        <Animated.View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderRadius:11,backgroundColor:navColors.hover,opacity:feedback.highlight}}/>
        {!compact?<Animated.View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderRadius:11,backgroundColor:navColors.selection,borderWidth:1,borderColor:navColors.selectionLine,opacity:selection}}/>:null}
        {!compact?<Animated.View pointerEvents="none" style={{position:'absolute',left:0,top:12,bottom:12,width:3,borderTopRightRadius:4,borderBottomRightRadius:4,backgroundColor:navColors.accent,opacity:selection,transform:[{scaleY:selection}]}}/>:null}
        <Animated.View style={{width:compact?40:33,height:compact?31:33,borderRadius:compact?16:10,alignItems:'center',justifyContent:'center',transform:[{translateY:compact&&!reduceMotion?feedback.highlight.interpolate({inputRange:[0,1],outputRange:[0,-1.5]}):0}]}}>
          <Animated.View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderRadius:compact?16:10,backgroundColor:compact?navColors.selection:'#2B444B',opacity:selection,transform:[{scale:selection.interpolate({inputRange:[0,1],outputRange:[.8,1]})}]}}/>
          <View style={{position:'relative',zIndex:1}}><MediaIcon name={icon} color={iconColor} size={21}/></View>
        </Animated.View>
        <Text numberOfLines={1} style={{color:active?colors.white:feedback.engaged?colors.white:colors.muted,fontSize:compact?10:14,fontWeight:active?'800':'600',flexShrink:1}}>{compact?short||label:label}</Text>
        {compact?<Animated.View pointerEvents="none" style={{height:2,width:17,borderRadius:2,backgroundColor:navColors.accent,opacity:selection,transform:[{scaleX:selection}]}}/>:null}
      </Animated.View>
    </Pressable>
  </Link>;
}

function NavIconButton({ icon, label, onPress, reduceMotion, active = false, size = 42 }: { icon: MediaIconName; label: string; onPress: () => void; reduceMotion: boolean; active?: boolean; size?: number }) {
  const feedback = useNavFeedback(reduceMotion);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} {...feedback.handlers} onPress={onPress} style={{width:size,height:size}}>
    <Animated.View style={{flex:1,borderRadius:14,backgroundColor:active?navColors.selection:navColors.surface,borderWidth:1,borderColor:feedback.focused||active?navColors.selectionLine:colors.line,alignItems:'center',justifyContent:'center',overflow:'hidden',transform:[{scale:feedback.scale}]}}>
      <Animated.View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderRadius:13,backgroundColor:active?navColors.selectionLine:navColors.hover,opacity:feedback.highlight}}/>
      <View style={{position:'relative',zIndex:1}}><MediaIcon name={icon} color={active?navColors.accent:colors.white} size={20}/></View>
    </Animated.View>
  </Pressable>;
}

function MiniPlayer() {
  const { currentStation, playing, loading, error, togglePlayback, stop } = useRadioPlayer();
  const router = useRouter();
  if (!currentStation) return null;
  return <View style={{ marginHorizontal: 12, marginBottom: 9, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panelRaised, padding: 11, flexDirection:'row', alignItems:'center', gap:10, ...shadow }}>
    {isHttpUrl(currentStation.favicon) ? <Image source={{uri:currentStation.favicon}} style={{width:42,height:42,borderRadius:9,backgroundColor:colors.field}}/> : <View style={{ width:42,height:42,borderRadius:9,backgroundColor:colors.tint,alignItems:'center',justifyContent:'center' }}><MediaIcon name="radio" color={colors.accent}/></View>}
    <Pressable onPress={() => router.push('/radio')} style={{ flex: 1, minWidth:0 }}>
      <View style={{flexDirection:'row',alignItems:'center',gap:6}}><View style={{width:6,height:6,borderRadius:3,backgroundColor:playing?colors.accent:colors.muted}}/><Text numberOfLines={1} style={{color:colors.white,fontSize:14,fontWeight:'800',flex:1}}>{currentStation.name}</Text></View>
      <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11, marginTop:3 }}>{error || (loading ? 'Connecting…' : playing ? 'Playing · ' : 'Paused · ') + (currentStation.country || 'Live radio')}</Text>
    </Pressable>
    <Pressable onPress={()=>router.push('/captions')} accessibilityLabel="Live captions" style={{padding:9,borderRadius:9,backgroundColor:colors.field}}><MediaIcon name="captions" color={colors.blue} size={20}/></Pressable>
    <Pressable onPress={togglePlayback} accessibilityLabel={playing ? 'Pause radio' : 'Resume radio'} style={{ width:40,height:40,borderRadius:20,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center' }}>
      {loading?<Text style={{color:colors.ink,fontWeight:'900'}}>…</Text>:<MediaIcon name={playing?'pause':'play'} color={colors.ink} size={22}/>}
    </Pressable>
    <Pressable onPress={stop} accessibilityLabel="Stop radio" style={{padding:7}}><MediaIcon name="close" color={colors.muted} size={19}/></Pressable>
  </View>;
}

export function PageHeader({ eyebrow, title, description, right }: { eyebrow?: string; title: string; description?: string; right?: React.ReactNode }) {
  const {width}=useWindowDimensions();
  return <View style={{ marginBottom:26,flexDirection:'row',alignItems:'flex-end',flexWrap:'wrap',gap:14 }}>
    <View style={{ flex:1,minWidth:width<500?'100%':220 }}>
      {eyebrow?<View style={{flexDirection:'row',alignItems:'center',gap:7,marginBottom:10}}><View style={{width:19,height:2,borderRadius:2,backgroundColor:colors.accent}}/><Text style={{color:colors.accent,fontSize:11,fontWeight:'800',letterSpacing:1,textTransform:'uppercase'}}>{eyebrow}</Text></View>:null}
      <Text accessibilityRole="header" style={{color:colors.white,fontSize:width>=700?37:29,lineHeight:width>=700?44:35,fontWeight:'800',letterSpacing:-1.25}}>{title}</Text>
      {description?<Text style={{color:colors.muted,fontSize:14,lineHeight:22,marginTop:8,maxWidth:760}}>{description}</Text>:null}
    </View>
    {right}
  </View>;
}

export function AppShell({ children }: React.PropsWithChildren) {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const narrow = width < 360;
  const reduceMotion = useReduceMotion();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = React.useState('');
  const [searchFocused, setSearchFocused] = React.useState(false);
  const submit = () => { if (search.trim()) router.push({ pathname: '/search', params: { q: search.trim() } }); };
  const section = navigation.find(item=>item.href===pathname)?.label || (pathname==='/captions'?'Live captions':'FreeView');
  const controlSize = narrow ? 38 : 42;
  return <View style={{ flex:1,flexDirection:'row',backgroundColor:colors.ink }}>
    {wide?<View style={{width:216,borderRightWidth:1,borderRightColor:'#2B3034',backgroundColor:navColors.surface}}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{flexGrow:1,paddingTop:19,paddingHorizontal:12,paddingBottom:19}}>
        <Link href="/" asChild><Pressable accessibilityRole="link" accessibilityLabel="FreeView home" style={{marginBottom:24,alignItems:'center'}}><BrandMark/></Pressable></Link>
        <Text style={{color:colors.muted,fontSize:11,fontWeight:'700',letterSpacing:.8,marginHorizontal:12,marginBottom:8}}>Browse</Text>
        <View style={{gap:5}}>{navigation.slice(0,5).map(item=><NavLink key={item.href} {...item} reduceMotion={reduceMotion}/>)}</View>
        <View style={{height:1,backgroundColor:'#2B3034',marginHorizontal:10,marginVertical:17}}/>
        <Text style={{color:colors.muted,fontSize:11,fontWeight:'700',letterSpacing:.8,marginHorizontal:12,marginBottom:8}}>Your space</Text>
        <View style={{gap:5}}><NavLink {...navigation[5]} reduceMotion={reduceMotion}/><NavLink href="/captions" label="Live captions" icon="captions" reduceMotion={reduceMotion}/><NavLink href="/settings" label="Settings" icon="settings" reduceMotion={reduceMotion}/></View>
        <View style={{flex:1,minHeight:18}}/>
        <Text style={{color:colors.muted,fontSize:11,lineHeight:16,marginHorizontal:12}}>Entertainment without borders</Text>
      </ScrollView>
    </View>:null}
    <View style={{flex:1,minWidth:0}}>
      <View style={{minHeight:72,paddingHorizontal:wide?28:narrow?10:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#2B3034',gap:narrow?6:12,backgroundColor:colors.ink}}>
        {!wide?<Link href="/" asChild><Pressable accessibilityRole="link" accessibilityLabel="FreeView home"><BrandMark compact narrow={narrow}/></Pressable></Link>:<Text style={{color:colors.white,fontSize:18,fontWeight:'700',letterSpacing:-.35}}>{section}</Text>}
        <View style={{flexDirection:'row',alignItems:'center',gap:narrow?5:8}}>
          {wide?<View style={{width:Math.min(460,width-650),height:44,borderRadius:23,backgroundColor:navColors.surface,flexDirection:'row',alignItems:'center',paddingHorizontal:14,gap:10,borderWidth:1,borderColor:searchFocused?navColors.accent:colors.line}}><MediaIcon name="search" color={searchFocused?navColors.accent:colors.muted} size={20}/><TextInput accessibilityLabel="Search FreeView" value={search} onChangeText={setSearch} onSubmitEditing={submit} onFocus={()=>setSearchFocused(true)} onBlur={()=>setSearchFocused(false)} placeholder="Search stations, films, countries…" placeholderTextColor={colors.muted} returnKeyType="search" style={{flex:1,minWidth:0,color:colors.white,fontSize:14}}/><Pressable accessibilityRole="button" onPress={submit} accessibilityLabel="Submit search" style={{padding:5}}><MediaIcon name="arrow" color={navColors.accent} size={17}/></Pressable></View>:<NavIconButton icon="search" label="Search" onPress={()=>router.push('/search')} reduceMotion={reduceMotion} active={pathname==='/search'} size={controlSize}/>}
          <NavIconButton icon="captions" label="Live captions" onPress={()=>router.push('/captions')} reduceMotion={reduceMotion} active={pathname==='/captions'} size={controlSize}/>
          <NavIconButton icon="settings" label="Settings" onPress={()=>router.push('/settings')} reduceMotion={reduceMotion} active={pathname==='/settings'} size={controlSize}/>
        </View>
      </View>
      <ScrollView contentContainerStyle={{paddingHorizontal:wide?28:16,paddingTop:wide?26:18,paddingBottom:28,maxWidth:1440,width:'100%',alignSelf:'center'}} keyboardShouldPersistTaps="handled">
        {pathname!=='/'?<Pressable accessibilityLabel="Go back" onPress={()=>router.canGoBack()?router.back():router.replace('/')} style={{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:8,paddingRight:16,marginBottom:12}}><MediaIcon name="back" color={colors.muted} size={18}/><Text style={{color:colors.muted,fontSize:13,fontWeight:'700'}}>Back</Text></Pressable>:null}
        {children}
      </ScrollView>
      <MiniPlayer/>
      {!wide?<View style={{flexDirection:'row',gap:2,paddingHorizontal:4,paddingTop:4,paddingBottom:5,borderTopWidth:1,borderTopColor:'#2B3034',backgroundColor:navColors.surface}}>{navigation.map(item=><NavLink key={item.href} {...item} compact reduceMotion={reduceMotion}/>)}</View>:null}
    </View>
  </View>;
}

export function ActionButton({label,onPress,secondary=false}:{label:string;onPress:()=>void;secondary?:boolean}) {
  return <Pressable onPress={onPress} style={({pressed})=>({paddingHorizontal:18,minHeight:45,borderRadius:23,alignItems:'center',justifyContent:'center',backgroundColor:secondary?colors.panelRaised:colors.accent,borderWidth:secondary?1:0,borderColor:colors.line,opacity:pressed?.84:1})}><Text style={{color:secondary?colors.white:colors.ink,fontSize:14,fontWeight:'800'}}>{label}</Text></Pressable>;
}
