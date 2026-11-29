import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Icon, Touch } from './Touch';
import { Txt } from './Txt';

// Pill-shaped segmented switch (Meal | Barcode | Label | Menu, History | Favorites).
export function Segment<K extends string>({
  options,
  value,
  onChange,
  style,
  dark,
  outline,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
  style?: StyleProp<ViewStyle>;
  dark?: boolean;
  // Outlined pill with a filled, checked selection (History | Favorites).
  outline?: boolean;
}) {
  if (outline) {
    return (
      <View style={[styles.outWrap, style]}>
        {options.map((o, i) => {
          const sel = o.key === value;
          return (
            <Touch
              key={o.key}
              feedback="none"
              onPress={() => onChange(o.key)}
              style={[styles.outOpt, i > 0 && styles.outSep, sel && styles.outSel]}
            >
              {sel ? <Icon name="check" size={22} color="#FFFFFF" style={{ marginRight: 6 }} /> : null}
              <Txt size={17} weight="medium" color="#FFFFFF" numberOfLines={1}>
                {o.label}
              </Txt>
            </Touch>
          );
        })}
      </View>
    );
  }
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
  outWrap: { flexDirection: 'row', borderRadius: 26, borderWidth: 1.5, borderColor: '#8A8A8C', overflow: 'hidden', height: 52 },
  outOpt: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  outSep: { borderLeftWidth: 1.5, borderLeftColor: '#8A8A8C' },
  outSel: { backgroundColor: '#5C7DA0' },
});
