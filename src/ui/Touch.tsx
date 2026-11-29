import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { colors } from '../theme';
import { Txt, Weight } from './Txt';

export type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface TouchProps {
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  feedback?: 'opacity' | 'ripple' | 'none';
  hitSlop?: number;
  accessibilityLabel?: string;
  onLayout?: (e: LayoutChangeEvent) => void;
  children?: React.ReactNode;
}

// Every touchable in the app goes through RNGH's Pressable: core RN's
// Pressable measures its own hit region in JS, and on Fabric that region can
// go stale for flex-sized views so only part of the view responds (see
// components/Button.tsx). RNGH attaches a native recognizer to the view.
export function Touch({
  onPress,
  onLongPress,
  disabled,
  style,
  feedback = 'opacity',
  hitSlop,
  accessibilityLabel,
  onLayout,
  children,
}: TouchProps) {
  return (
    <Pressable
      onPress={onPress ? () => onPress() : undefined}
      onLongPress={onLongPress ? () => onLongPress() : undefined}
      disabled={disabled}
      hitSlop={hitSlop}
      collapsable={false}
      onLayout={onLayout}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={feedback === 'ripple' ? { color: 'rgba(255,255,255,0.10)' } : undefined}
      style={({ pressed }) => [
        style,
        pressed && feedback === 'opacity' ? { opacity: 0.55 } : null,
        disabled ? { opacity: 0.4 } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function IconBtn({
  name,
  onPress,
  size = 24,
  color = colors.textPrimary,
  box = 44,
  style,
  disabled,
  accessibilityLabel,
}: {
  name: IconName;
  onPress?: () => void;
  size?: number;
  color?: string;
  box?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Touch
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityLabel={accessibilityLabel}
      style={[{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <MaterialCommunityIcons name={name} size={size} color={color} />
    </Touch>
  );
}

export function Link({
  label,
  onPress,
  size = 16,
  color = colors.accent,
  weight = 'medium',
  style,
  disabled,
}: {
  label: string;
  onPress?: () => void;
  size?: number;
  color?: string;
  weight?: Weight;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Touch onPress={onPress} hitSlop={8} style={style} disabled={disabled}>
      <Txt size={size} color={color} weight={weight}>
        {label}
      </Txt>
    </Touch>
  );
}

export function Icon({ name, size = 24, color = colors.textPrimary, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} style={style as never} />;
}
