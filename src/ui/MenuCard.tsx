import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName, Touch } from './Touch';
import { Txt } from './Txt';

export interface MenuItemDef {
  key: string;
  icon: IconName;
  color: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress: () => void;
}

// A rounded card of icon + title + subtitle rows (Diet Tools / Me tabs).
export function MenuCard({ items, style }: { items: MenuItemDef[]; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]}>
      {items.map((it) => (
        <Touch key={it.key} feedback="ripple" onPress={it.onPress} style={styles.row}>
          <View style={[styles.circle, { borderColor: it.color }]}>
            <Icon name={it.icon} size={26} color={it.color} />
          </View>
          <View style={{ flex: 1, marginLeft: 18 }}>
            <Txt size={18}>{it.title}</Txt>
            {it.subtitle ? (
              <Txt size={15} color={colors.textMuted} style={{ marginTop: 2 }} lh={20}>
                {it.subtitle}
              </Txt>
            ) : null}
          </View>
          {it.right}
        </Touch>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 12, marginHorizontal: 8, marginTop: 8, overflow: 'hidden', paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, minHeight: 72 },
  circle: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
