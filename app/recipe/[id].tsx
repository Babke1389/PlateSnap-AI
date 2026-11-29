import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dbFood, scaleFood } from '../../src/data/foods';
import { CONTAINS_LABEL, DIET_TAG_LABEL, FREE_LABEL, recipeById, recipeLabels, recipeNutrition } from '../../src/data/recipes';
import { MacroPie, macroPercents } from '../../src/food/MacroPie';
import { inferMealType } from '../../src/lib/calories';
import { fmtNum } from '../../src/lib/format';
import { mealFromFood, recipeAsFood } from '../../src/lib/foodLog';
import { useSelectedDate } from '../../src/lib/selectedDate';
import { useStore } from '../../src/lib/store';
import { MealType, SavedMealItem } from '../../src/lib/types';
import { colors } from '../../src/theme';
import { goBack } from '../../src/ui/AppHeader';
import { Chip } from '../../src/ui/Chip';
import { DateNav } from '../../src/ui/DateNav';
import { Divider } from '../../src/ui/Divider';
import { EmptyState } from '../../src/ui/EmptyState';
import { Gradient } from '../../src/ui/Gradient';
import { MoreMenu } from '../../src/ui/MoreMenu';
import { PillButton } from '../../src/ui/PillButton';
import { Sheet } from '../../src/ui/Sheet';
import { IconBtn, Link, Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';
import { Stepper } from '../../src/plan/parts';

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function RecipeDetail() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { dateISO: selected } = useSelectedDate();
  const r = recipeById(id);
  const [logOpen, setLogOpen] = useState(false);
  const [review, setReview] = useState(false);
  const [servings, setServings] = useState(1);
  const [mealType, setMealType] = useState<MealType>(r?.section === 'breakfast' || r?.section === 'lunch' || r?.section === 'dinner' || r?.section === 'snack' ? r.section : inferMealType());
  const [dateISO, setDateISO] = useState(selected);

  if (!r) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <EmptyState icon="chef-hat" text={t('recipes.missing', 'This recipe is not available.')} />
      </View>
    );
  }
  const n = recipeNutrition(r);
  const pct = macroPercents(n.carbsG, n.proteinG, n.fatG);
  const labels = recipeLabels(r);
  const food = recipeAsFood(r.id)!;
  const fav = store.isFavoriteFood(food.id);
  const name = t(`recipes.${r.id}.name`, r.name);
  const ingLabel = (idx: number) => t(`recipes.${r.id}.ing${idx}`, r.ingredients[idx].label);
  const stepText = (idx: number) => t(`recipes.${r.id}.step${idx}`, r.steps[idx]);

  const addToShopping = () => {
    store.addShoppingItems(r.ingredients.map((_, idx) => ingLabel(idx)));
    Alert.alert(t('recipes.addedShopping', 'Added to Shopping List'), t('recipes.addedShoppingBody', '{{n}} ingredients added.', { n: r.ingredients.length }));
  };

  const copyCustomize = () => {
    const ingredients: SavedMealItem[] = r.ingredients.map((i, idx) => {
      const f = dbFood(i.food)!;
      const s = scaleFood(f, { label: 'g', grams: i.grams }, 1);
      return { foodId: f.id, name: ingLabel(idx), servings: 1, servingLabel: `${i.grams} g`, calories: s.calories, proteinG: s.proteinG, carbsG: s.carbsG, fatG: s.fatG, micros: s.micros };
    });
    const copy = store.addRecipe({ name: `${name} (${t('recipes.copy', 'my version')})`, servings: r.servings, ingredients, instructions: r.steps.map((_, idx) => stepText(idx)).join('\n'), emoji: r.emoji });
    router.push(`/recipe-edit?id=${copy.id}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <Gradient colors={[r.color, '#0B0B0B']} direction="vertical" style={[styles.hero, { paddingTop: insets.top }]}>
          <View style={styles.heroBar}>
            <IconBtn name="arrow-left" size={26} onPress={goBack} />
            <Txt size={20} weight="medium" style={{ flex: 1, marginLeft: 8 }}>
              {t('recipes.premiumMeal', 'Premium Meal')}
            </Txt>
            <IconBtn name={fav ? 'star' : 'star-outline'} size={28} color={fav ? colors.yellow : '#FFFFFF'} onPress={() => store.toggleFavoriteFood(food)} />
            <MoreMenu
              color="#FFFFFF"
              items={[
                { label: t('recipes.toShopping', 'Add to Shopping List'), onPress: addToShopping },
                { label: t('recipes.toPlanner', 'Add to Meal Planner'), onPress: () => router.push(`/planner?recipe=${r.id}`) },
                { label: t('recipes.share', 'Share Recipe'), onPress: () => Share.share({ message: `${name}\n\n${r.ingredients.map((_, idx) => `• ${ingLabel(idx)}`).join('\n')}\n\n${r.steps.map((_, idx) => `${idx + 1}. ${stepText(idx)}`).join('\n')}` }).catch(() => {}) },
              ]}
            />
          </View>
          <Txt size={120} align="center" style={{ marginTop: 10 }}>
            {r.emoji}
          </Txt>
          <Txt size={26} color="#FFFFFF" style={{ paddingHorizontal: 16, marginTop: 8, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 }}>
            {name}
          </Txt>
        </Gradient>

        <Txt size={17} lh={24} style={{ padding: 16 }}>
          {t(`recipes.${r.id}.description`, r.description)}
        </Txt>
        <View style={styles.logRow}>
          <View style={{ flex: 1 }} />
          <PillButton label={t('foodSearch.log', 'Log')} variant="green" size="lg" style={{ width: 130 }} onPress={() => setLogOpen(true)} />
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Txt size={28} color={colors.green}>
              {fmtNum(n.calories)}
            </Txt>
            <Txt size={15} color={colors.green}>
              {t('food.calsShort', 'cals')}
            </Txt>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
          <Txt size={13} color={colors.textMuted}>
            {t('recipes.meta', '{{s}} servings · {{m}} min', { s: r.servings, m: r.minutes })}
          </Txt>
          {r.ingredients.map((i, idx) => (
            <View key={i.food + i.label} style={styles.ing}>
              <Txt size={26} style={{ width: 44 }}>
                {dbFood(i.food)?.emoji ?? '🥄'}
              </Txt>
              <Txt size={17} style={{ flex: 1 }}>
                {ingLabel(idx)}
              </Txt>
            </View>
          ))}
        </View>

        <Txt size={18} weight="medium" style={styles.h}>
          {t('recipes.steps', 'Instructions')}
        </Txt>
        {r.steps.map((s, i) => (
          <View key={i} style={styles.step}>
            <View style={styles.stepNum}>
              <Txt size={14} weight="bold" color="#0B2533">
                {i + 1}
              </Txt>
            </View>
            <Txt size={16} lh={22} style={{ flex: 1, marginLeft: 12 }}>
              {t(`recipes.${r.id}.step${i}`, s)}
            </Txt>
          </View>
        ))}

        <View style={styles.tags}>
          {labels.contains.map((c) => (
            <View key={c} style={[styles.tag, { backgroundColor: '#B8394A' }]}>
              <Txt size={16} color="#FFFFFF">
                {t(`recipes.contains.${c}`, CONTAINS_LABEL[c])}
              </Txt>
            </View>
          ))}
          {labels.free.map((c) => (
            <View key={c} style={[styles.tag, { backgroundColor: '#2E8B3E' }]}>
              <Txt size={16} color="#FFFFFF">
                {t(`recipes.free.${c}`, FREE_LABEL[c])}
              </Txt>
            </View>
          ))}
          {labels.diet.map((c) => (
            <View key={c} style={[styles.tag, { backgroundColor: '#1E6FA8' }]}>
              <Txt size={16} color="#FFFFFF">
                {t(`recipes.tag.${c}`, DIET_TAG_LABEL[c])}
              </Txt>
            </View>
          ))}
        </View>
        <Divider />

        <Txt size={18} weight="medium" style={styles.h}>
          {t('recipes.nutritionIn', 'Nutrition in 1 serving')}
        </Txt>
        <View style={styles.pieRow}>
          <View style={{ alignItems: 'center' }}>
            <MacroPie carbsG={n.carbsG} proteinG={n.proteinG} fatG={n.fatG} size={120} />
          </View>
          <View style={{ marginLeft: 22 }}>
            <Txt size={17} color={colors.carbs}>
              {t('dash.tCarbs', 'T. Carbs')} <Txt size={17}>{fmtNum(n.carbsG)}g</Txt> <Txt size={14} color={colors.textMuted}>{pct.carbs}%</Txt>
            </Txt>
            <Txt size={17} color={colors.protein} style={{ marginTop: 4 }}>
              {t('common.protein')} <Txt size={17}>{fmtNum(n.proteinG)}g</Txt> <Txt size={14} color={colors.textMuted}>{pct.protein}%</Txt>
            </Txt>
            <Txt size={17} color={colors.fat} style={{ marginTop: 4 }}>
              {t('common.fat')} <Txt size={17}>{fmtNum(n.fatG)}g</Txt> <Txt size={14} color={colors.textMuted}>{pct.fat}%</Txt>
            </Txt>
            {n.micros.fiberG !== undefined ? (
              <Txt size={14} color={colors.textMuted} style={{ marginTop: 6 }}>
                {t('nutrients.fiberG', 'Fiber')} {fmtNum(n.micros.fiberG, 1)}g · {t('nutrients.sodiumMg', 'Sodium')} {fmtNum(n.micros.sodiumMg ?? 0)}mg
              </Txt>
            ) : null}
          </View>
        </View>
        <Divider />
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 16 }}>
          <Link label={t('recipes.review', 'Review Ingredients')} size={17} weight="regular" onPress={() => setReview(true)} style={{ paddingVertical: 14 }} />
          <Link label={t('recipes.customize', 'Copy & Customize Meal')} size={17} weight="regular" onPress={copyCustomize} style={{ paddingVertical: 14 }} />
          <Link label={t('food.compare', 'Compare with Another Food')} size={17} weight="regular" onPress={() => router.push(`/compare?a=${encodeURIComponent(food.id)}`)} style={{ paddingVertical: 14 }} />
        </View>
      </ScrollView>

      <Sheet visible={logOpen} onClose={() => setLogOpen(false)} title={t('recipes.logTitle', 'Log Recipe')}>
        <View style={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MEALS.map((m) => (
              <Chip key={m} label={t(`mealType.${m}`)} selected={m === mealType} onPress={() => setMealType(m)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
            <Txt size={16} style={{ flex: 1 }}>
              {t('recipes.servings', 'Servings')}
            </Txt>
            <Stepper value={fmtNum(servings, 1)} onMinus={() => setServings((s) => Math.max(0.5, s - 0.5))} onPlus={() => setServings((s) => Math.min(6, s + 0.5))} />
          </View>
          <DateNav dateISO={dateISO} onChange={setDateISO} />
          <PillButton
            label={t('food.logCals', 'Log {{n}} cals', { n: fmtNum(n.calories * servings) })}
            variant="green"
            size="lg"
            onPress={() => {
              store.addMeal(mealFromFood(food, food.serving, servings, mealType, dateISO, 'recipe'));
              setLogOpen(false);
              router.back();
            }}
          />
        </View>
      </Sheet>

      <Sheet visible={review} onClose={() => setReview(false)} title={t('recipes.review', 'Review Ingredients')}>
        <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ padding: 16 }}>
          {r.ingredients.map((i, idx) => {
            const f = dbFood(i.food);
            const s = f ? scaleFood(f, { label: 'g', grams: i.grams }, 1) : null;
            return (
              <Touch key={i.food + i.label} feedback="none" onPress={() => f && router.push(`/food/${encodeURIComponent(f.id)}`)} style={styles.reviewRow}>
                <Txt size={22} style={{ width: 36 }}>
                  {f?.emoji ?? '🥄'}
                </Txt>
                <View style={{ flex: 1 }}>
                  <Txt size={15}>{ingLabel(idx)}</Txt>
                  <Txt size={12} color={colors.textMuted}>
                    {i.grams} g{s ? ` · P ${s.proteinG} · C ${s.carbsG} · F ${s.fatG}` : ''}
                  </Txt>
                </View>
                <Txt size={15} color={colors.green}>
                  {s ? fmtNum(s.calories) : '—'}
                </Txt>
              </Touch>
            );
          })}
          <Txt size={13} color={colors.textMuted} style={{ marginTop: 10 }}>
            {t('recipes.wholeRecipe', 'Amounts are for the whole recipe ({{n}} servings).', { n: r.servings })}
          </Txt>
        </ScrollView>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingBottom: 18 },
  heroBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, height: 58 },
  logRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  ing: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  h: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 10 },
  step: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 6 },
  stepNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, paddingTop: 22 },
  tag: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8, marginRight: 10, marginBottom: 10 },
  pieRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingBottom: 20 },
  reviewRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
