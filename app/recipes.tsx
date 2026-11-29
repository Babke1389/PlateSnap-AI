import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentSeason, RECIPES, recipeNutrition, RecipeSection } from '../src/data/recipes';
import { RecipeCard } from '../src/recipes/RecipeCard';
import { fmtNum } from '../src/lib/format';
import { caloriesLeft } from '../src/lib/selectors';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';
import { Gradient } from '../src/ui/Gradient';
import { SearchBar } from '../src/ui/SearchBar';
import { Icon, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const SECTIONS: RecipeSection[] = ['seasonal', 'breakfast', 'lunch', 'dinner', 'snack'];

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export default function RecipesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ section?: RecipeSection; suggest?: string; date?: string }>();
  const store = useStore();
  const { dateISO: selected } = useSelectedDate();
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const season = currentSeason();
  const sectionTitle = (s: RecipeSection) =>
    s === 'seasonal'
      ? t(`recipes.season.${season}`, { winter: 'Winter Warmers', spring: 'Spring Favorites', summer: 'Summer Favorites', fall: 'Fall Favorites' }[season])
      : s === 'snack'
        ? t('recipes.section.snack', 'Snacks')
        : t(`mealType.${s}`);

  const filtered = useMemo(() => {
    const qq = norm(q.trim());
    if (!qq) return [];
    return RECIPES.filter((r) => norm(t(`recipes.${r.id}.name`, r.name)).includes(qq) || norm(r.name).includes(qq) || r.ingredients.some((i) => norm(i.label).includes(qq)));
  }, [q, t]);

  // "Suggest Meals": recipes that fit what's left of today's budget.
  if (params.suggest) {
    const left = caloriesLeft(store, params.date ?? selected);
    const list = RECIPES.map((r) => ({ r, n: recipeNutrition(r) }))
      .filter(({ n }) => n.calories <= Math.max(left, 0) + 50)
      .sort((a, b) => b.n.proteinG / Math.max(b.n.calories, 1) - a.n.proteinG / Math.max(a.n.calories, 1));
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={t('recipes.suggestTitle', 'Suggested Meals')} />
        <Txt size={15} color={colors.textSecondary} style={{ padding: 16 }} lh={21}>
          {left > 0
            ? t('recipes.suggestText', 'You have {{n}} calories left. These recipes fit, highest protein first.', { n: fmtNum(left) })
            : t('recipes.suggestNone', "You've used your budget for this day. Here are the lightest options if you're still hungry.")}
        </Txt>
        <FlatList
          data={list.length ? list : RECIPES.map((r) => ({ r, n: recipeNutrition(r) })).sort((a, b) => a.n.calories - b.n.calories).slice(0, 8)}
          keyExtractor={(x) => x.r.id}
          renderItem={({ item }) => <RecipeCard r={item.r} wide />}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}
        />
      </View>
    );
  }

  if (params.section) {
    const list = RECIPES.filter((r) => r.section === params.section);
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={sectionTitle(params.section)} />
        <FlatList data={list} keyExtractor={(r) => r.id} renderItem={({ item }) => <RecipeCard r={item} wide />} contentContainerStyle={{ padding: 12, paddingBottom: 40 }} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('dietTools.recipes', 'Premium Recipes & Meals')} titleWeight="semibold" />
      {searching ? (
        <View style={{ padding: 12 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t('recipes.searchPh', 'Search recipes or ingredients')} autoFocus onBack={() => { setSearching(false); setQ(''); }} />
        </View>
      ) : null}
      {searching && q.trim() ? (
        <FlatList
          data={filtered}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => <RecipeCard r={item} wide />}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}
          ListEmptyComponent={<EmptyState icon="chef-hat" text={t('recipes.noMatch', 'No recipes match your search.')} />}
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
          {store.recipes.length ? (
            <View>
              <View style={styles.sectionHead}>
                <Txt size={18} weight="medium" style={{ flex: 1 }}>
                  {t('recipes.mine', 'My Recipes')}
                </Txt>
                <Link label={t('recipes.seeAll', 'See All')} size={17} weight="regular" onPress={() => router.push('/my-foods?tab=recipes')} />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }}>
                {store.recipes.map((r) => (
                  <Touch key={r.id} onPress={() => router.push(`/recipe-edit?id=${r.id}`)} style={[styles.cardWrap, styles.cardNarrow, { backgroundColor: colors.surfaceAlt }]}>
                    <Txt size={70} style={styles.cardEmoji}>
                      {r.emoji ?? '🍲'}
                    </Txt>
                    <View style={styles.cardFoot}>
                      <Txt size={17} color="#FFFFFF" weight="medium" numberOfLines={2}>
                        {r.name}
                      </Txt>
                    </View>
                  </Touch>
                ))}
              </ScrollView>
            </View>
          ) : null}
          {SECTIONS.map((s) => {
            const list = RECIPES.filter((r) => r.section === s);
            return (
              <View key={s}>
                <View style={styles.sectionHead}>
                  <Txt size={18} weight="medium" style={{ flex: 1 }}>
                    {sectionTitle(s)}
                  </Txt>
                  <Link label={t('recipes.seeAll', 'See All')} size={17} weight="regular" onPress={() => router.push(`/recipes?section=${s}`)} />
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }}>
                  {list.map((r) => (
                    <RecipeCard key={r.id} r={r} />
                  ))}
                </ScrollView>
              </View>
            );
          })}
        </ScrollView>
      )}
      {!searching ? (
        <Touch onPress={() => setSearching(true)} style={[styles.searchFab, { top: insets.top + 64 }]}>
          <Icon name="magnify" size={30} color="#FFFFFF" />
        </Touch>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 22, paddingBottom: 10 },
  cardWrap: { borderRadius: 12, overflow: 'hidden', marginHorizontal: 4 },
  cardNarrow: { width: 270, height: 236 },
  cardWide: { height: 220, marginBottom: 12, marginHorizontal: 0 },
  cardEmoji: { position: 'absolute', alignSelf: 'center', top: 30 },
  cardFoot: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'flex-end' },
  searchFab: {
    position: 'absolute',
    right: 14,
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#6DB5DB',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
});
