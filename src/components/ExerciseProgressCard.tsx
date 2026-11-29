import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { findExercise } from '../lib/exercises';
import { useStore } from '../lib/store';
import { exerciseProgressSeries, loggedExerciseIds } from '../lib/workouts';
import { colors, font, spacing } from '../theme';
import { Button } from './Button';
import { Card } from './Card';
import { ChipRow } from './ChipRow';
import { SimpleLineChart } from './SimpleLineChart';

export function ExerciseProgressCard() {
  const router = useRouter();
  const { t } = useTranslation();
  const { isPro, workouts } = useStore();
  const ids = loggedExerciseIds(workouts);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!isPro) {
    return (
      <Card style={styles.lockedCard}>
        <Ionicons name="barbell" size={28} color={colors.orange} />
        <Text style={styles.lockedTitle}>{t('exerciseProgress.lockedTitle')}</Text>
        <Text style={styles.lockedSub}>{t('exerciseProgress.lockedSub')}</Text>
        <Button label={t('common.unlockPro')} onPress={() => router.push('/paywall')} />
      </Card>
    );
  }

  if (ids.length === 0) {
    return (
      <Card>
        <Text style={styles.title}>{t('exerciseProgress.title')}</Text>
        <Text style={styles.emptyText}>{t('exerciseProgress.emptyHint')}</Text>
      </Card>
    );
  }

  // selectedId may point at an exercise that's dropped out of the logged
  // list (shouldn't normally happen, but falls back gracefully if it does).
  const activeId = selectedId && ids.includes(selectedId) ? selectedId : ids[0];
  const exercise = findExercise(activeId);
  const series = exerciseProgressSeries(workouts, activeId);
  const current = series[series.length - 1]?.value;
  const start = series[0]?.value;
  const delta = current != null && start != null ? Math.round((current - start) * 10) / 10 : null;

  return (
    <Card>
      <Text style={styles.title}>{t('exerciseProgress.title')}</Text>
      <ChipRow
        options={ids.map((id) => ({ label: findExercise(id)?.name ?? id, value: id }))}
        value={activeId}
        onChange={setSelectedId}
        accent={colors.orange}
      />

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>
            {current != null ? t('exerciseProgress.kgValue', { kg: current }) : '—'}
          </Text>
          <Text style={styles.statLabel}>{t('exerciseProgress.topSet')}</Text>
        </View>
        <View style={styles.statBox}>
          <Text
            style={[
              styles.statValue,
              { color: delta == null ? colors.textPrimary : delta >= 0 ? colors.lime : colors.orange },
            ]}
          >
            {delta == null ? '—' : t('exerciseProgress.kgValue', { kg: `${delta > 0 ? '+' : ''}${delta}` })}
          </Text>
          <Text style={styles.statLabel}>{t('exerciseProgress.sinceFirstLog')}</Text>
        </View>
      </View>

      <View style={{ marginTop: spacing.md, alignItems: 'center' }}>
        <SimpleLineChart
          entries={series}
          color={colors.orange}
          emptyMessage={t('exerciseProgress.trendHint', {
            name: exercise?.name ?? t('exerciseProgress.thisExerciseFallback'),
          })}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.textPrimary, fontWeight: '700', fontSize: font.size.md, marginBottom: spacing.md },
  emptyText: { color: colors.textFaint, fontSize: font.size.sm },
  statsRow: { flexDirection: 'row', marginTop: spacing.md, justifyContent: 'space-around' },
  statBox: { alignItems: 'center' },
  statValue: { color: colors.textPrimary, fontWeight: '800', fontSize: font.size.md },
  statLabel: { color: colors.textFaint, fontSize: font.size.xs, marginTop: 2 },
  lockedCard: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  lockedTitle: { color: colors.textPrimary, fontWeight: '800', fontSize: font.size.md, textAlign: 'center' },
  lockedSub: { color: colors.textFaint, fontSize: font.size.sm, textAlign: 'center', marginBottom: spacing.sm },
});
