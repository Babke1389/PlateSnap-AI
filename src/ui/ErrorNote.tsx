import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Icon } from './Touch';
import { Txt } from './Txt';

export function ErrorNote({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-start',
          backgroundColor: 'rgba(247,134,58,0.12)',
          borderRadius: 10,
          padding: 12,
          marginTop: 12,
        },
        style,
      ]}
    >
      <Icon name="alert-circle-outline" size={20} color={colors.orange} style={{ marginRight: 10, marginTop: 1 }} />
      <Txt size={15} color="#F4C9A8" style={{ flex: 1 }} lh={20}>
        {text}
      </Txt>
    </View>
  );
}
