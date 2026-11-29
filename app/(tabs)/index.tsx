import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { CalorieBudgetCard } from '../../src/dashboard/CalorieBudgetCard';
import {
  AdviceSection,
  BottomLinksCard,
  CoachCard,
  EventsCard,
  FastingCard,
  InviteCard,
  PlanCard,
  StreaksCard,
  WeightCard,
} from '../../src/dashboard/Cards';
import { DaySheet, DaySheets } from '../../src/dashboard/DaySheets';
import { runAutopilot } from '../../src/lib/autopilot';
import { useSelectedDate } from '../../src/lib/selectedDate';
import { useStore } from '../../src/lib/store';
import { DashboardCardId } from '../../src/lib/types';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { DateNav } from '../../src/ui/DateNav';
import { FabCluster } from '../../src/ui/Fab';
import { MoreMenu } from '../../src/ui/MoreMenu';
import { ShortcutsSheet } from '../../src/ui/ShortcutsSheet';

export default function Dashboard() {
  const { t } = useTranslation();
  const { dateISO, setDateISO } = useSelectedDate();
  const { dashboardCards, settings, inviteDismissed, update, plan } = useStore();
  const [sheet, setSheet] = useState<DaySheet>(null);
  const [shortcuts, setShortcuts] = useState(false);

  useEffect(() => {
    if (plan.autopilot) update((s) => runAutopilot(s) ?? s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.autopilot]);

  const renderCard = (id: DashboardCardId) => {
    switch (id) {
      case 'advice':
        return settings.adviceEnabled ? <AdviceSection key={id} dateISO={dateISO} /> : null;
      case 'coach':
        return settings.aiCoachEnabled ? <CoachCard key={id} dateISO={dateISO} /> : null;
      case 'weight':
        return <WeightCard key={id} />;
      case 'plan':
        return <PlanCard key={id} />;
      case 'events':
        return <EventsCard key={id} dateISO={dateISO} onOpen={() => setSheet('events')} />;
      case 'streaks':
        return <StreaksCard key={id} />;
      case 'invite':
        return inviteDismissed ? null : <InviteCard key={id} />;
      case 'fasting':
        return <FastingCard key={id} />;
      default:
        return null;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="menu"
        center={<DateNav variant="inline" dateISO={dateISO} onChange={setDateISO} />}
        premium
        right={
          <MoreMenu
            color={colors.textPrimary}
            box={34}
            items={[
              { label: t('dash.customizeDashboard', 'Customize Dashboard'), onPress: () => router.push('/customize') },
              { label: t('dash.timeline', 'Dashboard Timeline'), onPress: () => router.push('/timelines') },
              { label: t('common.help', 'Help'), onPress: () => router.push('/help') },
            ]}
          />
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 16 }}>
        <CalorieBudgetCard
          dateISO={dateISO}
          onSelectDate={setDateISO}
          onWater={() => setSheet('water')}
          onSteps={() => setSheet('steps')}
          onNotes={() => setSheet('notes')}
        />
        {dashboardCards.filter((c) => c.visible).map((c) => renderCard(c.id))}
        <BottomLinksCard />
      </ScrollView>
      <FabCluster onPlus={() => setShortcuts(true)} onSecondary={() => router.push(`/scan?mode=meal&date=${dateISO}`)} />
      <DaySheets which={sheet} dateISO={dateISO} onClose={() => setSheet(null)} />
      <ShortcutsSheet visible={shortcuts} onClose={() => setShortcuts(false)} dateISO={dateISO} />
    </View>
  );
}
