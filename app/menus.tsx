import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { menuDay, MENUS, recommendedMenu } from '../src/data/menus';
import { RECIPES } from '../src/data/recipes';
import { getEffectiveTargets } from '../src/lib/nutrients';
import { useStore } from '../src/lib/store';
import { RecipeCard } from '../src/recipes/RecipeCard';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Chip } from '../src/ui/Chip';
import { Gradient } from '../src/ui/Gradient';
import { SearchBar } from '../src/ui/SearchBar';
import { Icon, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function MenusScreen() {
  const { t } = useTranslation();
  const store = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<number | null>(null);
  const budget = getEffectiveTargets(store.targets, store.customGoals).calories;
  const rec = recommendedMenu(budget);

  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const ids = new Set<string>();
    for (const m of MENUS) for (let d = 0; d < 7; d++) for (const it of menuDay(m, d)) ids.add(it.recipe.id);
    return RECIPES.filter((r) => ids.has(r.id) && (t(`recipes.${r.id}.name`, r.name).toLowerCase().includes(s) || r.name.toLowerCase().includes(s)));
  }, [q, t]);

  const menus = cat ? MENUS.filter((m) => m.kcal === cat) : MENUS;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('drawer.menus', 'Premium Menus')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.searchRow}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t('menus.search', 'Search Meals')} style={{ flex: 1 }} />
          <Touch onPress={() => setCat(cat ? null : rec.kcal)} style={styles.cats}>
            <Icon name="tag-multiple-outline" size={24} color={colors.accent} />
            <Txt size={17} color={colors.accent} style={{ marginLeft: 6 }}>
              {t('menus.categories', 'Categories')}
            </Txt>
          </Touch>
        </View>
        {q.trim() ? (
          <View style={{ paddingHorizontal: 12 }}>
            {found.map((r) => (
              <RecipeCard key={r.id} r={r} wide />
            ))}
          </View>
        ) : (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 }}>
              {MENUS.map((m) => (
                <Chip key={m.id} label={`${m.kcal} ${t('dash.cals', 'cals')}`} selected={cat === m.kcal} onPress={() => setCat(cat === m.kcal ? null : m.kcal)} />
              ))}
            </View>
            <Txt size={17} lh={24} style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
              {t('menus.intro', 'Dietitian-style menus with ideas for your meals and whole days of meals, for different calorie budgets, to make your meal planning easier.')}
            </Txt>
            {menus.map((m) => (
              <Touch key={m.id} onPress={() => router.push(`/menu/${m.id}`)} style={styles.cardWrap}>
                <Gradient colors={m.colors} style={styles.card}>
                  {m.emojis.map((e, i) => (
                    <Txt key={i} size={i === 0 ? 110 : 64} style={[styles.emoji, POS[i]]}>
                      {e}
                    </Txt>
                  ))}
                  <Txt size={44} weight="bold" color="#FFFFFF">
                    {m.kcal} {t('dash.cals', 'cals')}
                  </Txt>
                  <Txt size={22} weight="semibold" color="#FFFFFF">
                    {t('menus.premiumMenu', 'Premium Menu')}
                  </Txt>
                  <View style={{ flex: 1 }} />
                  <Txt size={20} weight="semibold" color="#FFFFFF" lh={26} style={{ textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 }}>
                    {t(`menus.${m.id}.tagline`, m.tagline)}
                  </Txt>
                </Gradient>
                {m.id === rec.id ? (
                  <View style={styles.badge}>
                    <Txt size={17} weight="medium" color="#FFFFFF">
                      {t('menus.recommended', 'Recommended')}
                    </Txt>
                  </View>
                ) : null}
              </Touch>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const POS = [
  { right: 10, top: 90 },
  { left: 30, bottom: 90 },
  { right: 30, bottom: 70 },
  { right: 130, top: 20 },
];

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  cats: { flexDirection: 'row', alignItems: 'center', marginLeft: 12 },
  cardWrap: { marginHorizontal: 15, marginBottom: 16, borderRadius: 14, overflow: 'hidden' },
  card: { height: 400, padding: 18 },
  emoji: { position: 'absolute', opacity: 0.95 },
  badge: { position: 'absolute', right: 0, top: 0, backgroundColor: '#F2992E', borderBottomLeftRadius: 14, paddingHorizontal: 16, paddingVertical: 6 },
});
