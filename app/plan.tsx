import { useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useStore } from '../src/lib/store';
import { PlanExercise } from '../src/plan/PlanExercise';
import { PlanMacros } from '../src/plan/PlanMacros';
import { PlanNutrients } from '../src/plan/PlanNutrients';
import { PlanOverview, PlanTab } from '../src/plan/PlanOverview';
import { PlanWeightCalories } from '../src/plan/PlanWeightCalories';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';
import { TopTabs } from '../src/ui/TopTabs';

export default function PlanScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ tab?: string }>();
  const store = useStore();
  const initial: PlanTab = params.tab === 'calories' ? 'weight' : ((params.tab as PlanTab) ?? 'overview');
  const [tab, setTab] = useState<PlanTab>(initial);
  const scroll = useRef<ScrollView>(null);

  const go = (next: PlanTab) => {
    setTab(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const tabs: { key: PlanTab; label: string }[] = [
    { key: 'overview', label: t('plan.tab.overview', 'Overview') },
    { key: 'weight', label: t('plan.tab.weight', 'Weight & Calories') },
    { key: 'macros', label: t('plan.tab.macros', 'Macros') },
    { key: 'nutrients', label: t('plan.tab.nutrients', 'Nutrients') },
    { key: 'exercise', label: t('plan.tab.exercise', 'Exercise Plan') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('plan.title', 'My Plan')} titleWeight="semibold" below={<TopTabs variant="header" tabs={tabs} value={tab} onChange={go} scrollable />} />
      {!store.profile || !store.targets ? (
        <EmptyState icon="account-alert-outline" text={t('plan.noProfile', 'Finish setting up your profile first.')} />
      ) : (
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 48 }}>
          {tab === 'overview' ? <PlanOverview goTab={go} /> : null}
          {tab === 'weight' ? <PlanWeightCalories /> : null}
          {tab === 'macros' ? <PlanMacros /> : null}
          {tab === 'nutrients' ? <PlanNutrients /> : null}
          {tab === 'exercise' ? <PlanExercise /> : null}
        </ScrollView>
      )}
    </View>
  );
}
