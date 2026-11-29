import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Touch } from './Touch';
import { Txt } from './Txt';

// Pill-shaped segmented switch (Meal | Barcode | Label | Menu, History | Favorites).
export function Segment<K extends string>({
  options,
  value,
  onChange,
  style,
  dark,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
  style?: StyleProp<ViewStyle>;
  dark?: boolean;
}) {
  return (
    <View style={[styles.wrap, dark && styles.wrapDark, style]}>
      {options.map((o) => {
        const sel = o.key === value;
        return (
          <Touch key={o.key} feedback="none" onPress={() => onChange(o.key)} style={[styles.opt, sel && styles.sel]}>
            <Txt size={15} weight={sel ? 'semibold' : 'regular'} color={sel ? colors.textPrimary : colors.textSecondary} numberOfLines={1}>
              {o.label}
            </Txt>
          </Touch>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: 22, padding: 3 },
  wrapDark: { backgroundColor: 'rgba(0,0,0,0.55)' },
  opt: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  sel: { backgroundColor: colors.selected },
});
