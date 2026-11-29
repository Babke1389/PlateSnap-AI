import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Divider } from '../ui/Divider';
import { Icon, IconName, Link, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

// "( icon )  Title                >" block with body and a divider, as on
// MyNetDiary's My Plan overview.
export function PlanSection({
  icon,
  iconColor,
  title,
  onPress,
  children,
  style,
  divider = true,
}: {
  icon?: IconName;
  iconColor?: string;
  title?: string;
  onPress?: () => void;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  divider?: boolean;
}) {
  return (
    <View>
      <View style={[styles.section, style]}>
        {title ? (
          <Touch onPress={onPress} disabled={!onPress} feedback="none" style={styles.head}>
            {icon ? (
              <View style={[styles.circle, { borderColor: iconColor ?? colors.accent }]}>
                <Icon name={icon} size={24} color={iconColor ?? colors.accent} />
              </View>
            ) : null}
            <Txt size={18} weight="medium" style={{ flex: 1, marginLeft: icon ? 18 : 0 }}>
              {title}
            </Txt>
            {onPress ? <Icon name="chevron-right" size={24} color={colors.accent} /> : null}
          </Touch>
        ) : null}
        {children}
      </View>
      {divider ? <Divider /> : null}
    </View>
  );
}

export function Row({ label, value, onPress, valueSize = 17 }: { label: string; value: string; onPress?: () => void; valueSize?: number }) {
  const body = (
    <View style={styles.row}>
      <Txt size={17} style={{ flex: 1 }}>
        {label}
      </Txt>
      <Txt size={valueSize} color={colors.accent}>
        {value}
      </Txt>
    </View>
  );
  return onPress ? (
    <Touch onPress={onPress} feedback="none">
      {body}
    </Touch>
  ) : (
    body
  );
}

export function RightLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <View style={{ alignItems: 'flex-end', paddingHorizontal: 16, paddingVertical: 14 }}>
      <Link label={label} size={17} weight="regular" onPress={onPress} />
    </View>
  );
}

export function Stepper({ value, onMinus, onPlus, label }: { value: string; onMinus: () => void; onPlus: () => void; label?: string }) {
  return (
    <View style={styles.stepper}>
      <Touch onPress={onMinus} style={styles.stepBtn} hitSlop={6}>
        <Icon name="minus" size={22} color={colors.textPrimary} />
      </Touch>
      <View style={{ minWidth: 70, alignItems: 'center' }}>
        <Txt size={20} weight="semibold" color={colors.accent}>
          {value}
        </Txt>
        {label ? (
          <Txt size={12} color={colors.textMuted}>
            {label}
          </Txt>
        ) : null}
      </View>
      <Touch onPress={onPlus} style={styles.stepBtn} hitSlop={6}>
        <Icon name="plus" size={22} color={colors.textPrimary} />
      </Touch>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, paddingVertical: 16 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  circle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
});
