import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { currentLocaleTag, todayISO } from '../src/lib/calories';
import { fmtNum, kgToDisplay, monthYear } from '../src/lib/format';
import { useSelectedDate } from '../src/lib/selectedDate';
import { completeLogStreak, isDayLogged, weighInStreakDays } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Divider } from '../src/ui/Divider';
import { Icon, IconBtn, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

function weeksOf(ym: string): string[][] {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  const weeks: string[][] = [];
  const cur = new Date(start);
  do {
    const w: string[] = [];
    for (let i = 0; i < 7; i++) {
      w.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push(w);
  } while (cur.getMonth() === m - 1);
  return weeks;
}

function shift(ym: string, d: number): string {
  const [y, m] = ym.split('-').map(Number);
  const x = new Date(y, m - 1 + d, 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
}

export default function StreaksScreen() {
  const { t } = useTranslation();
  const store = useStore();
  const { setDateISO } = useSelectedDate();
  const [ym, setYm] = useState(todayISO().slice(0, 7));
  const weeks = useMemo(() => weeksOf(ym), [ym]);
  const completed = new Set(store.completedDays);
  const weighed = new Map(store.weightLog.map((w) => [w.dateISO, w.weightKg]));
  const units = store.profile?.units ?? 'metric';
  const today = todayISO();
  const dayNames = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(currentLocaleTag(), { weekday: 'short' }).replace('.', '')
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('streaks.title', 'Streaks & Weight Chart')} />
      <View style={styles.monthRow}>
        <IconBtn name="chevron-left" size={30} onPress={() => setYm(shift(ym, -1))} />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 28 }}>
          <Icon name="calendar-month-outline" size={24} />
          <Txt size={18} weight="semibold" style={{ marginLeft: 10, textTransform: 'capitalize' }}>
            {monthYear(ym + '-01')}
          </Txt>
        </View>
        <IconBtn name="chevron-right" size={30} onPress={() => setYm(shift(ym, 1))} />
      </View>
      <View style={styles.dayNames}>
        {dayNames.map((d, i) => (
          <Txt key={i} size={15} color={colors.textSecondary} align="center" style={{ flex: 1 }}>
            {d}
          </Txt>
        ))}
      </View>
      <Divider />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 24 }}>
        {weeks.map((w) => (
          <View key={w[0]} style={styles.week}>
            {w.map((d) => {
              const inMonth = d.startsWith(ym);
              const kg = weighed.get(d);
              return (
                <Touch
                  key={d}
                  feedback="none"
                  onPress={() => {
                    setDateISO(d);
                    router.push('/meals');
                  }}
                  style={styles.cell}
                >
                  <Txt size={16} weight={d === today ? 'bold' : 'regular'} color={inMonth ? (d === today ? colors.textPrimary : colors.textSecondary) : colors.textFaint} align="center">
                    {Number(d.slice(8))}
                  </Txt>
                  <View style={[styles.lane, completed.has(d) ? { backgroundColor: colors.accent } : isDayLogged(store, d) ? styles.laneLogged : null]} />
                  <View style={[styles.lane, kg !== undefined ? { backgroundColor: colors.green } : null]}>
                    {kg !== undefined ? (
                      <Txt size={11} color="#0B1F10" weight="bold" align="center">
                        {fmtNum(kgToDisplay(kg, units).value, 1)}
                      </Txt>
                    ) : null}
                  </View>
                </Touch>
              );
            })}
          </View>
        ))}
        <View style={{ marginTop: 18 }}>
          <View style={styles.legend}>
            <Icon name="pencil" size={26} color={colors.accent} />
            <Txt size={17} color={colors.accent} style={{ flex: 1, marginLeft: 16 }}>
              {t('streaks.completeness', 'Completeness Streak')}
            </Txt>
            <Txt size={17}>{t('dash.dayUnit', { count: completeLogStreak(store), defaultValue_one: '{{count}} day', defaultValue_other: '{{count}} days' })}</Txt>
          </View>
          <View style={styles.legend}>
            <Icon name="scale-bathroom" size={26} color={colors.green} />
            <Txt size={17} color={colors.green} style={{ flex: 1, marginLeft: 16 }}>
              {t('streaks.weighIn', 'Weigh-In Streak')}
            </Txt>
            <Txt size={17}>{t('dash.dayUnit', { count: weighInStreakDays(store), defaultValue_one: '{{count}} day', defaultValue_other: '{{count}} days' })}</Txt>
          </View>
          <Txt size={13} color={colors.textMuted} style={{ marginTop: 12, paddingHorizontal: 8 }} lh={18}>
            {t('streaks.help', 'Blue marks days you switched on "Complete Day Food Log" (gray = some food logged). Green marks weigh-ins. Tap a day to open its meals.')}
          </Txt>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 52, backgroundColor: colors.topBar },
  dayNames: { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 12, backgroundColor: colors.topBar },
  week: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.divider, paddingVertical: 6 },
  cell: { flex: 1, paddingHorizontal: 2, borderRightWidth: 1, borderRightColor: colors.divider },
  lane: { height: 16, borderRadius: 8, marginTop: 5, justifyContent: 'center' },
  laneLogged: { backgroundColor: '#3A3A3C' },
  legend: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 12 },
});
