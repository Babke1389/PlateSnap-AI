import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { trackerById } from '../../src/data/trackers';
import { addDaysISO, todayISO } from '../../src/lib/calories';
import { fmtNum, longDate } from '../../src/lib/format';
import { useSelectedDate } from '../../src/lib/selectedDate';
import { useStore } from '../../src/lib/store';
import { metricLabel, metricValue } from '../../src/lib/timelineMetrics';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { EmptyState } from '../../src/ui/EmptyState';
import { PillButton } from '../../src/ui/PillButton';
import { Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

const DASH = ['calories', 'budget', 'exercise', 'weight', 'water', 'steps'];

export default function TimelineDetail() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { setDateISO } = useSelectedDate();
  const [days, setDays] = useState(30);
  const custom = store.customTimelines.find((c) => c.id === id);
  const title =
    id === 'dashboard'
      ? t('timeline.dashboard', 'Dashboard Timeline')
      : id === 'nutrients'
        ? t('timeline.nutrients', 'My Nutrients Timeline')
        : id === 'health'
          ? t('timeline.health', 'My Health Timeline')
          : custom?.name ?? t('drawer.timelines', 'Timelines');
  const metrics = id === 'dashboard' ? DASH : id === 'nutrients' ? ['calories', ...store.plan.trackedNutrients] : custom?.metrics ?? [];
  const today = todayISO();
  const dates = Array.from({ length: days }, (_, i) => addDaysISO(today, -i));

  const renderDay = ({ item: d }: { item: string }) => {
    if (id === 'health') {
      const entries = store.healthEntries.filter((h) => h.dateISO === d);
      if (!entries.length) return null;
      return (
        <View style={styles.card}>
          <Txt size={15} weight="semibold" style={{ textTransform: 'capitalize', marginBottom: 6 }}>
            {longDate(d)}
          </Txt>
          {entries.map((h) => {
            const tr = trackerById(h.trackerId);
            return (
              <View key={h.id} style={styles.kv}>
                <Txt size={15} color={colors.textSecondary} style={{ flex: 1 }}>
                  {h.time} · {tr ? t(`trackers.${tr.id}`, tr.name) : h.trackerId}
                </Txt>
                <Txt size={15} color={colors.accent}>
                  {fmtNum(h.value, tr?.decimals ?? 0)}
                  {h.value2 !== undefined ? `/${fmtNum(h.value2)}` : ''} {tr?.unit ?? ''}
                </Txt>
              </View>
            );
          })}
        </View>
      );
    }
    const values = metrics.map((m) => [m, metricValue(store, m, d)] as const).filter(([m, v]) => v !== null && (m !== 'budget' || store.meals.some((x) => x.dateISO === d)));
    if (!values.length) return null;
    return (
      <Touch
        feedback="ripple"
        onPress={() => {
          setDateISO(d);
          router.push('/meals');
        }}
        style={styles.card}
      >
        <Txt size={15} weight="semibold" style={{ textTransform: 'capitalize', marginBottom: 6 }}>
          {longDate(d)}
        </Txt>
        {values.map(([m, v]) => (
          <View key={m} style={styles.kv}>
            <Txt size={15} color={colors.textSecondary} style={{ flex: 1 }}>
              {metricLabel(m)}
            </Txt>
            <Txt size={15} color={colors.accent}>
              {v}
            </Txt>
          </View>
        ))}
      </Touch>
    );
  };

  const hasAny =
    id === 'health'
      ? store.healthEntries.some((h) => h.dateISO >= dates[dates.length - 1])
      : dates.some((d) => metrics.some((m) => m !== 'budget' && metricValue(store, m, d) !== null));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={title} />
      {hasAny ? (
        <FlatList
          data={dates}
          keyExtractor={(d) => d}
          renderItem={renderDay}
          contentContainerStyle={{ paddingVertical: 8, paddingBottom: 40 }}
          ListFooterComponent={
            days < 365 ? (
              <View style={{ padding: 16 }}>
                <PillButton label={t('timeline.more', 'Show Earlier Days')} variant="outline" onPress={() => setDays((n) => n + 60)} />
              </View>
            ) : null
          }
        />
      ) : (
        <EmptyState icon="chart-timeline-variant" text={t('timeline.empty', 'Nothing logged yet for this timeline. Entries will appear here day by day.')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 12, marginVertical: 5, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
  kv: { flexDirection: 'row', alignItems: 'center', paddingVertical: 3 },
});
