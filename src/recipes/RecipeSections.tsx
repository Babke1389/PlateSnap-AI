import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { currentSeason, Recipe, RECIPES, RecipeSection } from '../data/recipes';
import i18n from '../i18n';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { Link, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { RecipeCard } from './RecipeCard';

export const RECIPE_SECTIONS: RecipeSection[] = ['seasonal', 'breakfast', 'lunch', 'dinner', 'snack'];

export function sectionTitle(s: RecipeSection): string {
  const t = i18n.t.bind(i18n);
  if (s === 'seasonal') {
    const season = currentSeason();
    return t(`recipes.season.${season}`, { winter: 'Winter Warmers', spring: 'Spring Favorites', summer: 'Summer Favorites', fall: 'Fall Favorites' }[season]);
  }
  if (s === 'snack') return t('recipes.section.snack', 'Snacks');
  return t(`mealType.${s}`);
}

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function searchRecipes(q: string): Recipe[] {
  const qq = norm(q.trim());
  if (!qq) return [];
  return RECIPES.filter(
    (r) => norm(i18n.t(`recipes.${r.id}.name`, r.name)).includes(qq) || norm(r.name).includes(qq) || r.ingredients.some((i, idx) => norm(i.label).includes(qq) || norm(i18n.t(`recipes.${r.id}.ing${idx}`, i.label)).includes(qq))
  );
}

// Horizontal rows of recipe cards: My Recipes (when any), the seasonal pick and
// one row per meal, each with "See All".
export function RecipeSections({ bottomPad = 40, header }: { bottomPad?: number; header?: React.ReactNode }) {
  const { t } = useTranslation();
  const store = useStore();
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: bottomPad }}>
      {header}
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
              <Touch key={r.id} onPress={() => router.push(`/recipe-edit?id=${r.id}`)} style={styles.mine}>
                <Txt size={70} style={styles.mineEmoji}>
                  {r.emoji ?? '🍲'}
                </Txt>
                <View style={styles.mineFoot}>
                  <Txt size={17} color="#FFFFFF" weight="medium" numberOfLines={2}>
                    {r.name}
                  </Txt>
                </View>
              </Touch>
            ))}
          </ScrollView>
        </View>
      ) : null}
      {RECIPE_SECTIONS.map((s) => (
        <View key={s}>
          <View style={styles.sectionHead}>
            <Txt size={18} weight="medium" style={{ flex: 1 }}>
              {sectionTitle(s)}
            </Txt>
            <Link label={t('recipes.seeAll', 'See All')} size={17} weight="regular" onPress={() => router.push(`/recipes?section=${s}`)} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }}>
            {RECIPES.filter((r) => r.section === s).map((r) => (
              <RecipeCard key={r.id} r={r} />
            ))}
          </ScrollView>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 22, paddingBottom: 10 },
  mine: { width: 270, height: 236, borderRadius: 12, overflow: 'hidden', marginHorizontal: 4, backgroundColor: colors.surfaceAlt },
  mineEmoji: { position: 'absolute', alignSelf: 'center', top: 30 },
  mineFoot: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'flex-end' },
});
