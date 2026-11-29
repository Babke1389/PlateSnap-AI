import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { addDaysISO, todayISO } from '../src/lib/calories';
import { fmtNum, kgToDisplay, shortDate } from '../src/lib/format';
import { latestWeight } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { BottomLinks } from '../src/ui/BottomLinks';
import { Divider } from '../src/ui/Divider';
import { PillButton } from '../src/ui/PillButton';
import { ProgressBar } from '../src/ui/ProgressBar';
import { Icon, IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';
import { WeightLineChart } from '../src/weight/WeightLineChart';

type Period = 'week' | 'month' | 'quarter' | 'year' | 'all';
const PERIODS: Period[] = ['week', 'month', 'quarter', 'year', 'all'];
const DAYS: Record<Period, number> = { week: 7, month: 30, quarter: 91, year: 365, all: 0 };

export default function WeightScreen() {
  const { t } = useTranslation();
  const store = useStore();
  const [period, setPeriod] = useState<Period>('month');
  const units = store.profile?.units ?? 'metric';
  const last = latestWeight(store);
  const first = store.weightLog[0];
  const startKg = store.plan.startWeightKg ?? first?.weightKg ?? store.profile?.weightKg ?? 0;
  const startISO = store.plan.startDateISO ?? first?.dateISO ?? todayISO();
  const goalKg = store.profile?.goalWeightKg ?? startKg;
  const currentKg = last?.weightKg ?? store.profile?.weightKg ?? startKg;
  const total = goalKg - startKg;
  const progress = Math.abs(total) < 0.05 ? 0 : Math.max(0, Math.min(1, (currentKg - startKg) / total));
  const disp = (kg: number) => kgToDisplay(kg, units);

  const today = todayISO();
  const fromISO = period === 'all' ? first?.dateISO ?? addDaysISO(today, -30) : addDaysISO(today, -DAYS[period] + 1);
  const periodLabel = (p: Period) =>
    p === 'week'
      ? t('weight.period.week', 'Week')
      : p === 'month'
        ? t('weight.period.month', 'Month')
        : p === 'quarter'
          ? t('weight.period.quarter', '3 Months')
          : p === 'year'
            ? t('weight.period.year', 'Year')
            : t('weight.period.all', 'All');
  const pi = PERIODS.indexOf(period);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('drawer.weight', 'Weight')} premium />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.lastRow}>
          <View style={{ flex: 1 }}>
            <Txt size={17}>{t('weight.last', 'Last Weigh-in')}</Txt>
            {last ? (
              <>
                <Txt size={30} color={colors.accent} style={{ marginTop: 2 }}>
                  {fmtNum(disp(last.weightKg).value, 1)} {disp(last.weightKg).unit}
                </Txt>
                <Txt size={15} color={colors.textMuted}>
                  {last.dateISO === today ? t('common.today') : shortDate(last.dateISO)}
                </Txt>
              </>
            ) : (
              <Txt size={15} color={colors.textMuted} style={{ marginTop: 6 }}>
                {t('weight.none', 'No weigh-ins yet')}
              </Txt>
            )}
          </View>
          <PillButton label={t('weight.logWeighIn', 'Log Weigh-in')} variant="tonal" onPress={() => router.push('/weigh-in')} style={{ backgroundColor: '#262626' }} />
        </View>
        <Divider />

        <View style={styles.block}>
          <Txt size={17} weight="medium">
            {t('weight.stats', 'Current Weight Stats')}
          </Txt>
          <View style={styles.progressHead}>
            <Txt size={17}>
              {t('weight.progress', 'Progress')}{' '}
              <Txt size={15} color={colors.textMuted}>
                {t('weight.since', 'since {{date}}', { date: shortDate(startISO) })}
              </Txt>
            </Txt>
            <Txt size={17}>{Math.round(progress * 100)} %</Txt>
          </View>
          <ProgressBar value={progress} max={1} height={8} color={colors.green} track="#3A3A3C" style={{ marginTop: 10 }} />
          <View style={styles.progressFoot}>
            <Txt size={16}>
              {fmtNum(disp(startKg).value, 1)} {disp(startKg).unit}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="flag-outline" size={24} color={colors.textSecondary} />
              <Txt size={16} style={{ marginLeft: 6 }}>
                {fmtNum(disp(goalKg).value, 1)} {disp(goalKg).unit}
              </Txt>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end', marginTop: 20 }}>
            <Link label={t('weight.history', 'View Weight History')} size={17} weight="regular" onPress={() => router.push('/weight-history')} />
          </View>
        </View>
        <Divider />

        <View style={styles.block}>
          <Txt size={17} weight="medium">
            {t('weight.chart', 'Weight Chart')}
          </Txt>
          <View style={styles.rangeRow}>
            <Txt size={17} color={colors.accent} style={{ flex: 1 }}>
              {shortDate(fromISO)} - {shortDate(today)}
            </Txt>
            <IconBtn name="chevron-left" color={colors.accent} size={30} disabled={pi === 0} onPress={() => setPeriod(PERIODS[pi - 1])} />
            <Touch onPress={() => setPeriod(PERIODS[(pi + 1) % PERIODS.length])} style={{ minWidth: 80, alignItems: 'center' }}>
              <Txt size={17} color={colors.accent}>
                {periodLabel(period)}
              </Txt>
            </Touch>
            <IconBtn name="chevron-right" color={colors.accent} size={30} disabled={pi === PERIODS.length - 1} onPress={() => setPeriod(PERIODS[pi + 1])} />
          </View>
          <WeightLineChart
            points={store.weightLog.map((w) => ({ dateISO: w.dateISO, value: disp(w.weightKg).value }))}
            fromISO={fromISO}
            toISO={today}
            goal={disp(goalKg).value}
            unit={disp(goalKg).unit}
          />
        </View>
      </ScrollView>
      <BottomLinks
        links={[
          { label: t('weight.plan', 'Weight Plan'), onPress: () => router.push('/plan?tab=weight') },
          { label: t('weight.settings', 'Settings'), onPress: () => router.push('/app-settings?section=weight') },
          { label: t('weight.help', 'Help & Tips'), onPress: () => router.push('/help?topic=weight') },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  lastRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 22 },
  block: { paddingHorizontal: 16, paddingVertical: 20 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  progressFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  rangeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 8 },
});
