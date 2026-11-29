import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { dietById } from '../../src/data/diets';
import { useSelectedDate } from '../../src/lib/selectedDate';
import { useStore } from '../../src/lib/store';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { SectionTitle } from '../../src/ui/Card';
import { FabCluster } from '../../src/ui/Fab';
import { Gradient } from '../../src/ui/Gradient';
import { MenuCard } from '../../src/ui/MenuCard';
import { ShortcutsSheet } from '../../src/ui/ShortcutsSheet';
import { Icon, Link, Touch } from '../../src/ui/Touch';
import { TrendsPreview } from '../../src/ui/TrendsPreview';
import { Txt } from '../../src/ui/Txt';

const GOLD = '#E8B53C';

export default function DietTools() {
  const { t } = useTranslation();
  const store = useStore();
  const { dateISO } = useSelectedDate();
  const [shortcuts, setShortcuts] = useState(false);
  const diet = store.plan.dietId ? dietById(store.plan.dietId) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('tabs.dietTools', 'Diet Tools')} premium />
      <ScrollView contentContainerStyle={{ paddingBottom: 90 }}>
        <MenuCard
          items={[
            {
              key: 'diet',
              icon: 'fire',
              color: GOLD,
              title: t('dietTools.myDiet', 'My Diet'),
              subtitle: diet ? t(`diets.${diet.id}.name`, diet.name) : t('dietTools.myDietSub', 'Find a diet that fits your lifestyle'),
              right: <Link label={diet ? t('dietTools.change', 'Change') : t('dietTools.select', 'Select')} size={18} weight="regular" onPress={() => router.push('/diets')} />,
              onPress: () => router.push(diet ? `/diet/${diet.id}` : '/diets'),
            },
          ]}
        />
        <MenuCard
          items={[
            { key: 'recipes', icon: 'chef-hat', color: GOLD, title: t('dietTools.recipes', 'Premium Recipes & Meals'), subtitle: t('dietTools.recipesSub', 'Healthy recipes with full nutrition info'), onPress: () => router.push('/recipes') },
            { key: 'menus', icon: 'book-open-variant', color: GOLD, title: t('dietTools.menus', 'Premium Menus'), subtitle: t('dietTools.menusSub', 'Ready-made daily menus for your calorie level'), onPress: () => router.push('/menus') },
            { key: 'planner', icon: 'calendar-clock', color: GOLD, title: t('dietTools.planner', 'Meal Planner'), subtitle: t('dietTools.plannerSub', "Plan your week's meals in advance"), onPress: () => router.push('/planner') },
            { key: 'menuScan', icon: 'book-search-outline', color: '#A07CF5', title: t('dietTools.menuScan', 'Restaurant Menu AI Scan'), subtitle: t('dietTools.menuScanSub', 'Personalized dish recommendations'), onPress: () => router.push(`/scan?mode=menu&date=${dateISO}`) },
          ]}
        />
        <MenuCard
          items={[
            {
              key: 'fasting',
              icon: 'timer-outline',
              color: colors.green,
              title: t('dietTools.fasting', 'Intermittent Fasting'),
              subtitle: t('dietTools.fastingSub', 'Enable fasting timer and configure fasting tools'),
              onPress: () => router.push('/fasting'),
            },
          ]}
        />
        <Touch onPress={() => router.push('/paywall')} style={styles.bannerWrap}>
          <Gradient colors={['#7A3B12', '#C4671E', '#4E8A2E']} direction="diagonal" style={styles.banner}>
            <View style={{ flex: 1 }}>
              <Txt size={30} weight="bold" color="#FFFFFF">
                {t('dietTools.premium', 'Premium')}
              </Txt>
              <Txt size={24} weight="semibold" color="#F5C242">
                {t('dietTools.calorieCounting', 'Calorie Counting')}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
                <Txt size={17} weight="medium" color="#FFFFFF">
                  {t('dietTools.learnMore', 'LEARN MORE')}
                </Txt>
                <Icon name="chevron-right" size={22} color="#FFFFFF" />
              </View>
            </View>
            <Txt size={64}>🥗</Txt>
          </Gradient>
        </Touch>
        <SectionTitle title={t('drawer.trends', 'My Diet Trends')} />
        <TrendsPreview />
      </ScrollView>
      <FabCluster onPlus={() => setShortcuts(true)} />
      <ShortcutsSheet visible={shortcuts} onClose={() => setShortcuts(false)} dateISO={dateISO} />
    </View>
  );
}

const styles = StyleSheet.create({
  bannerWrap: { marginHorizontal: 8, marginTop: 8, borderRadius: 12, overflow: 'hidden' },
  banner: { flexDirection: 'row', alignItems: 'center', padding: 18, minHeight: 150 },
});
