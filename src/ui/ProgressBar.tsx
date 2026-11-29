import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

export function ProgressBar({
  value,
  max,
  color = colors.accent,
  track = colors.surfaceAlt,
  height = 4,
  style,
}: {
  value: number;
  max: number;
  color?: string;
  track?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(value / max, 1)) : 0;
  return (
    <View style={[{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }, style]}>
      <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}
