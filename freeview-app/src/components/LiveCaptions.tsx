import React from 'react';
import { Text, View } from 'react-native';
import { colors } from '../theme';

export function LiveCaptions() {
  return <View style={{padding:20,borderRadius:20,backgroundColor:colors.panel}}>
    <Text style={{color:colors.white,fontSize:19,fontWeight:'900'}}>Live captions on this device</Text>
    <Text style={{color:colors.muted,lineHeight:23,marginTop:8}}>Use your device's accessibility captions or the broadcaster player. FreeView's tab audio captions currently require a supported desktop browser.</Text>
  </View>;
}
