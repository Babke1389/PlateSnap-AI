import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Divider } from './Divider';
import { Icon, IconName, Touch } from './Touch';
import { Txt, Weight } from './Txt';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  left?: React.ReactNode;
  value?: string;
  valueColor?: string;
  right?: React.ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  divider?: boolean;
  titleColor?: string;
  titleWeight?: Weight;
  titleSize?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

export function ListRow(p: ListRowProps) {
  const body = (
    <View style={[styles.row, p.style]}>
      {p.left ?? (p.icon ? <Icon name={p.icon} size={24} color={p.iconColor ?? colors.textPrimary} style={styles.icon} /> : null)}
      <View style={styles.texts}>
        <Txt size={p.titleSize ?? 16} weight={p.titleWeight ?? 'regular'} color={p.titleColor}>
          {p.title}
        </Txt>
        {p.subtitle ? (
          <Txt size={14} color={colors.textMuted} style={{ marginTop: 2 }}>
            {p.subtitle}
          </Txt>
        ) : null}
      </View>
      {p.value !== undefined ? (
        <Txt size={16} color={p.valueColor ?? colors.accent} style={styles.value}>
          {p.value}
        </Txt>
      ) : null}
      {p.right}
      {p.chevron ? <Icon name="chevron-right" size={24} color={colors.accent} style={{ marginLeft: 4 }} /> : null}
    </View>
  );
  return (
    <>
      {p.onPress || p.onLongPress ? (
        <Touch onPress={p.onPress} onLongPress={p.onLongPress} feedback="ripple" disabled={p.disabled}>
          {body}
        </Touch>
      ) : (
        body
      )}
      {p.divider ? <Divider /> : null}
    </>
  );
}

// Label on the left, value on the right (plan / info screens).
export function KV({
  label,
  value,
  valueColor = colors.accent,
  onPress,
  sub,
}: {
  label: string;
  value: string;
  valueColor?: string;
  onPress?: () => void;
  sub?: string;
}) {
  const body = (
    <View style={styles.kv}>
      <View style={{ flex: 1 }}>
        <Txt size={16}>{label}</Txt>
        {sub ? (
          <Txt size={13} color={colors.textMuted} style={{ marginTop: 2 }}>
            {sub}
          </Txt>
        ) : null}
      </View>
      <Txt size={16} color={valueColor} style={{ marginLeft: 12 }}>
        {value}
      </Txt>
    </View>
  );
  return onPress ? (
    <Touch onPress={onPress} feedback="ripple">
      {body}
    </Touch>
  ) : (
    body
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, minHeight: 56 },
  icon: { marginRight: 20 },
  texts: { flex: 1 },
  value: { marginLeft: 12 },
  kv: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, minHeight: 44 },
});
