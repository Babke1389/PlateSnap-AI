import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { ChipRow } from '../src/components/ChipRow';
import { InlineDatePicker } from '../src/components/InlineDatePicker';
import { TextField } from '../src/components/TextField';
import { dateValueFromISO, formatDayLabel, isoFromDateValue, todayISO } from '../src/lib/calories';
import {
  CATEGORIES,
  ExerciseCategory,
  exercisesByCategory,
  findExercise,
  OTHER_EXERCISE_ID,
} from '../src/lib/exercises';
import { useStore } from '../src/lib/store';
import { WorkoutSet } from '../src/lib/types';
import { colors, font, spacing } from '../src/theme';

interface DraftSet {
  reps: string;
  weightKg: string;
}

export default function AddWorkout() {
  const router = useRouter();
  const { t } = useTranslation();
  const { date: dateParam } = useLocalSearchParams<{ date?: string }>();
  const [logDateISO, setLogDateISO] = useState(() =>
    typeof dateParam === 'string' ? dateParam : todayISO()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const { addWorkout } = useStore();

  const [category, setCategory] = useState<ExerciseCategory>('chest');
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [sets, setSets] = useState<DraftSet[]>([{ reps: '', weightKg: '' }]);
  const [duration, setDuration] = useState('');

  const exercises = exercisesByCategory(category);
  const isOther = exerciseId === OTHER_EXERCISE_ID;
  const selectedExercise = exerciseId && !isOther ? findExercise(exerciseId) : undefined;
  const exerciseName = isOther ? customName.trim() : selectedExercise?.name;

  const selectCategory = (c: ExerciseCategory) => {
    setCategory(c);
    setExerciseId(null);
  };

  const selectExercise = (id: string) => {
    setExerciseId(id);
    setSets([{ reps: '', weightKg: '' }]);
    setDuration('');
    if (id !== OTHER_EXERCISE_ID) setCustomName('');
  };

  const addSetRow = () => setSets((s) => [...s, { reps: '', weightKg: '' }]);
  const removeSetRow = (i: number) => setSets((s) => s.filter((_, idx) => idx !== i));
  const updateSetRow = (i: number, patch: Partial<DraftSet>) =>
    setSets((s) => s.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const canLog = !!exerciseName && sets.some((s) => Number(s.reps) > 0) && Number(duration) > 0;

  const onLog = () => {
    if (!canLog || !exerciseName) return;
    const parsedSets: WorkoutSet[] = sets
      .filter((s) => Number(s.reps) > 0)
      .map((s) => ({
        reps: Math.round(Number(s.reps)),
        weightKg: s.weightKg.trim() ? Number(s.weightKg) : undefined,
      }));
    addWorkout({
      type: 'strength',
      durationMin: Math.round(Number(duration)),
      exerciseId: isOther ? undefined : (exerciseId ?? undefined),
      exerciseName,
      sets: parsedSets,
      dateISO: logDateISO,
    });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('addWorkout.title')}</Text>
          <Pressable style={styles.dateToggle} onPress={() => setShowDatePicker((v) => !v)} hitSlop={6}>
            <Ionicons name="calendar-outline" size={13} color={colors.textFaint} />
            <Text style={styles.headerSubtitle}>
              {t('common.loggingTo', { day: formatDayLabel(logDateISO) })}
            </Text>
            <Ionicons
              name={showDatePicker ? 'chevron-up' : 'chevron-down'}
              size={13}
              color={colors.textFaint}
            />
          </Pressable>
        </View>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {showDatePicker ? (
            <InlineDatePicker
              value={dateValueFromISO(logDateISO)}
              onChange={(v) => setLogDateISO(isoFromDateValue(v))}
            />
          ) : null}

          <Text style={styles.label}>{t('addWorkout.category')}</Text>
          <ChipRow
            options={CATEGORIES.map((c) => ({ label: t(`exercises.category.${c}`), value: c }))}
            value={category}
            onChange={selectCategory}
            accent={colors.orange}
          />

          <Text style={[styles.label, { marginTop: spacing.lg }]}>{t('addWorkout.exercise')}</Text>
          <ChipRow
            options={[
              ...exercises.map((e) => ({ label: e.name, value: e.id })),
              { label: t('addWorkout.other'), value: OTHER_EXERCISE_ID },
            ]}
            value={exerciseId}
            onChange={selectExercise}
            accent={colors.orange}
          />

          {isOther ? (
            <View style={{ marginTop: spacing.md }}>
              <TextField
                label={t('addWorkout.exerciseName')}
                placeholder={t('addWorkout.exerciseNamePlaceholder')}
                value={customName}
                onChangeText={setCustomName}
              />
            </View>
          ) : null}

          {exerciseId ? (
            <>
              <Text style={[styles.label, { marginTop: spacing.lg }]}>{t('addWorkout.sets')}</Text>
              <Card>
                {sets.map((s, i) => (
                  <View key={i} style={styles.setRow}>
                    <Text style={styles.setIndex}>{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <TextField
                        placeholder={t('addWorkout.reps')}
                        keyboardType="number-pad"
                        value={s.reps}
                        onChangeText={(v) => updateSetRow(i, { reps: v })}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <TextField
                        placeholder={t('addWorkout.weight')}
                        suffix="kg"
                        keyboardType="decimal-pad"
                        value={s.weightKg}
                        onChangeText={(v) => updateSetRow(i, { weightKg: v })}
                      />
                    </View>
                    {sets.length > 1 ? (
                      <Pressable onPress={() => removeSetRow(i)} style={styles.removeSetBtn} hitSlop={8}>
                        <Ionicons name="close-circle" size={20} color={colors.red} />
                      </Pressable>
                    ) : (
                      <View style={styles.removeSetBtnPlaceholder} />
                    )}
                  </View>
                ))}
                <Button label={t('addWorkout.addSet')} variant="ghost" onPress={addSetRow} />
              </Card>

              <View style={{ marginTop: spacing.md }}>
                <TextField
                  label={t('addWorkout.totalDuration')}
                  placeholder="20"
                  keyboardType="number-pad"
                  suffix="min"
                  value={duration}
                  onChangeText={setDuration}
                />
              </View>

              <Button label={t('common.logWorkout')} onPress={onLog} disabled={!canLog} />
            </>
          ) : null}

          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: { color: colors.textPrimary, fontSize: font.size.lg, fontWeight: '800' },
  dateToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, alignSelf: 'flex-start' },
  headerSubtitle: { color: colors.textFaint, fontSize: font.size.xs },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: spacing.lg },
  label: {
    color: colors.textSecondary,
    fontSize: font.size.sm,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  setIndex: {
    color: colors.textFaint,
    fontSize: font.size.sm,
    fontWeight: '700',
    width: 18,
    textAlign: 'center',
  },
  removeSetBtn: { padding: 4 },
  removeSetBtnPlaceholder: { width: 28 },
});
