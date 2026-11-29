import React, { useId } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

// Linear gradient background drawn with react-native-svg (already a
// dependency) so no extra native module is needed.
export function Gradient({
  colors: stops,
  direction = 'diagonal',
  style,
  children,
}: {
  colors: string[];
  direction?: 'diagonal' | 'horizontal' | 'vertical';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const x2 = direction === 'vertical' ? '0' : '1';
  const y2 = direction === 'horizontal' ? '0' : '1';
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
            {stops.map((c, i) => (
              <Stop key={i} offset={stops.length === 1 ? 0 : i / (stops.length - 1)} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}
