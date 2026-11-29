import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { fmtNum } from '../lib/format';
import { mealFromFood, rememberFood } from '../lib/foodLog';
import { itemToFood, Recognition } from '../lib/recognize';
import { useStore } from '../lib/store';
import { MealSource, MealType } from '../lib/types';
import { colors } from '../theme';
import { PillButton } from '../ui/PillButton';
import { Txt } from '../ui/Txt';
import { FoodRow } from './FoodRow';

// Review step after Describe / Meal Scan / Voice: every recognized food is
// pre-checked; uncheck what's wrong, tap one to fix its portion, then log.
export function RecognizedList({
  result,
  mealType,
  dateISO,
  source,
  photoUri,
  onReset,
  onLogged,
}: {
  result: Recognition;
  mealType: MealType;
  dateISO: string;
  source: MealSource;
  photoUri?: string;
  onReset: () => void;
  onLogged: () => void;
}) {
  const { t } = useTranslation();
  const { addMeals } = useStore();
  const [foods] = useState(() => result.items.map((it, i) => itemToFood(it, i)));
  const [checked, setChecked] = useState<Set<number>>(() => new Set(foods.map((_, i) => i)));
  const total = foods.reduce((a, f, i) => a + (checked.has(i) ? f.calories : 0), 0);

  const log = () => {
    const picked = foods.filter((_, i) => checked.has(i));
    addMeals(
      picked.map((f, i) => ({
        ...mealFromFood(f, f.serving, 1, mealType, dateISO, source),
        ...(i === 0 && photoUri ? { photoUri } : {}),
      }))
    );
    onLogged();
  };

  return (
    <View>
      <View style={styles.head}>
        <Txt size={18} weight="semibold" style={{ flex: 1 }} numberOfLines={2}>
          {result.mealName || t('recognize.found', 'We found')}
        </Txt>
        <Txt size={18} color={colors.green}>
          {fmtNum(total)} {t('food.calsShort', 'cals')}
        </Txt>
      </View>
      <Txt size={14} color={colors.textMuted} style={{ paddingHorizontal: 16, marginBottom: 6 }} lh={19}>
        {t('recognize.review', 'Check the foods and portions. Tap a food to adjust it before logging.')}
      </Txt>
      {foods.map((f, i) => (
        <FoodRow
          key={f.id}
          food={f}
          checked={checked.has(i)}
          onCheck={(v) =>
            setChecked((s) => {
              const n = new Set(s);
              if (v) n.add(i);
              else n.delete(i);
              return n;
            })
          }
          onPress={() => {
            rememberFood(f);
            router.push(`/food/${encodeURIComponent(f.id)}?date=${dateISO}&mealType=${mealType}&source=${source}`);
          }}
        />
      ))}
      <View style={styles.actions}>
        <PillButton label={t('recognize.again', 'Start Over')} variant="outline" flex onPress={onReset} />
        <View style={{ width: 12 }} />
        <PillButton
          label={t('recognize.logN', { count: checked.size, defaultValue_one: 'Log {{count}} Food', defaultValue_other: 'Log {{count}} Foods' })}
          variant="green"
          flex
          disabled={checked.size === 0}
          onPress={log}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  actions: { flexDirection: 'row', padding: 16 },
});
