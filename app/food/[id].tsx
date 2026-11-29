import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scaleFood } from '../../src/data/foods';
import { MacroPie, macroPercents } from '../../src/food/MacroPie';
import { foodName, servingName } from '../../src/food/names';
import { NutritionTable } from '../../src/food/NutritionTable';
import { inferMealType } from '../../src/lib/calories';
import { fmtNum } from '../../src/lib/format';
import { foodFromMeal, mealFromFood, parseAmount, resolveFood, servingsOf } from '../../src/lib/foodLog';
import { useSelectedDate } from '../../src/lib/selectedDate';
import { useStore } from '../../src/lib/store';
import { MealSource, MealType } from '../../src/lib/types';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { Chip } from '../../src/ui/Chip';
import { DateNav } from '../../src/ui/DateNav';
import { EmptyState } from '../../src/ui/EmptyState';
import { MoreMenu } from '../../src/ui/MoreMenu';
import { PillButton } from '../../src/ui/PillButton';
import { IconBtn } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function FoodDetail() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; date?: string; mealType?: MealType; entry?: string; source?: MealSource }>();
  const store = useStore();
  const { dateISO: selectedDate } = useSelectedDate();
  const editing = params.entry ? store.meals.find((m) => m.id === params.entry) : undefined;

  const food = useMemo(() => {
    if (editing) return (editing.foodId && resolveFood(store, editing.foodId)) || foodFromMeal(editing);
    return resolveFood(store, decodeURIComponent(params.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, editing?.id]);

  const servings = useMemo(() => (food ? servingsOf(food) : []), [food]);
  const [servingIdx, setServingIdx] = useState(() => {
    if (!editing) return 0;
    const i = servings.findIndex((s) => s.label === editing.servingLabel);
    return i >= 0 ? i : 0;
  });
  const [amountText, setAmountText] = useState(() => (editing?.servings ? String(editing.servings) : '1'));
  const [mealType, setMealType] = useState<MealType>(editing?.mealType ?? params.mealType ?? inferMealType());
  const [dateISO, setDateISO] = useState(editing?.dateISO ?? params.date ?? selectedDate);

  if (!food) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={t('food.title', 'Food')} />
        <EmptyState icon="food-off-outline" text={t('food.missing', 'This food is no longer available.')} />
      </View>
    );
  }

  const serving = servings[servingIdx] ?? food.serving;
  const amount = parseAmount(amountText);
  const n = scaleFood(food, serving, amount);
  const pct = macroPercents(n.carbsG, n.proteinG, n.fatG);
  const fav = store.isFavoriteFood(food.id);
  const valid = amount > 0;

  const save = () => {
    const meal = mealFromFood(food, serving, amount, mealType, dateISO, editing?.source ?? params.source ?? 'search');
    if (editing) {
      store.updateMeal(editing.id, { ...meal, photoUri: editing.photoUri, createdAt: editing.createdAt });
    } else {
      store.addMeal(meal);
    }
    router.back();
  };

  const remove = () => {
    if (!editing) return;
    const doIt = () => {
      store.removeMeal(editing.id);
      router.back();
    };
    if (!store.settings.confirmBeforeDelete) return doIt();
    Alert.alert(t('food.deleteQ', 'Delete this food from your log?'), foodName(food), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.remove'), style: 'destructive', onPress: doIt },
    ]);
  };

  const menu = [
    {
      label: t('food.copyCustom', 'Copy as Custom Food'),
      onPress: () => router.push(`/custom-food?from=${encodeURIComponent(food.id)}`),
    },
    { label: t('food.compare', 'Compare with Another Food'), onPress: () => router.push(`/compare?a=${encodeURIComponent(food.id)}`) },
    ...(editing ? [{ label: t('common.remove'), onPress: remove, destructive: true }] : []),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={editing ? t('food.editTitle', 'Edit Food') : t('food.logTitle', 'Log Food')}
        right={
          <>
            <IconBtn name={fav ? 'star' : 'star-outline'} color={fav ? colors.yellow : colors.textPrimary} onPress={() => store.toggleFavoriteFood(food)} />
            <MoreMenu items={menu} color={colors.textPrimary} />
          </>
        }
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.head}>
          <Txt size={46}>{food.emoji ?? '🍽️'}</Txt>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Txt size={21} weight="semibold" lh={26}>
              {foodName(food)}
            </Txt>
            <Txt size={15} color={colors.textMuted} style={{ marginTop: 2 }}>
              {food.brand ?? (food.id.startsWith('db:') ? t('food.generic', 'Generic') : food.id.startsWith('ai:') ? t('food.aiEstimate', 'AI estimate') : '')}
            </Txt>
          </View>
        </View>

        <View style={styles.block}>
          <View style={styles.amountRow}>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              selectTextOnFocus
              style={styles.amount}
            />
            <Txt size={17} color={colors.textSecondary} style={{ flex: 1, marginLeft: 12 }} numberOfLines={2}>
              × {servingName(serving.label)}
              {serving.grams && serving.label !== 'g' ? ` (${fmtNum(serving.grams * Math.max(amount, 0))} g)` : ''}
            </Txt>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
            {servings.map((s, i) => (
              <Chip
                key={`${s.label}-${i}`}
                label={servingName(s.label)}
                selected={i === servingIdx}
                onPress={() => {
                  if (s.label === 'g' && serving.label !== 'g') setAmountText(String(Math.round((serving.grams ?? 100) * Math.max(amount, 1))));
                  else if (s.label !== 'g' && serving.label === 'g') setAmountText('1');
                  setServingIdx(i);
                }}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.block}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MEALS.map((m) => (
              <Chip key={m} label={t(`mealType.${m}`)} selected={m === mealType} onPress={() => setMealType(m)} />
            ))}
          </View>
          <DateNav dateISO={dateISO} onChange={setDateISO} />
        </View>

        <View style={styles.summary}>
          <View style={{ flex: 1 }}>
            <Txt size={44} color={colors.green} weight="medium">
              {fmtNum(n.calories)}
            </Txt>
            <Txt size={16} color={colors.textSecondary}>
              {t('food.calories', 'calories')}
            </Txt>
            <View style={{ marginTop: 14 }}>
              <MacroLine color={colors.carbs} label={t('dash.tCarbs', 'T. Carbs')} g={n.carbsG} pct={pct.carbs} />
              <MacroLine color={colors.protein} label={t('common.protein')} g={n.proteinG} pct={pct.protein} />
              <MacroLine color={colors.fat} label={t('common.fat')} g={n.fatG} pct={pct.fat} />
            </View>
          </View>
          <MacroPie carbsG={n.carbsG} proteinG={n.proteinG} fatG={n.fatG} size={120} />
        </View>

        <NutritionTable calories={n.calories} fatG={n.fatG} carbsG={n.carbsG} proteinG={n.proteinG} micros={n.micros} />
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        {editing ? <PillButton label={t('common.remove')} variant="tonal" onPress={remove} style={{ marginRight: 12 }} /> : null}
        <PillButton
          label={editing ? t('common.save') : t('food.logCals', 'Log {{n}} cals', { n: fmtNum(n.calories) })}
          variant="green"
          size="lg"
          flex
          disabled={!valid}
          onPress={save}
        />
      </View>
    </View>
  );
}

function MacroLine({ color, label, g, pct }: { color: string; label: string; g: number; pct: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 3 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color, marginRight: 8 }} />
      <Txt size={15} style={{ width: 84 }}>
        {label}
      </Txt>
      <Txt size={15} weight="semibold">
        {fmtNum(g, 1)}g
      </Txt>
      <Txt size={14} color={colors.textMuted}>
        {'  '}
        {pct}%
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  block: { marginHorizontal: 12, marginBottom: 10, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
  amountRow: { flexDirection: 'row', alignItems: 'center' },
  amount: {
    minWidth: 90,
    height: 52,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.accent,
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  summary: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12, padding: 16, borderRadius: 12, backgroundColor: colors.surface },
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
