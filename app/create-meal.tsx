import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scaleFood } from '../src/data/foods';
import { itemFromFood } from '../src/lib/foodLog';
import { FoodPicker } from '../src/food/FoodPicker';
import { foodName, servingName } from '../src/food/names';
import { inferMealType } from '../src/lib/calories';
import { fmtNum } from '../src/lib/format';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { FoodItem, MealType, SavedMealItem } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Chip } from '../src/ui/Chip';
import { Field, num } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { IconBtn } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function CreateMeal() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const store = useStore();
  const { dateISO } = useSelectedDate();
  const existing = params.id ? store.savedMeals.find((m) => m.id === params.id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [items, setItems] = useState<SavedMealItem[]>(existing?.items ?? []);
  const [picking, setPicking] = useState(false);
  const [pending, setPending] = useState<FoodItem | null>(null);
  const [amount, setAmount] = useState('1');
  const [mealType, setMealType] = useState<MealType>(inferMealType());
  const total = items.reduce((a, i) => a + i.calories, 0);

  const save = (andLog: boolean) => {
    const finalName = name.trim() || t('createMeal.untitled', 'My meal');
    if (existing) store.removeSavedMeal(existing.id);
    store.addSavedMeal(finalName, items);
    if (andLog) {
      store.addMeals(
        items.map((i) => ({
          source: 'meal' as const,
          description: i.name,
          brand: i.brand,
          foodId: i.foodId,
          servings: i.servings,
          servingLabel: i.servingLabel,
          calories: i.calories,
          proteinG: i.proteinG,
          carbsG: i.carbsG,
          fatG: i.fatG,
          micros: i.micros,
          mealType,
          dateISO,
        }))
      );
    }
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={existing ? t('createMeal.edit', 'Edit Meal') : t('foodSearch.createMeal', 'Create Meal')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        <Field label={t('createMeal.name', 'Meal name')} value={name} onChangeText={setName} autoCapitalize="sentences" />
        <View style={styles.head}>
          <Txt size={17} weight="medium" style={{ flex: 1 }}>
            {t('createMeal.foods', 'Foods')}
          </Txt>
          <Txt size={16} color={colors.green}>
            {fmtNum(total)} {t('food.calsShort', 'cals')}
          </Txt>
        </View>
        {items.map((i, idx) => (
          <View key={`${i.foodId}-${idx}`} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Txt size={16}>{i.name}</Txt>
              <Txt size={13} color={colors.textMuted}>
                {fmtNum(i.servings, 2)} × {servingName(i.servingLabel ?? '1 serving')} · P {fmtNum(i.proteinG, 1)} C {fmtNum(i.carbsG, 1)} F {fmtNum(i.fatG, 1)}
              </Txt>
            </View>
            <Txt size={16} color={colors.green} style={{ marginRight: 4 }}>
              {fmtNum(i.calories)}
            </Txt>
            <IconBtn name="close" size={20} color={colors.textMuted} box={36} onPress={() => setItems((s) => s.filter((_, j) => j !== idx))} />
          </View>
        ))}
        <PillButton label={t('createMeal.addFood', 'Add Food')} icon="plus" variant="outline" style={{ marginTop: 14 }} onPress={() => setPicking(true)} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 20 }}>
          {MEALS.map((m) => (
            <Chip key={m} label={t(`mealType.${m}`)} selected={m === mealType} onPress={() => setMealType(m)} />
          ))}
        </View>
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <PillButton label={t('common.save')} variant="outline" size="lg" disabled={!items.length} onPress={() => save(false)} style={{ marginRight: 12 }} />
        <PillButton label={t('createMeal.saveLog', 'Save & Log')} variant="green" size="lg" flex disabled={!items.length} onPress={() => save(true)} />
      </View>

      <Sheet visible={picking} onClose={() => { setPicking(false); setPending(null); }} title={pending ? foodName(pending) : t('createMeal.addFood', 'Add Food')}>
        <View style={{ padding: 12 }}>
          {pending ? (
            <View>
              <Field label={servingName(pending.serving.label)} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" suffix="×" autoFocus notchBg={colors.surface} />
              <Txt size={15} color={colors.green} style={{ marginTop: 10 }}>
                {fmtNum(scaleFood(pending, pending.serving, num(amount)).calories)} {t('food.calsShort', 'cals')}
              </Txt>
              <PillButton
                label={t('createMeal.add', 'Add')}
                style={{ marginTop: 14 }}
                disabled={!(num(amount) > 0)}
                onPress={() => {
                  setItems((s) => [...s, itemFromFood(pending, num(amount))]);
                  setPending(null);
                  setAmount('1');
                  setPicking(false);
                }}
              />
            </View>
          ) : (
            <FoodPicker onPick={(f) => setPending(f)} />
          )}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.divider },
});
