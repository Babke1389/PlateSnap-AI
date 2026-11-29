import React from 'react';
import { View } from 'react-native';
import { MealType } from '../lib/types';
import { Icon, IconName } from './Touch';

export const MEAL_STYLE: Record<MealType, { icon: IconName; color: string; ring: string }> = {
  breakfast: { icon: 'weather-sunset-up', color: '#F1CBCA', ring: '#C98E8C' },
  lunch: { icon: 'white-balance-sunny', color: '#FAEB84', ring: '#A49E62' },
  dinner: { icon: 'weather-night', color: '#9CF3FD', ring: '#4F8FA0' },
  snack: { icon: 'food-apple', color: '#B7FF98', ring: '#4F9A44' },
};

export function MealIcon({ type, size = 34 }: { type: MealType; size?: number }) {
  const s = MEAL_STYLE[type];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: s.ring,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={s.icon} size={size * 0.62} color={s.color} />
    </View>
  );
}
