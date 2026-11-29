import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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
  const { isPro, workouts } = useStore();
  const ids = loggedExerciseIds(workouts);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!isPro) {
    return (
      <Card style={styles.lockedCard}>
        <Ionicons name="barbell" size={28} color={colors.orange} />
        <Text style={styles.lockedTitle}>Exercise progress is a Pro feature</Text>
        <Text style={styles.lockedSub}>
          Track your top weight for every exercise over time, with a trend line for each.
        </Text>
        <Button label="Unlock Pro" onPress={() => router.push('/paywall')} />
      </Card>
    );
  }

  if (ids.length === 0) {
    return (
      <Card>
        <Text style={styles.title}>Exercise Progress</Text>
        <Text style={styles.emptyText}>
          Log a strength exercise with a weight to start tracking your progress here.
        </Text>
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
      <Text style={styles.title}>Exercise Progress</Text>
      <ChipRow
        options={ids.map((id) => ({ label: findExercise(id)?.name ?? id, value: id }))}
        value={activeId}
        onChange={setSelectedId}
        accent={colors.orange}
      />

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{current != null ? `${current} kg` : '—'}</Text>
          <Text style={styles.statLabel}>Top set</Text>
        </View>
        <View style={styles.statBox}>
          <Text
            style={[
              styles.statValue,
              { color: delta == null ? colors.textPrimary : delta >= 0 ? colors.lime : colors.orange },
            ]}
          >
            {delta == null ? '—' : `${delta > 0 ? '+' : ''}${delta} kg`}
          </Text>
          <Text style={styles.statLabel}>Since first log</Text>
        </View>
      </View>

      <View style={{ marginTop: spacing.md, alignItems: 'center' }}>
        <SimpleLineChart
          entries={series}
          color={colors.orange}
          emptyMessage={`Log ${exercise?.name ?? 'this exercise'} a couple more times to see a trend line.`}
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
