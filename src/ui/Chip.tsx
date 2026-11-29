import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Icon, IconName, Touch } from './Touch';
import { Txt } from './Txt';

export function Chip({
  label,
  selected,
  onPress,
  icon,
  color,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = color ?? (selected ? colors.selected : 'transparent');
  return (
    <Touch
      onPress={onPress}
      disabled={!onPress}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          height: 34,
          paddingHorizontal: 14,
          borderRadius: 8,
          borderWidth: color ? 0 : 1,
          borderColor: selected ? colors.selected : '#48484A',
          backgroundColor: bg,
          marginRight: 8,
          marginBottom: 8,
        },
        style,
      ]}
    >
      {selected && !color ? <Icon name="check" size={16} color={colors.textPrimary} style={{ marginRight: 6 }} /> : null}
      {icon ? <Icon name={icon} size={16} color={colors.textPrimary} style={{ marginRight: 6 }} /> : null}
      <Txt size={14} color={color ? '#111' : colors.textPrimary}>
        {label}
      </Txt>
    </Touch>
  );
}
