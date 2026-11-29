import React from 'react';
import { ActivityIndicator, StyleProp, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName, Touch } from './Touch';
import { Txt } from './Txt';

type Variant = 'filled' | 'outline' | 'green' | 'tonal' | 'danger' | 'white';

const BG: Record<Variant, string> = {
  filled: colors.accent,
  outline: 'transparent',
  green: '#22C55E',
  tonal: colors.surfaceAlt,
  danger: colors.red,
  white: '#FFFFFF',
};

const FG: Record<Variant, string> = {
  filled: '#FFFFFF',
  outline: colors.accent,
  green: '#FFFFFF',
  tonal: colors.textPrimary,
  danger: '#FFFFFF',
  white: '#111111',
};

export function PillButton({
  label,
  onPress,
  variant = 'filled',
  size = 'md',
  icon,
  disabled,
  loading,
  flex,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  flex?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const h = size === 'sm' ? 34 : size === 'lg' ? 50 : 42;
  const fg = FG[variant];
  return (
    <Touch
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        {
          height: h,
          borderRadius: h / 2,
          paddingHorizontal: size === 'sm' ? 14 : 22,
          backgroundColor: BG[variant],
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        },
        variant === 'outline' ? { borderWidth: 1.5, borderColor: colors.accent } : null,
        flex ? { flex: 1 } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {icon ? <Icon name={icon} size={size === 'sm' ? 18 : 20} color={fg} style={{ marginRight: 8 }} /> : null}
          <Txt size={size === 'sm' ? 14 : 17} weight="medium" color={fg} numberOfLines={1}>
            {label}
          </Txt>
        </View>
      )}
    </Touch>
  );
}
