import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RECIPES, recipeNutrition, RecipeSection } from '../src/data/recipes';
import { RecipeCard } from '../src/recipes/RecipeCard';
import { RecipeSections, searchRecipes, sectionTitle } from '../src/recipes/RecipeSections';
import { fmtNum } from '../src/lib/format';
import { caloriesLeft } from '../src/lib/selectors';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';
import { SearchBar } from '../src/ui/SearchBar';
import { Icon, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function RecipesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ section?: RecipeSection; suggest?: string; date?: string }>();
  const store = useStore();
  const { dateISO: selected } = useSelectedDate();
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const filtered = useMemo(() => searchRecipes(q), [q]);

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
        <RecipeSections bottomPad={insets.bottom + 40} />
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
