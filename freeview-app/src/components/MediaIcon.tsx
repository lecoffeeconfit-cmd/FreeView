import React from 'react';
import { Text } from 'react-native';
export type MediaIconName = 'home' | 'tv' | 'film' | 'radio' | 'globe' | 'library' | 'captions' | 'news' | 'settings' | 'search' | 'arrow' | 'play' | 'pause' | 'close' | 'back' | 'bookmark' | 'bookmarkFilled';
export type MediaIconProps = { name: MediaIconName; color: string; size?: number };
const symbols: Record<MediaIconName,string> = {home:'⌂',tv:'▣',film:'▤',radio:'◖',globe:'◎',library:'♡',captions:'CC',news:'▥',settings:'⚙',search:'⌕',arrow:'↗',play:'▶',pause:'Ⅱ',close:'×',back:'‹',bookmark:'☆',bookmarkFilled:'★'};
export function MediaIcon({name,color,size=22}: MediaIconProps) {
  return <Text accessibilityElementsHidden importantForAccessibility="no" style={{ color, fontSize:size, fontWeight:'700', lineHeight:size+3, textAlign:'center' }}>{symbols[name]}</Text>;
}
