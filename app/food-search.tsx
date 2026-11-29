import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { foodsInCategory, popularFoods, searchDb, STAPLES, StapleCategory } from '../src/data/foods';
import { RECIPES } from '../src/data/recipes';
import { DescribePanel } from '../src/food/DescribePanel';
import { FoodRow } from '../src/food/FoodRow';
import { localizedDbName, stapleName } from '../src/food/names';
import { inferMealType } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { fmtNum, shortDate } from '../src/lib/format';
import { mealFromFood, recipeAsFood, rememberFood } from '../src/lib/foodLog';
import { searchProducts } from '../src/lib/off';
import { useSelectedDate } from '../src/lib/selectedDate';
import { frequentFoods } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { FoodItem, MealType } from '../src/lib/types';
import { colors } from '../src/theme';
import { EmptyState } from '../src/ui/EmptyState';
import { MoreMenu, PopupMenu } from '../src/ui/MoreMenu';
import { PillButton } from '../src/ui/PillButton';
import { SearchBar } from '../src/ui/SearchBar';
import { TopTabs } from '../src/ui/TopTabs';
import { Icon, IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Tab = 'search' | 'describe' | 'staples' | 'favorites' | 'frequent' | 'custom' | 'meals';
const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function FoodSearch() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string; mealType?: MealType; tab?: Tab; voice?: string; q?: string }>();
  const store = useStore();
  const { dateISO: selectedDate } = useSelectedDate();
  const dateISO = params.date ?? selectedDate;
  const [mealType, setMealType] = useState<MealType>(params.mealType ?? inferMealType());
  const [tab, setTab] = useState<Tab>(params.tab ?? 'search');
  const [query, setQuery] = useState(params.q ?? '');
  const [selected, setSelected] = useState<Map<string, FoodItem>>(new Map());
  const [staple, setStaple] = useState<StapleCategory | null>(null);
  const [remote, setRemote] = useState<FoodItem[]>([]);
  const [remoteBusy, setRemoteBusy] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [mealMenu, setMealMenu] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const mealRef = useRef<View>(null);

  // Branded products from Open Food Facts, debounced while typing.
  useEffect(() => {
    const q = query.trim();
    setRemote([]);
    setRemoteError(null);
    if (q.length < 3 || tab !== 'search') return;
    let alive = true;
    const timer = setTimeout(async () => {
      setRemoteBusy(true);
      try {
        const r = await searchProducts(q);
        if (alive) setRemote(r);
      } catch (e) {
        if (alive) setRemoteError(getErrorMessage(e));
      } finally {
        if (alive) setRemoteBusy(false);
      }
    }, 550);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query, tab]);

  const localResults = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const mine = searchDb(q, undefined, [...store.customFoods, ...store.favoriteFoods.filter((f) => !f.id.startsWith('db:'))]);
    const recipes = searchDb(
      q,
      undefined,
      RECIPES.map((r) => recipeAsFood(r.id)!).filter(Boolean)
    );
    const db = searchDb(q, localizedDbName);
    const seen = new Set<string>();
    return [...mine, ...db, ...recipes].filter((f) => (seen.has(f.id) ? false : (seen.add(f.id), true))).slice(0, 40);
  }, [query, store.customFoods, store.favoriteFoods]);

  const toggle = (f: FoodItem, v: boolean) =>
    setSelected((cur) => {
      const n = new Map(cur);
      if (v) n.set(f.id, f);
      else n.delete(f.id);
      return n;
    });

  const open = (f: FoodItem) => {
    rememberFood(f);
    router.push(`/food/${encodeURIComponent(f.id)}?date=${dateISO}&mealType=${mealType}`);
  };

  const logSelected = () => {
    store.addMeals(Array.from(selected.values()).map((f) => mealFromFood(f, f.serving, 1, mealType, dateISO, 'search')));
    router.back();
  };

  const renderFoods = (foods: FoodItem[]) =>
    foods.map((f) => <FoodRow key={f.id} food={f} onPress={() => open(f)} checked={selected.has(f.id)} onCheck={(v) => toggle(f, v)} />);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'search', label: t('foodSearch.tab.search', 'Search') },
    { key: 'describe', label: t('foodSearch.tab.describe', 'Describe') },
    { key: 'staples', label: t('foodSearch.tab.staples', 'Staples') },
    { key: 'favorites', label: t('foodSearch.tab.favorites', 'Favorites') },
    { key: 'frequent', label: t('foodSearch.tab.frequent', 'Frequent') },
    { key: 'custom', label: t('foodSearch.tab.custom', 'Custom') },
    { key: 'meals', label: t('foodSearch.tab.meals', 'My Meals') },
  ];

  const mealLabel = t(`mealType.${mealType}`);

  let body: React.ReactNode = null;
  if (tab === 'search') {
    if (!query.trim()) {
      body = (
        <>
          <Txt size={17} weight="medium" style={styles.section}>
            {t('foodSearch.popular', 'Popular {{meal}} foods', { meal: mealLabel.toLowerCase() })}
          </Txt>
          {renderFoods(popularFoods(mealType))}
        </>
      );
    } else {
      body = (
        <>
          {renderFoods(localResults)}
          {remote.length ? (
            <Txt size={15} weight="medium" color={colors.textMuted} style={styles.section}>
              {t('foodSearch.branded', 'Brands & packaged foods')}
            </Txt>
          ) : null}
          {renderFoods(remote)}
          {remoteBusy ? <ActivityIndicator color={colors.accent} style={{ margin: 20 }} /> : null}
          {remoteError ? (
            <Txt size={14} color={colors.textMuted} style={styles.section}>
              {remoteError}
            </Txt>
          ) : null}
          {!remoteBusy && !localResults.length && !remote.length ? (
            <EmptyState
              icon="magnify"
              text={t('foodSearch.noResults', 'No foods found for "{{q}}". Describe it in words and AI will estimate it, or create a custom food.', { q: query.trim() })}
              action={{ label: t('foodSearch.describeIt', 'Describe It'), onPress: () => setTab('describe') }}
            />
          ) : (
            <View style={styles.footerLinks}>
              <Link label={t('foodSearch.cantFind', "Can't find it? Describe it")} onPress={() => setTab('describe')} />
              <Link label={t('foodSearch.createCustom', 'Create Custom Food')} onPress={() => router.push(`/custom-food?date=${dateISO}&mealType=${mealType}`)} style={{ marginTop: 14 }} />
            </View>
          )}
        </>
      );
    }
  } else if (tab === 'describe') {
    body = <DescribePanel mealType={mealType} dateISO={dateISO} autoVoice={params.voice === '1'} initialText={query.trim() || undefined} />;
  } else if (tab === 'staples') {
    if (!staple) {
      body = STAPLES.map((s) => (
        <Touch key={s.id} feedback="ripple" onPress={() => setStaple(s.id)} style={styles.stapleRow}>
          <Txt size={30} style={{ width: 56, textAlign: 'center' }}>
            {s.emoji}
          </Txt>
          <Txt size={17} style={{ flex: 1, marginLeft: 8 }}>
            {stapleName(s.id, t(`staples.${s.id}`, s.label))}
          </Txt>
        </Touch>
      ));
    } else {
      const s = STAPLES.find((x) => x.id === staple)!;
      body = (
        <>
          <Touch onPress={() => setStaple(null)} style={styles.stapleBack}>
            <Icon name="chevron-left" size={26} color={colors.accent} />
            <Txt size={17} weight="medium" color={colors.accent}>
              {stapleName(s.id, t(`staples.${s.id}`, s.label))}
            </Txt>
          </Touch>
          {renderFoods(foodsInCategory(staple))}
        </>
      );
    }
  } else if (tab === 'favorites') {
    body = store.favoriteFoods.length ? (
      renderFoods(store.favoriteFoods)
    ) : (
      <EmptyState icon="star-outline" text={t('foodSearch.noFavorites', 'Tap the star on any food to add it to your favorites for one-tap logging.')} />
    );
  } else if (tab === 'frequent') {
    const freq = frequentFoods(store);
    body = freq.length ? (
      renderFoods(freq.map((x) => x.food))
    ) : (
      <EmptyState icon="history" text={t('foodSearch.noFrequent', 'Foods you log often will show up here automatically.')} />
    );
  } else if (tab === 'custom') {
    body = (
      <>
        <View style={{ padding: 16 }}>
          <PillButton label={t('foodSearch.createCustom', 'Create Custom Food')} icon="plus" onPress={() => router.push(`/custom-food?date=${dateISO}&mealType=${mealType}`)} />
        </View>
        {store.customFoods.length ? renderFoods(store.customFoods) : <EmptyState icon="food-variant" text={t('foodSearch.noCustom', 'Foods you create yourself appear here.')} />}
      </>
    );
  } else {
    body = (
      <>
        <View style={{ padding: 16 }}>
          <PillButton label={t('foodSearch.createMeal', 'Create Meal')} icon="plus" onPress={() => router.push('/create-meal')} />
        </View>
        {store.savedMeals.length ? (
          store.savedMeals.map((m) => {
            const kcal = m.items.reduce((a, i) => a + i.calories, 0);
            return (
              <Touch
                key={m.id}
                feedback="ripple"
                style={styles.stapleRow}
                onPress={() =>
                  Alert.alert(m.name, t('foodSearch.logMealQ', 'Log all {{n}} foods to {{meal}}?', { n: m.items.length, meal: mealLabel }), [
                    { text: t('common.cancel'), style: 'cancel' },
                    {
                      text: t('foodSearch.log', 'Log'),
                      onPress: () => {
                        store.addMeals(
                          m.items.map((i) => ({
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
                        router.back();
                      },
                    },
                  ])
                }
              >
                <Txt size={30} style={{ width: 56, textAlign: 'center' }}>
                  🍱
                </Txt>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Txt size={17}>{m.name}</Txt>
                  <Txt size={14} color={colors.textMuted}>
                    <Txt size={14} color={colors.green}>
                      {fmtNum(kcal)} {t('food.calsShort', 'cals')}
                    </Txt>
                    {' · '}
                    {t('foodSearch.nFoods', { count: m.items.length, defaultValue_one: '{{count}} food', defaultValue_other: '{{count}} foods' })}
                  </Txt>
                </View>
              </Touch>
            );
          })
        ) : (
          <EmptyState icon="food-fork-drink" text={t('foodSearch.noMeals', 'Save foods you eat together as a meal and log them all in one tap.')} />
        )}
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <SearchBar
          value={query}
          onChangeText={(q) => {
            setQuery(q);
            if (tab !== 'search' && tab !== 'describe') setTab('search');
          }}
          placeholder={t('foodSearch.placeholder', 'Enter food name or brand')}
          onBack={() => router.back()}
          autoFocus={!params.tab || params.tab === 'search'}
          right={
            <>
              <IconBtn name="barcode-scan" size={24} color={colors.textSecondary} onPress={() => router.push(`/scan?mode=barcode&date=${dateISO}&mealType=${mealType}`)} />
              <MoreMenu
                items={[
                  { label: t('foodSearch.createCustom', 'Create Custom Food'), onPress: () => router.push(`/custom-food?date=${dateISO}&mealType=${mealType}`) },
                  { label: t('shortcuts.mealScan', 'Meal Scan'), onPress: () => router.push(`/scan?mode=meal&date=${dateISO}&mealType=${mealType}`) },
                  { label: t('foodSearch.manage', 'Manage My Foods'), onPress: () => router.push('/my-foods') },
                ]}
              />
            </>
          }
          style={{ marginHorizontal: 12 }}
        />
        <View ref={mealRef} collapsable={false} style={styles.logTo}>
          <Touch
            onPress={() => mealRef.current?.measureInWindow((x, y, w, h) => setMealMenu({ x, y, w, h }))}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <Txt size={14} color={colors.textMuted}>
              {t('foodSearch.logTo', 'Log to')}{' '}
            </Txt>
            <Txt size={14} weight="semibold" color={colors.accent}>
              {mealLabel}
            </Txt>
            <Icon name="menu-down" size={20} color={colors.accent} />
            <Txt size={14} color={colors.textMuted}>
              {' · '}
              {shortDate(dateISO)}
            </Txt>
          </Touch>
        </View>
      </View>
      <TopTabs tabs={tabs} value={tab} onChange={setTab} scrollable />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: selected.size ? 100 : 32 }}>
        {body}
      </ScrollView>
      {selected.size ? (
        <View style={[styles.logBar, { paddingBottom: insets.bottom + 12 }]}>
          <Txt size={15} color={colors.textSecondary} style={{ flex: 1 }}>
            {fmtNum(Array.from(selected.values()).reduce((a, f) => a + f.calories, 0))} {t('food.calsShort', 'cals')}
          </Txt>
          <PillButton
            variant="green"
            label={t('foodSearch.logSelected', { count: selected.size, defaultValue_one: 'Log {{count}} Food', defaultValue_other: 'Log {{count}} Foods' })}
            onPress={logSelected}
          />
        </View>
      ) : null}
      <PopupMenu
        anchor={mealMenu}
        onClose={() => setMealMenu(null)}
        items={MEALS.map((m) => ({ label: t(`mealType.${m}`), onPress: () => setMealType(m) }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: colors.bg, paddingBottom: 4 },
  logTo: { alignSelf: 'flex-start', marginLeft: 24, marginTop: 8, marginBottom: 2 },
  section: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  footerLinks: { alignItems: 'center', paddingVertical: 24 },
  stapleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: 12 },
  stapleBack: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 12 },
  logBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
