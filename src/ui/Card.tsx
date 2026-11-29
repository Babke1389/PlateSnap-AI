import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { IconName, Icon, Touch } from './Touch';
import { Txt } from './Txt';

export function MCard({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Touch onPress={onPress} feedback="ripple" style={[styles.card, style]}>
        {children}
      </Touch>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

// Outlined circle with a colored glyph, as used on Dashboard cards and plan rows.
export function IconCircle({
  name,
  color,
  size = 44,
  fill,
  border,
}: {
  name: IconName;
  color: string;
  size?: number;
  fill?: string;
  border?: string;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: border ?? color,
        backgroundColor: fill ?? 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} size={size * 0.56} color={color} />
    </View>
  );
}

export function CardTitle({
  title,
  left,
  right,
  onPress,
  size = 17,
}: {
  title: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onPress?: () => void;
  size?: number;
}) {
  const body = (
    <View style={styles.titleRow}>
      {left ? <View style={{ marginRight: 16 }}>{left}</View> : null}
      <Txt size={size} weight="medium" style={{ flex: 1 }}>
        {title}
      </Txt>
      {right}
    </View>
  );
  return onPress ? <Touch onPress={onPress}>{body}</Touch> : body;
}

export function SectionTitle({ title, right, style }: { title: string; right?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.section, style]}>
      <Txt size={19} weight="semibold" style={{ flex: 1 }}>
        {title}
      </Txt>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginHorizontal: 8,
    marginTop: 8,
    padding: 16,
    overflow: 'hidden',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 40 },
  section: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 20, paddingBottom: 8 },
});
