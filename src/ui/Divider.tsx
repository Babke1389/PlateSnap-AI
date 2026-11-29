import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

export function Divider({ color = colors.divider, inset = 0, style }: { color?: string; inset?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: color, marginLeft: inset }, style]} />;
}
