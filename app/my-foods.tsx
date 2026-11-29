import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Platform, StyleSheet, ToastAndroid, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FoodPicker } from '../src/food/FoodPicker';
import { FoodRow } from '../src/food/FoodRow';
import { foodName } from '../src/food/names';
import { inferMealType } from '../src/lib/calories';
import { dayTitle, fmtNum } from '../src/lib/format';
import { mealFromFood, NewMealInput, rememberFood, userRecipeAsFood } from '../src/lib/foodLog';
import { frequentFoods, MEAL_TYPES, recentMealGroups, RecentMealGroup } from '../src/lib/selectors';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { FoodItem, MealType, SavedMeal, UserRecipe } from '../src/lib/types';
import { RecipeCard } from '../src/recipes/RecipeCard';
import { RECIPE_SECTIONS, RecipeSections, searchRecipes, sectionTitle } from '../src/recipes/RecipeSections';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { BottomLinks } from '../src/ui/BottomLinks';
import { Checkbox } from '../src/ui/Checkbox';
import { Chip } from '../src/ui/Chip';
import { EmptyState } from '../src/ui/EmptyState';
import { MealIcon } from '../src/ui/MealIcon';
import { MoreMenu, PopupMenu } from '../src/ui/MoreMenu';
import { PillButton } from '../src/ui/PillButton';
import { SearchBar } from '../src/ui/SearchBar';
import { Sheet } from '../src/ui/Sheet';
import { TopTabs } from '../src/ui/TopTabs';
import { Icon, IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Tab = 'favorites' | 'frequent' | 'recent' | 'custom' | 'meals' | 'premium' | 'recipes';
type Sort = 'default' | 'name' | 'calories';
const TABS: Tab[] = ['favorites', 'frequent', 'recent', 'custom', 'meals', 'premium', 'recipes'];

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function sortBy<T>(list: T[], sort: Sort, name: (x: T) => string, kcal: (x: T) => number): T[] {
  if (sort === 'name') return [...list].sort((a, b) => name(a).localeCompare(name(b)));
  if (sort === 'calories') return [...list].sort((a, b) => kcal(a) - kcal(b));
  return list;
}

function toast(msg: string) {
  if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
  else Alert.alert(msg);
}

export default function MyFoodsScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const { width } = useWindowDimensions();
  const initial = Math.max(TABS.indexOf(params.tab ?? 'recent'), 0);
  const [index, setIndex] = useState(initial);
  const [sort, setSort] = useState<Sort>('default');
  const pager = useRef<FlatList<Tab>>(null);

  const labels: Record<Tab, string> = {
    favorites: t('myFoods.tab.favorites', 'My Favorites'),
    frequent: t('myFoods.tab.frequent', 'Frequent Foods'),
    recent: t('myFoods.tab.recent', 'Recent Meals'),
    custom: t('myFoods.tab.custom', 'Custom Foods'),
    meals: t('myFoods.tab.meals', 'My Meals'),
    premium: t('myFoods.tab.premium', 'Premium Foods'),
    recipes: t('myFoods.tab.recipes', 'My Recipes'),
  };

  const go = (i: number) => {
    setIndex(i);
    pager.current?.scrollToIndex({ index: i, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="menu"
        title={t('drawer.myFoods', 'Manage My Foods')}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MoreMenu
              icon="swap-vertical"
              color={colors.textPrimary}
              size={28}
              box={44}
              items={[
                { label: (sort === 'default' ? '✓ ' : '') + t('myFoods.sort.default', 'Default Order'), onPress: () => setSort('default') },
                { label: (sort === 'name' ? '✓ ' : '') + t('myFoods.sort.name', 'Sort by Name'), onPress: () => setSort('name') },
                { label: (sort === 'calories' ? '✓ ' : '') + t('myFoods.sort.calories', 'Sort by Calories'), onPress: () => setSort('calories') },
              ]}
            />
            <IconBtn name="help-circle-outline" size={28} box={44} onPress={() => router.push('/help?topic=myFoods')} />
          </View>
        }
        below={<TopTabs variant="header" scrollable tabs={TABS.map((k) => ({ key: k, label: labels[k] }))} value={TABS[index]} onChange={(k) => go(TABS.indexOf(k))} />}
      />
      <FlatList
        ref={pager}
        data={TABS}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialScrollIndex={initial}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(k) => k}
        windowSize={3}
        initialNumToRender={1}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          if (i !== index && i >= 0 && i < TABS.length) setIndex(i);
        }}
        renderItem={({ item }) => (
          <View style={{ width, flex: 1 }}>
            <Page tab={item} sort={sort} onSortName={() => setSort((s) => (s === 'name' ? 'default' : 'name'))} />
          </View>
        )}
      />
    </View>
  );
}

