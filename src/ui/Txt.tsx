import React, { createContext, useContext } from 'react';
import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { colors } from '../theme';

export type Weight = 'regular' | 'medium' | 'semibold' | 'bold';

const WEIGHT: Record<Weight, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

// App Settings → Display & Accessibility → Text Size scales every Txt.
export const TextScaleContext = createContext(1);

export interface TxtProps extends Omit<TextProps, 'style'> {
  size?: number;
  weight?: Weight;
  color?: string;
  align?: TextStyle['textAlign'];
  lh?: number;
  style?: StyleProp<TextStyle>;
}

export function Txt({ size = 16, weight = 'regular', color = colors.textPrimary, align, lh, style, ...rest }: TxtProps) {
  const scale = useContext(TextScaleContext);
  return (
    <Text
      {...rest}
      style={[
        { fontSize: size * scale, fontWeight: WEIGHT[weight], color },
        align ? { textAlign: align } : null,
        lh ? { lineHeight: lh * scale } : null,
        style,
      ]}
    />
  );
}
