import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { fmtNum } from '../lib/format';
import { FoodItem } from '../lib/types';
import { colors } from '../theme';
import { Checkbox } from '../ui/Checkbox';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { foodName, servingName } from './names';

// "☐ 🥗 Chicken caesar salad, Generic / 611cals / serving" — the MyNetDiary
// food list row.
export function FoodRow({
  food,
  onPress,
  checked,
  onCheck,
  right,
  subtitle,
}: {
  food: FoodItem;
  onPress: () => void;
  checked?: boolean;
  onCheck?: (v: boolean) => void;
  right?: React.ReactNode;
  subtitle?: string;
}) {
  const { t } = useTranslation();
  const origin = food.brand ?? (food.id.startsWith('db:') ? t('food.generic', 'Generic') : food.id.startsWith('c:') ? t('food.custom', 'Custom') : undefined);
  return (
    <Touch onPress={onPress} feedback="ripple" style={styles.row}>
      {onCheck ? (
        <View style={styles.check}>
          <Checkbox checked={!!checked} onChange={onCheck} />
        </View>
      ) : null}
      <View style={styles.emoji}>
        <Txt size={30}>{food.emoji ?? '🍽️'}</Txt>
      </View>
      <View style={{ flex: 1 }}>
        <Txt size={17} numberOfLines={2}>
          {foodName(food)}
          {origin ? (
            <Txt size={15} color={colors.textMuted}>
              {', '}
              {origin}
            </Txt>
          ) : null}
        </Txt>
        <Txt size={15} color={colors.textMuted} style={{ marginTop: 2 }} numberOfLines={1}>
          <Txt size={15} color={colors.green}>
            {fmtNum(food.calories)}
            {t('food.calsShort', 'cals')}
          </Txt>
          {' / '}
          {subtitle ?? servingName(food.serving.label)}
        </Txt>
      </View>
      {right}
    </Touch>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, minHeight: 64 },
  check: { width: 44, alignItems: 'center' },
  emoji: { width: 52, alignItems: 'center', marginRight: 10 },
});