// One swipeable page: search, a checkable list, "✓ Log" and the bottom links.
function Page({ tab, sort, onSortName }: { tab: Tab; sort: Sort; onSortName: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const { dateISO } = useSelectedDate();
  const [q, setQ] = useState('');
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [mealType, setMealType] = useState<MealType>(inferMealType());
  const [addFav, setAddFav] = useState(false);
  const [catAnchor, setCatAnchor] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const catRef = useRef<View>(null);
  const qq = norm(q.trim());

  useEffect(() => setChecked(new Set()), [tab]);

  const toggle = useCallback((key: string) => {
    setChecked((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  }, []);

  const foods: FoodItem[] = useMemo(() => {
    const src = tab === 'favorites' ? store.favoriteFoods : tab === 'frequent' ? frequentFoods(store).map((x) => x.food) : tab === 'custom' ? store.customFoods : [];
    const filtered = qq ? src.filter((f) => norm(foodName(f)).includes(qq) || norm(f.brand ?? '').includes(qq)) : src;
    return sortBy(filtered, sort, foodName, (f) => f.calories);
  }, [tab, store, qq, sort]);

  const groups: RecentMealGroup[] = useMemo(() => {
    if (tab !== 'recent') return [];
    const all = recentMealGroups(store, 60);
    const filtered = qq ? all.filter((g) => g.items.some((m) => norm(m.description).includes(qq))) : all;
    return sortBy(filtered, sort, (g) => g.items[0]?.description ?? '', (g) => g.calories);
  }, [tab, store, qq, sort]);

  const meals: SavedMeal[] = useMemo(() => {
    if (tab !== 'meals') return [];
    const filtered = qq ? store.savedMeals.filter((m) => norm(m.name).includes(qq) || m.items.some((i) => norm(i.name).includes(qq))) : store.savedMeals;
    return sortBy(filtered, sort, (m) => m.name, (m) => m.items.reduce((a, i) => a + i.calories, 0));
  }, [tab, store.savedMeals, qq, sort]);

  const recipes: UserRecipe[] = useMemo(() => {
    if (tab !== 'recipes') return [];
    const filtered = qq ? store.recipes.filter((r) => norm(r.name).includes(qq) || r.ingredients.some((i) => norm(i.name).includes(qq))) : store.recipes;
    return sortBy(filtered, sort, (r) => r.name, (r) => r.ingredients.reduce((a, i) => a + i.calories, 0) / Math.max(r.servings, 1));
  }, [tab, store.recipes, qq, sort]);

  const logChecked = () => {
    const entries: NewMealInput[] = [];
    if (tab === 'favorites' || tab === 'frequent' || tab === 'custom') {
      for (const f of foods) if (checked.has(f.id)) entries.push(mealFromFood(f, f.serving, 1, mealType, dateISO, tab === 'custom' ? 'custom' : 'search'));
    } else if (tab === 'recent') {
      for (const g of groups) {
        if (!checked.has(g.key)) continue;
        for (const m of g.items) {
          const { id: _id, createdAt: _c, ...rest } = m;
          entries.push({ ...rest, dateISO, mealType });
        }
      }
    } else if (tab === 'meals') {
      for (const m of meals) {
        if (!checked.has(m.id)) continue;
        for (const i of m.items) {
          entries.push({
            source: 'meal',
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
          });
        }
      }
    } else if (tab === 'recipes') {
      for (const r of recipes) {
        if (!checked.has(r.id)) continue;
        const f = userRecipeAsFood(store, r.id);
        if (f) entries.push(mealFromFood(f, f.serving, 1, mealType, dateISO, 'recipe'));
      }
    }
    if (entries.length) {
      store.addMeals(entries);
      toast(t('myFoods.logged', { count: entries.length, defaultValue_one: 'Logged {{count}} food', defaultValue_other: 'Logged {{count}} foods' }));
    }
    setChecked(new Set());
    setLogOpen(false);
  };

  const confirmDelete = (title: string, onYes: () => void) =>
    Alert.alert(title, t('myFoods.deleteQ', 'Delete this item? Entries you already logged stay in your diary.'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete', 'Delete'), style: 'destructive', onPress: onYes },
    ]);

  if (tab === 'premium') {
    const results = qq ? searchRecipes(q) : [];
    const header = (
      <View style={styles.premiumHead}>
        <SearchBar value={q} onChangeText={setQ} placeholder={t('myFoods.searchPremium', 'Search Recipes & Meals')} style={{ flex: 1 }} />
        <View ref={catRef} collapsable={false}>
          <Touch onPress={() => catRef.current?.measureInWindow((x, y, w, h) => setCatAnchor({ x, y, w, h }))} style={styles.catBtn}>
            <Icon name="shape-outline" size={24} color={colors.accent} />
            <Txt size={17} color={colors.accent} style={{ marginLeft: 6 }}>
              {t('myFoods.categories', 'Categories')}
            </Txt>
          </Touch>
        </View>
      </View>
    );
    return (
      <View style={{ flex: 1 }}>
        {qq ? (
          <FlatList
            data={results}
            keyExtractor={(r) => r.id}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={header}
            renderItem={({ item }) => (
              <View style={{ paddingHorizontal: 12 }}>
                <RecipeCard r={item} wide />
              </View>
            )}
            ListEmptyComponent={<EmptyState icon="chef-hat" text={t('recipes.noMatch', 'No recipes match your search.')} />}
            contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
          />
        ) : (
          <RecipeSections header={header} bottomPad={insets.bottom + 30} />
        )}
        <PopupMenu
          anchor={catAnchor}
          onClose={() => setCatAnchor(null)}
          items={RECIPE_SECTIONS.map((s) => ({ label: sectionTitle(s), onPress: () => router.push(`/recipes?section=${s}`) }))}
        />
      </View>
    );
  }

  const placeholders: Record<Exclude<Tab, 'premium'>, string> = {
    favorites: t('myFoods.searchFavorites', 'Search favorites'),
    frequent: t('myFoods.searchFrequent', 'Search frequent foods'),
    recent: t('myFoods.searchRecent', 'Search recent meals'),
    custom: t('myFoods.searchCustom', 'Search custom foods'),
    meals: t('myFoods.searchMeals', 'Search Meals'),
    recipes: t('myFoods.searchRecipes', 'Search Recipes'),
  };

  const empty: Record<Exclude<Tab, 'premium'>, { icon: React.ComponentProps<typeof EmptyState>['icon']; text: string }> = {
    favorites: { icon: 'food-apple-outline', text: t('myFoods.emptyFavorites', "You haven't marked any foods as favorites yet. You can mark a food as Favorite while logging.") },
    frequent: { icon: 'history', text: t('myFoods.emptyFrequent', 'This list will contain foods that you log most often. It will grow automatically as you keep logging.') },
    recent: { icon: 'history', text: t('myFoods.emptyRecent', 'This list contains the meals with foods you have logged recently. It grows automatically as you keep logging.') },
    custom: {
      icon: 'silverware-variant',
      text: t('myFoods.emptyCustom', "You don't have any custom foods yet. Create Custom Food when you don't find your food in the catalog. You will be able to find it via food search or select it from this list."),
    },
    meals: { icon: 'chef-hat', text: t('myFoods.emptyMeals', 'This screen will list meals you have saved. Save foods you often eat together as a meal and log them all in one tap.') },
    recipes: {
      icon: 'chef-hat',
      text: t('myFoods.emptyRecipes', 'This screen will list recipes you have entered in PlateSnap AI. Create recipes when you cook food from ingredients. Recorded recipes will let you log faster and find healthier ingredients over time.'),
    },
  };

  const hasAny =
    tab === 'favorites'
      ? store.favoriteFoods.length > 0
      : tab === 'frequent'
        ? store.meals.length > 0
        : tab === 'recent'
          ? store.meals.length > 0
          : tab === 'custom'
            ? store.customFoods.length > 0
            : tab === 'meals'
              ? store.savedMeals.length > 0
              : store.recipes.length > 0;

  const showSearch = tab !== 'favorites' || hasAny;
  const emptyNode = hasAny ? (
    <EmptyState icon="magnify" text={t('myFoods.noMatch', 'Nothing matches your search.')} />
  ) : (
    <EmptyState icon={empty[tab].icon} text={empty[tab].text} />
  );

  const foodMenu = (f: FoodItem) => {
    const fav = store.isFavoriteFood(f.id);
    const items = [
      { label: fav ? t('myFoods.unfavorite', 'Remove from Favorites') : t('myFoods.favorite', 'Add to Favorites'), onPress: () => store.toggleFavoriteFood(f) },
      {
        label: t('myFoods.compare', 'Compare'),
        onPress: () => {
          rememberFood(f);
          router.push(`/compare?a=${encodeURIComponent(f.id)}`);
        },
      },
    ];
    if (tab === 'custom') {
      items.push({ label: t('common.edit', 'Edit'), onPress: () => router.push(`/custom-food?edit=${encodeURIComponent(f.id)}`) });
      items.push({
        label: t('common.delete', 'Delete'),
        onPress: () => confirmDelete(foodName(f), () => store.removeCustomFood(f.id)),
      });
    }
    return items;
  };

  let list: React.ReactNode;
  if (tab === 'favorites' || tab === 'frequent' || tab === 'custom') {
    list = (
      <FlatList
        data={foods}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 110, flexGrow: 1 }}
        ListEmptyComponent={<View style={styles.emptyWrap}>{emptyNode}</View>}
        renderItem={({ item }) => (
          <FoodRow
            food={item}
            checked={checked.has(item.id)}
            onCheck={() => toggle(item.id)}
            onPress={() => {
              rememberFood(item);
              router.push(`/food/${encodeURIComponent(item.id)}?date=${dateISO}`);
            }}
            right={<MoreMenu items={foodMenu(item)} />}
          />
        )}
      />
    );
  } else if (tab === 'recent') {
    list = (
      <FlatList
        data={groups}
        keyExtractor={(g) => g.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 110, flexGrow: 1 }}
        ListEmptyComponent={<View style={styles.emptyWrap}>{emptyNode}</View>}
        renderItem={({ item: g }) => {
          const open = expanded === g.key;
          return (
            <View>
              <Touch feedback="ripple" onPress={() => setExpanded(open ? null : g.key)} style={styles.row}>
                <View style={styles.check}>
                  <Checkbox checked={checked.has(g.key)} onChange={() => toggle(g.key)} />
                </View>
                <MealIcon type={g.mealType} size={38} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt size={17} numberOfLines={1}>
                    {t(`mealType.${g.mealType}`)}
                    <Txt size={15} color={colors.textMuted}>
                      {'  ·  '}
                      {dayTitle(g.dateISO).replace('\n', ' ')}
                    </Txt>
                  </Txt>
                  <Txt size={14} color={colors.textMuted} numberOfLines={open ? undefined : 1} style={{ marginTop: 2 }}>
                    {g.items.map((m) => m.description).join(', ')}
                  </Txt>
                </View>
                <Txt size={16} color={colors.green} style={{ marginLeft: 8 }}>
                  {fmtNum(g.calories)}
                </Txt>
                <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={colors.textMuted} style={{ marginLeft: 4 }} />
              </Touch>
              {open
                ? g.items.map((m) => (
                    <View key={m.id} style={styles.subRow}>
                      <Txt size={15} style={{ flex: 1 }} numberOfLines={1}>
                        {m.emoji ? `${m.emoji}  ` : ''}
                        {m.description}
                      </Txt>
                      <Txt size={14} color={colors.textMuted}>
                        {fmtNum(m.calories)} {t('food.calsShort', 'cals')}
                      </Txt>
                    </View>
                  ))
                : null}
            </View>
          );
        }}
      />
    );
  } else if (tab === 'meals') {
    list = (
      <FlatList
        data={meals}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 110, flexGrow: 1 }}
        ListEmptyComponent={<View style={styles.emptyWrap}>{emptyNode}</View>}
        renderItem={({ item: m }) => {
          const kcal = m.items.reduce((a, i) => a + i.calories, 0);
          return (
            <Touch feedback="ripple" onPress={() => router.push(`/create-meal?id=${m.id}`)} style={styles.row}>
              <View style={styles.check}>
                <Checkbox checked={checked.has(m.id)} onChange={() => toggle(m.id)} />
              </View>
              <Txt size={30} style={styles.emoji}>
                🍱
              </Txt>
              <View style={{ flex: 1 }}>
                <Txt size={17} numberOfLines={1}>
                  {m.name}
                </Txt>
                <Txt size={14} color={colors.textMuted} numberOfLines={1}>
                  <Txt size={14} color={colors.green}>
                    {fmtNum(kcal)}
                    {t('food.calsShort', 'cals')}
                  </Txt>
                  {' · '}
                  {m.items.map((i) => i.name).join(', ')}
                </Txt>
              </View>
              <MoreMenu
                items={[
                  { label: t('common.edit', 'Edit'), onPress: () => router.push(`/create-meal?id=${m.id}`) },
                  { label: t('common.delete', 'Delete'), destructive: true, onPress: () => confirmDelete(m.name, () => store.removeSavedMeal(m.id)) },
                ]}
              />
            </Touch>
          );
        }}
      />
    );
  } else {
    list = (
      <FlatList
        data={recipes}
        keyExtractor={(r) => r.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 110, flexGrow: 1 }}
        ListEmptyComponent={<View style={styles.emptyWrap}>{emptyNode}</View>}
        renderItem={({ item: r }) => {
          const per = r.ingredients.reduce((a, i) => a + i.calories, 0) / Math.max(r.servings, 1);
          return (
            <Touch feedback="ripple" onPress={() => router.push(`/recipe-edit?id=${r.id}`)} style={styles.row}>
              <View style={styles.check}>
                <Checkbox checked={checked.has(r.id)} onChange={() => toggle(r.id)} />
              </View>
              <Txt size={30} style={styles.emoji}>
                {r.emoji ?? '🍲'}
              </Txt>
              <View style={{ flex: 1 }}>
                <Txt size={17} numberOfLines={1}>
                  {r.name}
                </Txt>
                <Txt size={14} color={colors.textMuted} numberOfLines={1}>
                  <Txt size={14} color={colors.green}>
                    {fmtNum(per)}
                    {t('food.calsShort', 'cals')}
                  </Txt>
                  {' / '}
                  {t('myFoods.serving', 'serving')}
                  {' · '}
                  {t('myFoods.nIngredients', { count: r.ingredients.length, defaultValue_one: '{{count}} ingredient', defaultValue_other: '{{count}} ingredients' })}
                </Txt>
              </View>
              <MoreMenu
                items={[
                  { label: t('common.edit', 'Edit'), onPress: () => router.push(`/recipe-edit?id=${r.id}`) },
                  { label: t('common.delete', 'Delete'), destructive: true, onPress: () => confirmDelete(r.name, () => store.removeRecipe(r.id)) },
                ]}
              />
            </Touch>
          );
        }}
      />
    );
  }

  const n = checked.size;
  const canLog = hasAny;

  return (
    <View style={{ flex: 1 }}>
      {showSearch ? (
        <View style={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 6 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={placeholders[tab]} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        {list}
        {canLog ? (
          <Touch onPress={() => (n ? setLogOpen(true) : toast(t('myFoods.checkFirst', 'Check the items you want to log first.')))} style={[styles.logBtn, !n && { opacity: 0.55 }]}>
            <Icon name="check" size={26} color="#FFFFFF" />
            <Txt size={18} color="#FFFFFF" style={{ marginLeft: 10 }}>
              {n ? t('myFoods.logN', 'Log ({{n}})', { n }) : t('myFoods.log', 'Log')}
            </Txt>
          </Touch>
        ) : null}
      </View>
      {tab === 'recipes' ? (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 6 }]}>
          <View style={styles.bottomRow}>
            <Link label={sort === 'name' ? t('myFoods.sortDefault', 'Default Order') : t('myFoods.sortByName', 'Sort By Name')} size={17} weight="regular" onPress={onSortName} />
            <Link label={t('myFoods.create', 'Create')} size={17} weight="regular" style={{ marginLeft: 28 }} onPress={() => router.push('/recipe-edit')} />
          </View>
          <View style={styles.bottomRow}>
            <Link label={t('myFoods.importWeb', 'Import Web Recipe')} size={17} weight="regular" onPress={() => router.push('/recipe-edit?import=1')} />
          </View>
        </View>
      ) : (
        <BottomLinks
          links={[
            tab === 'favorites'
              ? { label: t('myFoods.addFavorites', 'Add to Favorites'), onPress: () => setAddFav(true) }
              : tab === 'custom'
                ? { label: t('myFoods.createLog', 'Create and Log Food'), onPress: () => router.push(`/custom-food?date=${dateISO}`) }
                : tab === 'meals'
                  ? { label: t('foodSearch.createMeal', 'Create Meal'), onPress: () => router.push('/create-meal') }
                  : { label: t('myFoods.searchLog', 'Search and Log Food'), onPress: () => router.push(`/food-search?date=${dateISO}`) },
          ]}
        />
      )}

      <Sheet visible={logOpen} onClose={() => setLogOpen(false)} title={t('myFoods.logTo', 'Log to {{day}}', { day: dayTitle(dateISO).replace('\n', ' ') })}>
        <View style={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MEAL_TYPES.map((m) => (
              <Chip key={m} label={t(`mealType.${m}`)} selected={m === mealType} onPress={() => setMealType(m)} />
            ))}
          </View>
          <PillButton
            label={t('myFoods.logItems', { count: n, defaultValue_one: 'Log {{count}} item', defaultValue_other: 'Log {{count}} items' })}
            variant="green"
            size="lg"
            style={{ marginTop: 18 }}
            onPress={logChecked}
          />
        </View>
      </Sheet>

      <Sheet visible={addFav} onClose={() => setAddFav(false)} title={t('myFoods.addFavorites', 'Add to Favorites')}>
        <View style={{ padding: 12 }}>
          <FoodPicker
            onPick={(f) => {
              if (!store.isFavoriteFood(f.id)) store.toggleFavoriteFood(f);
              toast(t('myFoods.favAdded', 'Added {{name}} to favorites', { name: foodName(f) }));
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyWrap: { flex: 1, justifyContent: 'center', paddingBottom: 60 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, minHeight: 64 },
  subRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 106, paddingRight: 20, paddingVertical: 6 },
  check: { width: 44, alignItems: 'center' },
  emoji: { width: 52, textAlign: 'center', marginRight: 10 },
  logBtn: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    height: 52,
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 6,
  },
  bottom: { borderTopWidth: 1, borderTopColor: colors.divider, backgroundColor: colors.bg, paddingHorizontal: 18 },
  bottomRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', height: 50 },
  premiumHead: { flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 8, paddingTop: 12 },
  catBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, height: 48 },
});
