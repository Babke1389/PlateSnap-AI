import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { recommendedMenu, menuDay } from '../src/data/menus';
import { RECIPES, recipeById, recipeNutrition } from '../src/data/recipes';
import { addDaysISO, todayISO, weekDatesISO } from '../src/lib/calories';
import { fmtNum, shortDate, weekdayShort } from '../src/lib/format';
import { mealFromFood, recipeAsFood } from '../src/lib/foodLog';
import { getEffectiveTargets } from '../src/lib/nutrients';
import { budgetForDate, MEAL_TYPES } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { MealType, PlannedMeal } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Chip } from '../src/ui/Chip';
import { MealIcon } from '../src/ui/MealIcon';
import { MoreMenu } from '../src/ui/MoreMenu';
import { SearchBar } from '../src/ui/SearchBar';
import { Sheet } from '../src/ui/Sheet';
import { IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function PlannerScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ recipe?: string }>();
  const store = useStore();
  const [anchor, setAnchor] = useState(todayISO());
  const week = weekDatesISO(anchor);
  const [adding, setAdding] = useState<{ dateISO: string; mealType: MealType } | null>(null);
  const [pendingRecipe, setPendingRecipe] = useState<string | null>(params.recipe ?? null);
  const [q, setQ] = useState('');

  useEffect(() => {
    if (params.recipe) setAdding({ dateISO: todayISO(), mealType: (recipeById(params.recipe)?.section as MealType) ?? 'dinner' });
  }, [params.recipe]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return RECIPES.filter((r) => !s || t(`recipes.${r.id}.name`, r.name).toLowerCase().includes(s) || r.name.toLowerCase().includes(s));
  }, [q, t]);

  const plan = (dateISO: string, mealType: MealType, recipeId: string, servings = 1) => {
    const r = recipeById(recipeId);
    if (!r) return;
    const n = recipeNutrition(r);
    store.addPlannedMeal({
      dateISO,
      mealType,
      name: r.name,
      recipeId,
      servings,
      calories: Math.round(n.calories * servings),
      proteinG: Math.round(n.proteinG * servings),
      carbsG: Math.round(n.carbsG * servings),
      fatG: Math.round(n.fatG * servings),
    });
  };

  const logPlanned = (p: PlannedMeal) => {
    const food = p.recipeId ? recipeAsFood(p.recipeId) : undefined;
    if (food) store.addMeal(mealFromFood(food, food.serving, p.servings, p.mealType, p.dateISO, 'planner'));
    else
      store.addMeal({ source: 'planner', description: p.name, calories: p.calories, proteinG: p.proteinG, carbsG: p.carbsG, fatG: p.fatG, mealType: p.mealType, dateISO: p.dateISO });
    store.removePlannedMeal(p.id);
  };

  const fillWeek = () => {
    const budget = getEffectiveTargets(store.targets, store.customGoals).calories;
    const menu = recommendedMenu(budget);
    week.forEach((d, i) => {
      if (store.plannedMeals.some((p) => p.dateISO === d)) return;
      menuDay(menu, i).forEach((it) => plan(d, it.mealType, it.recipe.id, it.servings));
    });
  };

  const shopWeek = () => {
    const items: string[] = [];
    for (const p of store.plannedMeals.filter((x) => x.dateISO >= week[0] && x.dateISO <= week[6])) {
      const r = p.recipeId ? recipeById(p.recipeId) : undefined;
      if (r) items.push(...r.ingredients.map((i, idx) => t(`recipes.${r.id}.ing${idx}`, i.label)));
      else items.push(p.name);
    }
    store.addShoppingItems(items);
    Alert.alert(t('recipes.addedShopping', 'Added to Shopping List'), t('recipes.addedShoppingBody', '{{n}} ingredients added.', { n: items.length }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="menu"
        title={t('dietTools.planner', 'Meal Planner')}
        right={
          <MoreMenu
            color={colors.textPrimary}
            items={[
              { label: t('planner.fillWeek', 'Fill Week from Premium Menu'), onPress: fillWeek },
              { label: t('planner.shopWeek', 'Add Week to Shopping List'), onPress: shopWeek },
              { label: t('me.shopping', 'Shopping List'), onPress: () => router.push('/shopping') },
            ]}
          />
        }
        below={
          <View style={styles.weekNav}>
            <IconBtn name="chevron-left" size={30} onPress={() => setAnchor(addDaysISO(anchor, -7))} />
            <Txt size={17} weight="semibold" style={{ minWidth: 170, textAlign: 'center' }}>
              {shortDate(week[0])} – {shortDate(week[6])}
            </Txt>
            <IconBtn name="chevron-right" size={30} onPress={() => setAnchor(addDaysISO(anchor, 7))} />
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {week.map((d) => {
          const planned = store.plannedMeals.filter((p) => p.dateISO === d);
          const kcal = planned.reduce((a, p) => a + p.calories, 0);
          const budget = budgetForDate(store, d);
          return (
            <View key={d} style={styles.day}>
              <View style={styles.dayHead}>
                <Txt size={17} weight="semibold" style={{ flex: 1 }} color={d === todayISO() ? colors.accent : colors.textPrimary}>
                  {weekdayShort(d)}, {shortDate(d)}
                </Txt>
                <Txt size={15} color={kcal > budget ? colors.orange : colors.textSecondary}>
                  {fmtNum(kcal)} / {fmtNum(budget)} {t('dash.cals', 'cals')}
                </Txt>
              </View>
              {MEAL_TYPES.map((mt) => {
                const items = planned.filter((p) => p.mealType === mt);
                return (
                  <View key={mt} style={styles.mealRow}>
                    <MealIcon type={mt} size={28} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      {items.length ? (
                        items.map((p) => (
                          <Touch
                            key={p.id}
                            onPress={() => (p.recipeId ? router.push(`/recipe/${p.recipeId}`) : undefined)}
                            onLongPress={() =>
                              Alert.alert(p.name, undefined, [
                                { text: t('planner.logNow', 'Log Now'), onPress: () => logPlanned(p) },
                                { text: t('common.remove'), style: 'destructive', onPress: () => store.removePlannedMeal(p.id) },
                                { text: t('common.cancel'), style: 'cancel' },
                              ])
                            }
                            style={styles.item}
                          >
                            <Txt size={15} style={{ flex: 1 }} numberOfLines={1}>
                              {p.recipeId ? t(`recipes.${p.recipeId}.name`, p.name) : p.name}
                              {p.servings !== 1 ? ` × ${fmtNum(p.servings, 1)}` : ''}
                            </Txt>
                            <Txt size={14} color={colors.green}>
                              {fmtNum(p.calories)}
                            </Txt>
                          </Touch>
                        ))
                      ) : (
                        <Txt size={14} color={colors.textFaint}>
                          {mt === 'snack' ? t('dash.snacks', 'Snacks') : t(`mealType.${mt}`)}
                        </Txt>
                      )}
                    </View>
                    <IconBtn name="plus" size={22} color={colors.accent} box={36} onPress={() => setAdding({ dateISO: d, mealType: mt })} />
                  </View>
                );
              })}
              {planned.length ? (
                <View style={{ alignItems: 'flex-end', paddingTop: 6 }}>
                  <Link label={t('planner.logDay', "Log This Day's Plan")} size={15} onPress={() => planned.forEach(logPlanned)} />
                </View>
              ) : null}
            </View>
          );
        })}
        <Txt size={13} color={colors.textMuted} lh={18} style={{ padding: 16 }}>
          {t('planner.hint', 'Tap + to plan a recipe. Long-press a planned meal to log it or remove it.')}
        </Txt>
      </ScrollView>

      <Sheet visible={adding !== null} onClose={() => { setAdding(null); setPendingRecipe(null); }} title={adding ? `${t(`mealType.${adding.mealType}`)} · ${shortDate(adding.dateISO)}` : ''}>
        {adding ? (
          <View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingTop: 10 }}>
              {MEAL_TYPES.map((m) => (
                <Chip key={m} label={t(`mealType.${m}`)} selected={adding.mealType === m} onPress={() => setAdding({ ...adding, mealType: m })} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12 }}>
              {week.map((d) => (
                <Chip key={d} label={`${weekdayShort(d)} ${Number(d.slice(8))}`} selected={adding.dateISO === d} onPress={() => setAdding({ ...adding, dateISO: d })} />
              ))}
            </View>
            <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
              <SearchBar value={q} onChangeText={setQ} placeholder={t('recipes.searchPh', 'Search recipes or ingredients')} />
            </View>
            <FlatList
              style={{ maxHeight: 330 }}
              data={pendingRecipe ? [recipeById(pendingRecipe)!, ...list.filter((r) => r.id !== pendingRecipe)] : list}
              keyExtractor={(r) => r.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item: r }) => (
                <Touch
                  feedback="ripple"
                  onPress={() => {
                    plan(adding.dateISO, adding.mealType, r.id);
                    setAdding(null);
                    setPendingRecipe(null);
                  }}
                  style={styles.pick}
                >
                  <View style={[styles.pickIcon, { backgroundColor: r.color }]}>
                    <Txt size={22}>{r.emoji}</Txt>
                  </View>
                  <Txt size={16} style={{ flex: 1, marginLeft: 12 }} numberOfLines={1}>
                    {t(`recipes.${r.id}.name`, r.name)}
                  </Txt>
                  <Txt size={14} color={colors.green}>
                    {fmtNum(recipeNutrition(r).calories)}
                  </Txt>
                </Touch>
              )}
            />
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  weekNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 50 },
  day: { marginHorizontal: 10, marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: colors.surface },
  dayHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  mealRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, minHeight: 42 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 3 },
  pick: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8 },
  pickIcon: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
