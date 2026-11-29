import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULT_DASHBOARD_CARDS, useStore } from '../src/lib/store';
import { DashboardCardId } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { IconCircle } from '../src/ui/Card';
import { Toggle } from '../src/ui/Toggle';
import { IconBtn, IconName, Link } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const META: Record<DashboardCardId, { icon: IconName; color: string; label: string }> = {
  advice: { icon: 'lightbulb-on-outline', color: '#F5C242', label: 'My Daily Advice' },
  coach: { icon: 'creation', color: '#4FA3F7', label: 'AI Coach' },
  weight: { icon: 'scale-bathroom', color: '#6BB6DB', label: 'Weight' },
  plan: { icon: 'target', color: '#2ED3A0', label: 'My Weight Goal & Plan' },
  fasting: { icon: 'timer-sand', color: '#F5C242', label: 'Intermittent Fasting' },
  events: { icon: 'calendar-star', color: '#F5C242', label: 'Day Events' },
  streaks: { icon: 'fire', color: '#F7863A', label: 'Streaks' },
  invite: { icon: 'account-multiple-plus-outline', color: '#A06CF5', label: 'Invite Friends' },
};

export default function CustomizeScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { dashboardCards, setDashboardCards, update } = useStore();

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= dashboardCards.length) return;
    const next = [...dashboardCards];
    [next[i], next[j]] = [next[j], next[i]];
    setDashboardCards(next);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('dash.customizeDashboard', 'Customize Dashboard')} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <Txt size={15} color={colors.textSecondary} lh={21} style={{ padding: 16 }}>
          {t('customize.intro', 'Choose which cards appear on your Dashboard and in what order. The calorie budget always stays on top.')}
        </Txt>
        <View style={styles.fixed}>
          <IconCircle name="silverware-fork-knife" color={colors.green} />
          <Txt size={17} style={{ flex: 1, marginLeft: 14 }}>
            {t('dash.calorieBudget', 'Calorie Budget')}
          </Txt>
          <Txt size={13} color={colors.textMuted}>
            {t('customize.always', 'Always shown')}
          </Txt>
        </View>
        {dashboardCards.map((c, i) => {
          const m = META[c.id];
          return (
            <View key={c.id} style={styles.row}>
              <IconCircle name={m.icon} color={m.color} />
              <Txt size={17} style={{ flex: 1, marginLeft: 14 }} color={c.visible ? colors.textPrimary : colors.textMuted} numberOfLines={1}>
                {t(`customize.card.${c.id}`, m.label)}
              </Txt>
              <IconBtn name="chevron-up" size={26} box={38} color={i === 0 ? colors.textFaint : colors.textSecondary} disabled={i === 0} onPress={() => move(i, -1)} />
              <IconBtn
                name="chevron-down"
                size={26}
                box={38}
                color={i === dashboardCards.length - 1 ? colors.textFaint : colors.textSecondary}
                disabled={i === dashboardCards.length - 1}
                onPress={() => move(i, 1)}
              />
              <View style={{ marginLeft: 8 }}>
                <Toggle
                  value={c.visible}
                  onChange={(v) => {
                    setDashboardCards(dashboardCards.map((x) => (x.id === c.id ? { ...x, visible: v } : x)));
                    if (c.id === 'invite' && v) update((s) => ({ ...s, inviteDismissed: false }));
                  }}
                />
              </View>
            </View>
          );
        })}
        <Link
          label={t('customize.reset', 'Reset to Default')}
          size={17}
          weight="regular"
          style={{ alignSelf: 'center', marginTop: 24 }}
          onPress={() => {
            setDashboardCards(DEFAULT_DASHBOARD_CARDS);
            update((s) => ({ ...s, inviteDismissed: false }));
          }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fixed: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
