import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { foodName, servingName } from '../src/food/names';
import { addDaysISO } from '../src/lib/calories';
import { fmtNum, shortDate } from '../src/lib/format';
import { useSelectedDate } from '../src/lib/selectedDate';
import { MEAL_TYPES, mealsOn } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { Meal, MealType } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { BottomLinks } from '../src/ui/BottomLinks';
import { CalendarModal } from '../src/ui/CalendarModal';
import { DateNav } from '../src/ui/DateNav';
import { FabCluster } from '../src/ui/Fab';
import { MealIcon } from '../src/ui/MealIcon';
import { MoreMenu, PopupMenu } from '../src/ui/MoreMenu';
import { ShortcutsSheet } from '../src/ui/ShortcutsSheet';
import { Toggle } from '../src/ui/Toggle';
import { Icon, IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Filter = 'all' | MealType;

export default function MealsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ focus?: MealType }>();
  const store = useStore();
  const { dateISO, setDateISO } = useSelectedDate();
  const [filter, setFilter] = useState<Filter>('all');
  const [expanded, setExpanded] = useState<Set<MealType>>(() => new Set(params.focus ? [params.focus] : MEAL_TYPES));
  const [titleMenu, setTitleMenu] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [shortcuts, setShortcuts] = useState<null | 'main' | 'calories'>(null);
  const [copyFrom, setCopyFrom] = useState<{ meals: Meal[] } | null>(null);
  const titleRef = useRef<View>(null);

  const dayMeals = mealsOn(store, dateISO);
  const complete = store.completedDays.includes(dateISO);
  const allOpen = expanded.size === MEAL_TYPES.length;

  const addFood = (mt: MealType) => router.push(`/food-search?date=${dateISO}&mealType=${mt}`);

  const copyMeals = (meals: Meal[], toDate: string) => {
    store.addMeals(
      meals.map(({ id: _id, createdAt: _c, ...rest }) => ({
        ...rest,
        dateISO: toDate,
      }))
    );
  };

  const deleteMeals = (meals: Meal[], title: string) => {
    if (!meals.length) return;
    Alert.alert(title, t('meals.deleteN', { count: meals.length, defaultValue_one: 'Delete {{count}} food?', defaultValue_other: 'Delete {{count}} foods?' }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.remove'), style: 'destructive', onPress: () => meals.forEach((m) => store.removeMeal(m.id)) },
    ]);
  };

  const saveAsMyMeal = (mt: MealType, meals: Meal[]) => {
    if (!meals.length) return;
    store.addSavedMeal(
      `${t(`mealType.${mt}`)} · ${shortDate(dateISO)}`,
      meals.map((m) => ({
        foodId: m.foodId,
        name: m.description,
        brand: m.brand,
        servings: m.servings ?? 1,
        servingLabel: m.servingLabel,
        calories: m.calories,
        proteinG: m.proteinG,
        carbsG: m.carbsG,
        fatG: m.fatG,
        micros: m.micros,
      }))
    );
    Alert.alert(t('meals.savedTitle', 'Saved to My Meals'), t('meals.savedBody', 'Find it under Manage My Foods → My Meals.'));
  };

  const filterLabel = (f: Filter) => (f === 'all' ? t('meals.allMeals', 'All Meals') : f === 'snack' ? t('dash.snacks', 'Snacks') : t(`mealType.${f}`));
  const shown = filter === 'all' ? MEAL_TYPES : [filter];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="menu"
        center={
          <View ref={titleRef} collapsable={false} style={{ flex: 1, paddingLeft: 8 }}>
            <Touch onPress={() => titleRef.current?.measureInWindow((x, y, w, h) => setTitleMenu({ x, y, w: 0, h }))} style={styles.titleBtn}>
              <Txt size={21} weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
                {filterLabel(filter)}
              </Txt>
              <Icon name="menu-down" size={26} />
            </Touch>
          </View>
        }
        premium
        right={
          <>
            <IconBtn
              name={allOpen ? 'unfold-less-horizontal' : 'unfold-more-horizontal'}
              onPress={() => setExpanded(allOpen ? new Set() : new Set(MEAL_TYPES))}
            />
            <MoreMenu
              color={colors.textPrimary}
              items={[
                { label: t('meals.dayReport', 'Day Food Report'), onPress: () => router.push(`/day-report?date=${dateISO}`) },
                { label: t('meals.analysis', 'Daily Analysis'), onPress: () => router.push(`/analysis?date=${dateISO}`) },
                { label: t('meals.copyDay', 'Copy Day To…'), onPress: () => setCopyFrom({ meals: dayMeals }) },
                { label: t('meals.deleteDay', 'Delete Day Log'), onPress: () => deleteMeals(dayMeals, shortDate(dateISO)), destructive: true },
              ]}
            />
          </>
        }
        below={<DateNav dateISO={dateISO} onChange={setDateISO} />}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {shown.map((mt) => {
          const items = dayMeals.filter((m) => (m.mealType ?? 'snack') === mt);
          const kcal = items.reduce((a, m) => a + m.calories, 0);
          const open = expanded.has(mt) && items.length > 0;
          return (
            <View key={mt}>
              <Touch
                feedback="ripple"
                onPress={() => {
                  if (!items.length) return addFood(mt);
                  setExpanded((s) => {
                    const n = new Set(s);
                    if (n.has(mt)) n.delete(mt);
                    else n.add(mt);
                    return n;
                  });
                }}
                style={styles.mealRow}
              >
                <MealIcon type={mt} size={34} />
                <Txt size={18} weight="medium" style={{ flex: 1, marginLeft: 30 }}>
                  {mt === 'snack' ? t('dash.snacks', 'Snacks') : t(`mealType.${mt}`)}
                </Txt>
                {kcal > 0 ? (
                  <Txt size={17} color={colors.accent} style={{ marginRight: 8 }}>
                    {fmtNum(kcal)}
                  </Txt>
                ) : null}
                {items.length ? <Icon name={open ? 'chevron-up' : 'chevron-down'} size={24} color="#8E8E93" /> : null}
                <MoreMenu
                  items={[
                    { label: t('meals.addFood', 'Add Food'), onPress: () => addFood(mt) },
                    { label: t('shortcuts.mealScan', 'Meal Scan'), onPress: () => router.push(`/scan?mode=meal&date=${dateISO}&mealType=${mt}`) },
                    { label: t('shortcuts.describe', 'Describe Food'), onPress: () => router.push(`/food-search?tab=describe&date=${dateISO}&mealType=${mt}`) },
                    ...(items.length
                      ? [
                          { label: t('meals.copyTomorrow', 'Copy to Tomorrow'), onPress: () => copyMeals(items, addDaysISO(dateISO, 1)) },
                          { label: t('meals.copyTo', 'Copy To…'), onPress: () => setCopyFrom({ meals: items }) },
                          { label: t('meals.saveMyMeal', 'Save as My Meal'), onPress: () => saveAsMyMeal(mt, items) },
                          { label: t('meals.deleteAll', 'Delete All'), onPress: () => deleteMeals(items, t(`mealType.${mt}`)), destructive: true },
                        ]
                      : []),
                  ]}
                />
              </Touch>
              {open
                ? items.map((m) => (
                    <Touch
                      key={m.id}
                      feedback="ripple"
                      onPress={() => router.push(`/food/${encodeURIComponent(m.foodId ?? m.id)}?entry=${m.id}`)}
                      onLongPress={() =>
                        Alert.alert(m.description, undefined, [
                          { text: t('meals.copyTomorrow', 'Copy to Tomorrow'), onPress: () => copyMeals([m], addDaysISO(dateISO, 1)) },
                          { text: t('common.remove'), style: 'destructive', onPress: () => store.removeMeal(m.id) },
                          { text: t('common.cancel'), style: 'cancel' },
                        ])
                      }
                      style={styles.entry}
                    >
                      <Txt size={24} style={{ width: 40, textAlign: 'center' }}>
                        {m.emoji ?? (m.source === 'photo' ? '📸' : m.source === 'quick' ? '🔥' : '🍽️')}
                      </Txt>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Txt size={16} numberOfLines={1}>
                          {foodName({ id: m.foodId ?? m.id, name: m.description })}
                        </Txt>
                        <Txt size={13} color={colors.textMuted} numberOfLines={1}>
                          {m.servingLabel ? `${fmtNum(m.servings ?? 1, 2)} × ${servingName(m.servingLabel)}` : m.brand ?? t(`meals.source.${m.source}`, m.source)}
                        </Txt>
                      </View>
                      <Txt size={16} color={colors.textPrimary}>
                        {fmtNum(m.calories)}
                      </Txt>
                    </Touch>
                  ))
                : null}
              {open ? (
                <Touch onPress={() => addFood(mt)} style={styles.addRow}>
                  <Icon name="plus" size={20} color={colors.accent} />
                  <Txt size={15} color={colors.accent} style={{ marginLeft: 8 }}>
                    {t('meals.addFood', 'Add Food')}
                  </Txt>
                </Touch>
              ) : null}
              <View style={styles.divider} />
            </View>
          );
        })}

        <View style={styles.completeRow}>
          <Icon name="pencil" size={26} color="#8E8E93" />
          <Txt size={17} style={{ flex: 1, marginLeft: 22 }}>
            {t('meals.completeDay', 'Complete Day Food Log')}
          </Txt>
          <Toggle value={complete} onChange={(v) => store.setDayComplete(dateISO, v)} />
        </View>
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 22 }}>
          <Link label={t('meals.suggest', 'Suggest Meals')} size={17} weight="regular" onPress={() => router.push(`/recipes?suggest=1&date=${dateISO}`)} />
        </View>
      </ScrollView>
      <FabCluster bottom={60 + insets.bottom + 14} secondaryIcon="creation" onSecondary={() => router.push(`/scan?mode=meal&date=${dateISO}`)} onPlus={() => setShortcuts('main')} />
      <BottomLinks
        links={[
          { label: t('common.help', 'Help'), onPress: () => router.push('/help?topic=meals') },
          { label: t('meals.myFoods', 'My Foods'), onPress: () => router.push('/my-foods') },
          { label: t('meals.custom', 'Custom'), onPress: () => router.push(`/custom-food?date=${dateISO}`) },
          { label: t('meals.quick', 'Quick'), onPress: () => setShortcuts('calories') },
        ]}
      />
      <PopupMenu
        anchor={titleMenu}
        onClose={() => setTitleMenu(null)}
        items={(['all', ...MEAL_TYPES] as Filter[]).map((f) => ({ label: filterLabel(f), onPress: () => setFilter(f) }))}
      />
      <ShortcutsSheet visible={shortcuts !== null} initialPanel={shortcuts ?? 'main'} onClose={() => setShortcuts(null)} dateISO={dateISO} />
      <CalendarModal
        visible={copyFrom !== null}
        value={addDaysISO(dateISO, 1)}
        onClose={() => setCopyFrom(null)}
        onSelect={(d) => {
          if (copyFrom) copyMeals(copyFrom.meals, d);
          setCopyFrom(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  titleBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  mealRow: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingLeft: 17, paddingRight: 4 },
  entry: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 14, paddingRight: 18 },
  addRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 66, paddingVertical: 12 },
  divider: { height: 1, backgroundColor: colors.divider },
  completeRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 16, minHeight: 64, marginTop: 8 },
});
