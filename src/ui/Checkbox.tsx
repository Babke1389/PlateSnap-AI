import React from 'react';
import { View } from 'react-native';
import { colors } from '../theme';
import { Icon, Touch } from './Touch';

export function Checkbox({ checked, onChange, size = 22 }: { checked: boolean; onChange?: (v: boolean) => void; size?: number }) {
  const box = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 3,
        borderWidth: 2,
        borderColor: checked ? colors.accent : '#9A9AA0',
        backgroundColor: checked ? colors.accent : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {checked ? <Icon name="check-bold" size={size - 6} color="#0B2533" /> : null}
    </View>
  );
  if (!onChange) return box;
  return (
    <Touch feedback="none" hitSlop={10} onPress={() => onChange(!checked)}>
      {box}
    </Touch>
  );
}
