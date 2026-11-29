import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inferMealType } from '../src/lib/calories';
import { mealFromFood, resolveFood, takePendingLabel } from '../src/lib/foodLog';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { MealType, MicronutrientValues } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Chip } from '../src/ui/Chip';
import { Field, num } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { Txt } from '../src/ui/Txt';

type Key =
  | 'calories'
  | 'fatG'
  | 'saturatedFatG'
  | 'transFatG'
  | 'cholesterolMg'
  | 'sodiumMg'
  | 'carbsG'
  | 'fiberG'
  | 'sugarG'
  | 'proteinG'
  | 'vitaminDMcg'
  | 'calciumMg'
  | 'ironMg'
  | 'potassiumMg';

const FIELDS: { key: Key; label: string; unit: string; indent?: boolean; required?: boolean }[] = [
  { key: 'calories', label: 'Calories', unit: '', required: true },
  { key: 'fatG', label: 'Total Fat', unit: 'g' },
  { key: 'saturatedFatG', label: 'Saturated Fat', unit: 'g', indent: true },
  { key: 'transFatG', label: 'Trans Fat', unit: 'g', indent: true },
  { key: 'cholesterolMg', label: 'Cholesterol', unit: 'mg' },
  { key: 'sodiumMg', label: 'Sodium', unit: 'mg' },
  { key: 'carbsG', label: 'Total Carbs', unit: 'g' },
  { key: 'fiberG', label: 'Dietary Fiber', unit: 'g', indent: true },
  { key: 'sugarG', label: 'Total Sugars', unit: 'g', indent: true },
  { key: 'proteinG', label: 'Protein', unit: 'g' },
  { key: 'vitaminDMcg', label: 'Vitamin D', unit: 'mcg' },
  { key: 'calciumMg', label: 'Calcium', unit: 'mg' },
  { key: 'ironMg', label: 'Iron', unit: 'mg' },
  { key: 'potassiumMg', label: 'Potassium', unit: 'mg' },
];

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function CustomFoodScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string; mealType?: MealType; from?: string; edit?: string; label?: string }>();
  const store = useStore();
  const { dateISO: selectedDate } = useSelectedDate();
  const dateISO = params.date ?? selectedDate;

  const initial = useMemo(() => {
    const vals: Record<string, string> = {};
    let name = '';
    let brand = '';
    let servingLabel = '1 serving';
    let grams = '';
    const source = params.edit
      ? store.customFoods.find((f) => f.id === params.edit)
      : params.from
        ? resolveFood(store, decodeURIComponent(params.from))
        : undefined;
    const l = params.label ? takePendingLabel() : null;
    if (l) {
      name = l.name;
      brand = l.brand;
      servingLabel = l.servingLabel;
      grams = l.servingGrams ? String(l.servingGrams) : '';
      for (const f of FIELDS) {
        const v = (l as unknown as Record<string, number | undefined>)[f.key];
        if (typeof v === 'number' && (v > 0 || f.key === 'calories')) vals[f.key] = String(v);
      }
    } else if (source) {
      name = source.name;
      brand = source.brand ?? '';
      servingLabel = source.serving.label;
      grams = source.serving.grams ? String(source.serving.grams) : '';
      vals.calories = String(source.calories);
      vals.fatG = String(source.fatG);
      vals.carbsG = String(source.carbsG);
      vals.proteinG = String(source.proteinG);
      for (const f of FIELDS) {
        const v = source.micros?.[f.key as keyof MicronutrientValues];
        if (typeof v === 'number') vals[f.key] = String(v);
      }
    }
    return { vals, name, brand, servingLabel, grams };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [name, setName] = useState(initial.name);
  const [brand, setBrand] = useState(initial.brand);
  const [servingLabel, setServingLabel] = useState(initial.servingLabel);
  const [grams, setGrams] = useState(initial.grams);
  const [vals, setVals] = useState<Record<string, string>>(initial.vals);
  const [mealType, setMealType] = useState<MealType>(params.mealType ?? inferMealType());
  const editing = !!params.edit;

  const valid = name.trim().length > 0 && vals.calories !== undefined && vals.calories !== '';

  const build = () => {
    const micros: MicronutrientValues = {};
    for (const f of FIELDS) {
      if (['calories', 'fatG', 'carbsG', 'proteinG'].includes(f.key)) continue;
      if (vals[f.key] !== undefined && vals[f.key] !== '') (micros as Record<string, number>)[f.key] = num(vals[f.key]);
    }
    const g = num(grams);
    return {
      name: name.trim(),
      brand: brand.trim() || undefined,
      emoji: '🥫',
      serving: { label: servingLabel.trim() || '1 serving', grams: g > 0 ? g : undefined },
      servings: g > 0 ? [{ label: servingLabel.trim() || '1 serving', grams: g }, { label: '100 g', grams: 100 }] : undefined,
      calories: Math.round(num(vals.calories ?? '0')),
      fatG: num(vals.fatG ?? '0'),
      carbsG: num(vals.carbsG ?? '0'),
      proteinG: num(vals.proteinG ?? '0'),
      micros,
    };
  };

  const save = (andLog: boolean) => {
    const data = build();
    if (editing) {
      store.updateCustomFood(params.edit!, data);
      router.back();
      return;
    }
    const food = store.addCustomFood(data);
    if (andLog) store.addMeal(mealFromFood(food, food.serving, 1, mealType, dateISO, params.label ? 'label' : 'custom'));
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={editing ? t('custom.editTitle', 'Edit Custom Food') : t('custom.title', 'Create Custom Food')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
          <Field label={t('custom.name', 'Food name')} value={name} onChangeText={setName} autoCapitalize="sentences" />
          <Field label={t('custom.brand', 'Brand (optional)')} value={brand} onChangeText={setBrand} style={{ marginTop: 12 }} />
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <Field label={t('custom.serving', 'Serving size')} value={servingLabel} onChangeText={setServingLabel} style={{ flex: 1.4, marginRight: 8 }} />
            <Field label={t('custom.grams', 'Weight')} value={grams} onChangeText={setGrams} keyboardType="decimal-pad" suffix="g" style={{ flex: 1 }} />
          </View>

          <View style={styles.label}>
            <Txt size={22} weight="bold">
              {t('nutrition.facts', 'Nutrition Facts')}
            </Txt>
            <Txt size={13} color={colors.textMuted} style={{ marginBottom: 6 }}>
              {t('custom.perServing', 'Amount per serving')}
            </Txt>
            {FIELDS.map((f) => (
              <View key={f.key} style={[styles.labelRow, f.key === 'calories' && styles.calRow]}>
                <Txt
                  size={f.key === 'calories' ? 18 : 15}
                  weight={f.indent ? 'regular' : 'semibold'}
                  style={{ flex: 1, marginLeft: f.indent ? 16 : 0 }}
                >
                  {t(`custom.field.${f.key}`, f.label)}
                </Txt>
                <Field
                  value={vals[f.key] ?? ''}
                  onChangeText={(v) => setVals((s) => ({ ...s, [f.key]: v }))}
                  keyboardType="decimal-pad"
                  suffix={f.unit}
                  notchBg={colors.surface}
                  style={{ width: 130, paddingTop: 0 }}
                />
              </View>
            ))}
          </View>

          {!editing ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 16 }}>
              {MEALS.map((m) => (
                <Chip key={m} label={t(`mealType.${m}`)} selected={m === mealType} onPress={() => setMealType(m)} />
              ))}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        {editing ? (
          <PillButton label={t('common.save')} size="lg" flex disabled={!valid} onPress={() => save(false)} />
        ) : (
          <>
            <PillButton label={t('custom.createOnly', 'Create')} variant="outline" size="lg" disabled={!valid} onPress={() => save(false)} style={{ marginRight: 12 }} />
            <PillButton label={t('custom.createLog', 'Create & Log Food')} variant="green" size="lg" flex disabled={!valid} onPress={() => save(true)} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: 20, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
  labelRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.divider, paddingVertical: 4 },
  calRow: { borderTopWidth: 6, borderTopColor: colors.textPrimary, paddingVertical: 8 },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
