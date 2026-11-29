import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { useStore } from '../lib/store';
import { WorkoutType } from '../lib/types';
import { topSetWeightKg } from '../lib/workouts';
import { colors, font, radius, spacing } from '../theme';
import { Button } from './Button';
import { Card } from './Card';
import { Segmented } from './Segmented';
import { TextField } from './TextField';
import { WorkoutWeekRow } from './WorkoutWeekRow';

const TYPE_ICON: Record<WorkoutType, keyof typeof Ionicons.glyphMap> = {
  cardio: 'heart',
  strength: 'barbell',
};
const TYPE_COLOR: Record<WorkoutType, string> = { cardio: colors.blue, strength: colors.orange };

export function WorkoutCard({ dateISO }: { dateISO: string }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { workoutsForDate, addWorkout, removeWorkout } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<WorkoutType>('cardio');
  const [duration, setDuration] = useState('');

  const workouts = workoutsForDate(dateISO);

  const onAdd = () => {
    const mins = Math.round(Number(duration));
    if (!mins || mins <= 0) return;
    addWorkout({ type: 'cardio', durationMin: mins, dateISO });
    setDuration('');
    setShowForm(false);
  };

  const openExercisePicker = () => {
    router.push({ pathname: '/add-workout', params: { date: dateISO } });
  };

  return (
    <Card>
      <View style={styles.header}>
        <Text style={styles.title}>{t('workoutCard.title')}</Text>
        <Pressable onPress={() => setShowForm((v) => !v)}>
          <Ionicons name={showForm ? 'close' : 'add-circle-outline'} size={22} color={colors.lime} />
        </Pressable>
      </View>

      <WorkoutWeekRow refDateISO={dateISO} workoutsForDate={workoutsForDate} />

      {workouts.length > 0 ? (
        <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
          {workouts.map((w) => {
            const topWeight = w.sets ? topSetWeightKg(w.sets) : undefined;
            return (
              <View key={w.id} style={styles.entryRow}>
                <View style={[styles.entryIcon, { backgroundColor: TYPE_COLOR[w.type] + '22' }]}>
                  <Ionicons name={TYPE_ICON[w.type]} size={16} color={TYPE_COLOR[w.type]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.entryLabel}>{w.exerciseName ?? t(`workoutCard.type.${w.type}`)}</Text>
                  {w.sets && w.sets.length > 0 ? (
                    <Text style={styles.entrySub}>
                      {t('workoutCard.setsCount', { count: w.sets.length })}
                      {topWeight != null ? t('workoutCard.topWeightSuffix', { kg: topWeight }) : ''}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.entryDuration}>{t('workoutCard.durationMin', { min: w.durationMin })}</Text>
                <Pressable onPress={() => removeWorkout(w.id)} style={{ padding: 4 }}>
                  <Ionicons name="trash-outline" size={16} color={colors.red} />
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : !showForm ? (
        <Text style={styles.emptyText}>{t('workoutCard.noWorkoutLogged')}</Text>
      ) : null}

      {showForm ? (
        <View style={{ marginTop: spacing.md }}>
          <Segmented
            options={[
              { label: t('workoutCard.type.cardio'), value: 'cardio' },
              { label: t('workoutCard.type.strength'), value: 'strength' },
            ]}
            value={type}
            onChange={setType}
            accent={TYPE_COLOR[type]}
          />
          {type === 'cardio' ? (
            <>
              <View style={{ marginTop: spacing.sm }}>
                <TextField
                  label={t('workoutCard.duration')}
                  placeholder="30"
                  keyboardType="number-pad"
                  suffix="min"
                  value={duration}
                  onChangeText={setDuration}
                />
              </View>
              <Button label={t('common.logWorkout')} onPress={onAdd} disabled={!duration.trim()} />
            </>
          ) : (
            <Button
              label={t('workoutCard.pickExerciseAndLog')}
              style={{ marginTop: spacing.md }}
              onPress={openExercisePicker}
            />
          )}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  title: { color: colors.textPrimary, fontWeight: '700', fontSize: font.size.md },
  emptyText: { color: colors.textFaint, fontSize: font.size.sm, marginTop: spacing.md },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  entryIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryLabel: { color: colors.textPrimary, fontWeight: '600', fontSize: font.size.sm },
  entrySub: { color: colors.textFaint, fontSize: font.size.xs, marginTop: 1 },
  entryDuration: { color: colors.textSecondary, fontSize: font.size.sm, fontWeight: '600' },
});
