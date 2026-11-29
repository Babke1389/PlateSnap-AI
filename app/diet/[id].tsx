import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dietById } from '../../src/data/diets';
import { RECIPES, recipeNutrition } from '../../src/data/recipes';
import { MacroPie } from '../../src/food/MacroPie';
import { fmtNum } from '../../src/lib/format';
import { useStore } from '../../src/lib/store';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { SectionTitle } from '../../src/ui/Card';
import { EmptyState } from '../../src/ui/EmptyState';
import { Gradient } from '../../src/ui/Gradient';
import { PillButton } from '../../src/ui/PillButton';
import { Icon, Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

export default function DietDetail() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const d = dietById(id);
  if (!d) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={t('drawer.diets', 'Premium Diets')} />
        <EmptyState icon="food-off-outline" text={t('diets.missing', 'This diet is not available.')} />
      </View>
    );
  }
  const active = store.plan.dietId === d.id;
  const kcal = store.targets?.calorieTarget ?? 2000;
  const g = {
    carbs: Math.round((kcal * d.split.carbsPct) / 100 / 4),
    protein: Math.round((kcal * d.split.proteinPct) / 100 / 4),
    fat: Math.round((kcal * d.split.fatPct) / 100 / 9),
  };
  // Recipes whose macro balance is close to this diet's split.
  const fits = RECIPES.map((r) => {
    const n = recipeNutrition(r);
    const tot = Math.max(n.carbsG * 4 + n.proteinG * 4 + n.fatG * 9, 1);
    const err =
      Math.abs((n.carbsG * 4) / tot - d.split.carbsPct / 100) +
      Math.abs((n.proteinG * 4) / tot - d.split.proteinPct / 100) +
      Math.abs((n.fatG * 9) / tot - d.split.fatPct / 100);
    const vegOk = (d.id !== 'vegetarian' && d.id !== 'vegan') || r.vegetarian;
    return { r, n, err: vegOk ? err : 9 };
  })
    .sort((a, b) => a.err - b.err)
    .slice(0, 6);

  const start = () => {
    const apply = () => {
      store.updatePlan({ dietId: d.id, macroSplit: d.id === 'calorie-counting' ? null : d.split });
      if (d.fasting) router.push('/fasting');
      else router.back();
    };
    Alert.alert(
      t('diets.startQ', 'Start {{name}}?', { name: t(`diets.${d.id}.name`, d.subtitle ?? d.name) }),
      t('diets.startBody', 'Your macro targets will change to {{c}}% carbs, {{p}}% protein and {{f}}% fat. Your calorie budget stays the same.', {
        c: d.split.carbsPct,
        p: d.split.proteinPct,
        f: d.split.fatPct,
      }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('diets.start', 'Start Diet'), onPress: apply },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t(`diets.${d.id}.name`, d.subtitle ?? d.name)} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Gradient colors={d.colors} style={styles.hero}>
          <Txt size={34} weight="bold" color="#FFFFFF">
            {t(`diets.${d.id}.name`, d.name)}
          </Txt>
          {d.subtitle ? (
            <Txt size={20} color="#F5D27A">
              {t(`diets.${d.id}.subtitle`, d.subtitle)}
            </Txt>
          ) : null}
          <Txt size={46} style={{ marginTop: 14 }}>
            {d.emojis.join(' ')}
          </Txt>
          <Txt size={17} color="#FFFFFF" lh={23} style={{ marginTop: 12 }}>
            {t(`diets.${d.id}.tagline`, d.tagline)}
          </Txt>
        </Gradient>

        <View style={styles.block}>
          {d.about.map((p, i) => (
            <Txt key={i} size={16} color={colors.textSecondary} lh={23} style={{ marginBottom: 10 }}>
              {t(`diets.${d.id}.about${i}`, p)}
            </Txt>
          ))}
        </View>

        <View style={[styles.block, styles.macroRow]}>
          <MacroPie carbsG={g.carbs} proteinG={g.protein} fatG={g.fat} size={110} />
          <View style={{ flex: 1, marginLeft: 18 }}>
            <Txt size={15} color={colors.textMuted}>
              {t('diets.dailyTargets', 'Daily targets at {{n}} cals', { n: fmtNum(kcal) })}
            </Txt>
            <Txt size={16} color={colors.carbs} style={{ marginTop: 6 }}>
              {t('dash.tCarbs', 'T. Carbs')} {g.carbs}g · {d.split.carbsPct}%
            </Txt>
            <Txt size={16} color={colors.protein}>
              {t('common.protein')} {g.protein}g · {d.split.proteinPct}%
            </Txt>
            <Txt size={16} color={colors.fat}>
              {t('common.fat')} {g.fat}g · {d.split.fatPct}%
            </Txt>
          </View>
        </View>

        <SectionTitle title={t('diets.principles', 'How it works')} />
        <View style={styles.block}>
          {d.principles.map((p, i) => (
            <View key={i} style={styles.bullet}>
              <Icon name="check-circle-outline" size={20} color={colors.green} />
              <Txt size={16} style={{ flex: 1, marginLeft: 10 }} lh={22}>
                {t(`diets.${d.id}.principle${i}`, p)}
              </Txt>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>
          <View style={[styles.listBox, { marginRight: 6 }]}>
            <Txt size={16} weight="semibold" color={colors.green}>
              {t('diets.enjoy', 'Enjoy')}
            </Txt>
            {d.enjoy.map((x, i) => (
              <Txt key={i} size={14} color={colors.textSecondary} lh={20} style={{ marginTop: 6 }}>
                • {t(`diets.${d.id}.enjoy${i}`, x)}
              </Txt>
            ))}
          </View>
          <View style={[styles.listBox, { marginLeft: 6 }]}>
            <Txt size={16} weight="semibold" color={colors.orange}>
              {t('diets.limit', 'Limit')}
            </Txt>
            {d.limit.map((x, i) => (
              <Txt key={i} size={14} color={colors.textSecondary} lh={20} style={{ marginTop: 6 }}>
                • {t(`diets.${d.id}.limit${i}`, x)}
              </Txt>
            ))}
          </View>
        </View>

        <SectionTitle title={t('diets.recipes', 'Recipes that fit')} />
        {fits.map(({ r, n }) => (
          <Touch key={r.id} feedback="ripple" onPress={() => router.push(`/recipe/${r.id}`)} style={styles.recipe}>
            <View style={[styles.recipeIcon, { backgroundColor: r.color }]}>
              <Txt size={26}>{r.emoji}</Txt>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Txt size={16}>{t(`recipes.${r.id}.name`, r.name)}</Txt>
              <Txt size={14} color={colors.green}>
                {fmtNum(n.calories)} {t('food.calsShort', 'cals')} / {t('recipes.serving', 'serving')}
              </Txt>
            </View>
            <Icon name="chevron-right" size={22} color={colors.textMuted} />
          </Touch>
        ))}
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        {active ? (
          <PillButton
            label={t('diets.stop', 'Stop This Diet')}
            variant="tonal"
            size="lg"
            flex
            onPress={() => store.updatePlan({ dietId: null, macroSplit: null })}
          />
        ) : (
          <PillButton label={t('diets.start', 'Start Diet')} variant="green" size="lg" flex onPress={start} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 20, minHeight: 220 },
  block: { paddingHorizontal: 16, paddingTop: 16 },
  macroRow: { flexDirection: 'row', alignItems: 'center', paddingBottom: 8 },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  listBox: { flex: 1, backgroundColor: colors.surface, borderRadius: 12, padding: 14 },
  recipe: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  recipeIcon: { width: 50, height: 50, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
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
