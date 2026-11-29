import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { MealType } from '../lib/types';
import { colors, radius } from '../theme';

const COLOR: Record<MealType, string> = {
  breakfast: colors.orange,
  lunch: colors.blue,
  dinner: colors.pink,
  snack: colors.yellow,
};

export function MealTypeBadge({ type }: { type: MealType }) {
  const { t } = useTranslation();
  const color = COLOR[type];
  return (
    <View style={[styles.badge, { backgroundColor: color + '1F', borderColor: color + '55' }]}>
      <Text style={[styles.text, { color }]}>{t(`mealType.${type}`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 3,
  },
  text: { fontSize: 10, fontWeight: '700' },
});
