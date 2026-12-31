import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {colors} from '../theme';
import {BAND_OPTIONS,type BandFilter} from '../services/radioBands';

export function RadioBandPicker({value,onChange,compact=false}:{value:BandFilter;onChange:(band:BandFilter)=>void;compact?:boolean}){
  return <View accessibilityLabel="Radio broadcast type" style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:16}}>
    {BAND_OPTIONS.map(item=>{
      const active=value===item.id;
      return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:active}} accessibilityLabel={item.label+', '+item.hint} onPress={()=>onChange(item.id)}
        style={({pressed})=>({flexGrow:compact?0:1,minWidth:compact?undefined:94,backgroundColor:active?colors.tint:'#1C1F22',borderRadius:15,borderWidth:1,borderColor:active?colors.blue:'#363C3F',paddingHorizontal:compact?11:13,paddingVertical:compact?10:13,opacity:pressed?.82:1})}>
        <View style={{flexDirection:'row',alignItems:'center',gap:7}}>
          <Text style={{color:active?colors.blue:colors.muted,fontSize:compact?16:21,fontWeight:'900'}}>{item.icon}</Text>
          <Text style={{color:active?colors.white:colors.muted,fontSize:compact?12:13,fontWeight:'900'}}>{item.label}</Text>
        </View>
        {!compact?<Text style={{color:'#A9B3B6',fontSize:10,marginTop:5}}>{item.hint}</Text>:null}
      </Pressable>;
    })}
  </View>;
}
