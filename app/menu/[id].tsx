import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { menuById, menuDay } from '../../src/data/menus';
import { fmtNum, shortDate } from '../../src/lib/format';
import { mealFromFood, recipeAsFood } from '../../src/lib/foodLog';
import { useSelectedDate } from '../../src/lib/selectedDate';
import { useStore } from '../../src/lib/store';
import { colors } from '../../src/theme';
import { goBack } from '../../src/ui/AppHeader';
import { EmptyState } from '../../src/ui/EmptyState';
import { Gradient } from '../../src/ui/Gradient';
import { IconBtn, Link, Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

export default function MenuDetail() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { dateISO } = useSelectedDate();
  const [day, setDay] = useState(0);
  const m = menuById(id);
  if (!m) return <EmptyState icon="book-open-variant" text={t('menus.missing', 'This menu is not available.')} />;
  const items = menuDay(m, day);
  const total = items.reduce((a, i) => a + i.calories, 0);
  const mealAvg = Math.round((items[0].calories + items[1].calories + items[2].calories) / 3 / 50) * 50;
  const snack = items[3].calories;

  const addDay = () => {
    Alert.alert(
      t('menus.addDayQ', "Add Day {{n}}'s meals?", { n: day + 1 }),
      t('menus.addDayBody', 'All {{c}} foods ({{k}} cals) will be logged to {{date}}.', { c: items.length, k: fmtNum(total), date: shortDate(dateISO) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('menus.planInstead', 'Plan Instead'),
          onPress: () =>
            items.forEach((it) =>
              store.addPlannedMeal({ dateISO, mealType: it.mealType, name: it.recipe.name, recipeId: it.recipe.id, servings: it.servings, calories: it.calories, proteinG: it.proteinG, carbsG: it.carbsG, fatG: it.fatG })
            ),
        },
        {
          text: t('foodSearch.log', 'Log'),
          onPress: () => {
            store.addMeals(items.map((it) => mealFromFood(recipeAsFood(it.recipe.id)!, { label: '1 serving' }, it.servings, it.mealType, dateISO, 'recipe')));
            router.back();
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <Gradient colors={m.colors} style={[styles.hero, { paddingTop: insets.top + 20 }]}>
          <IconBtn name="close" size={26} color="#FFFFFF" onPress={goBack} style={styles.close} />
          <Txt size={84} align="center">
            {m.emojis.join('')}
          </Txt>
          <Txt size={22} weight="semibold" color="#FFFFFF" lh={28} style={{ marginTop: 16 }}>
            {t(`menus.${m.id}.tagline`, m.tagline)}
          </Txt>
        </Gradient>
        <Txt size={17} lh={24} style={{ padding: 16 }}>
          {t('menus.description', 'Savor the tastes and flavors in these menus that give you complete nutrition on a {{k}}-calorie plan. Meals are about {{m}} calories each, with snacks totaling about {{s}} calories.', {
            k: fmtNum(m.kcal),
            m: fmtNum(mealAvg),
            s: fmtNum(snack),
          })}
        </Txt>
        <Txt size={18} weight="medium" style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
          {t('menus.daily', 'Daily Menus')}
        </Txt>
        <View style={styles.days}>
          {Array.from({ length: 7 }, (_, i) => (
            <Touch key={i} feedback="none" onPress={() => setDay(i)} style={[styles.dayTab, i === day && styles.dayTabSel]}>
              <Txt size={18} color={colors.accent} weight={i === day ? 'semibold' : 'regular'}>
                {i + 1}
              </Txt>
            </Touch>
          ))}
        </View>
        <View style={styles.dayHead}>
          <Txt size={18} weight="medium" style={{ flex: 1 }}>
            {t('menus.day', 'Day {{n}}', { n: day + 1 })} · {fmtNum(total)} cals
          </Txt>
          <Link label={t('menus.addDay', "Add Day's Meals")} size={17} weight="regular" onPress={addDay} />
        </View>
        {items.map((it) => (
          <Touch key={it.mealType} onPress={() => router.push(`/recipe/${it.recipe.id}`)} style={styles.mealWrap}>
            <Gradient colors={[it.recipe.color, '#101010']} direction="vertical" style={styles.meal}>
              <Txt size={100} align="center" style={{ marginTop: 14 }}>
                {it.recipe.emoji}
              </Txt>
              <View style={styles.mealFoot}>
                <View style={{ flex: 1 }}>
                  <Txt size={16} color="#FFFFFF">
                    {it.mealType === 'snack' ? t('dash.snacks', 'Snacks') : t(`mealType.${it.mealType}`)}
                  </Txt>
                  <Txt size={18} weight="semibold" color="#FFFFFF" numberOfLines={2}>
                    {t(`recipes.${it.recipe.id}.name`, it.recipe.name)}
                    {it.servings !== 1 ? ` × ${fmtNum(it.servings, 1)}` : ''}
                  </Txt>
                </View>
                <Txt size={22} weight="semibold" color="#FFFFFF">
                  {fmtNum(it.calories)}
                </Txt>
              </View>
            </Gradient>
          </Touch>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 16, paddingBottom: 22 },
  close: { position: 'absolute', right: 12, top: 40, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 22 },
  days: { flexDirection: 'row', backgroundColor: colors.surface },
  dayTab: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center' },
  dayTabSel: { backgroundColor: '#2E3D4A', borderBottomWidth: 3, borderBottomColor: colors.accent },
  dayHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 18 },
  mealWrap: { marginHorizontal: 15, marginBottom: 14, borderRadius: 14, overflow: 'hidden' },
  meal: { height: 250 },
  mealFoot: { position: 'absolute', left: 16, right: 16, bottom: 14, flexDirection: 'row', alignItems: 'flex-end' },
});
