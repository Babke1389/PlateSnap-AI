import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activityCalories } from '../src/data/activities';
import { EXERCISES } from '../src/lib/exercises';
import { fmtNum } from '../src/lib/format';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { WorkoutSet } from '../src/lib/types';
import { topSetWeightKg } from '../src/lib/workouts';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { DateNav } from '../src/ui/DateNav';
import { Field, num } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { Icon, IconBtn, Link } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

interface Draft {
  reps: string;
  weight: string;
}

const STRENGTH_MET = 5;

export default function LogStrength() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ exercise?: string; entry?: string; date?: string }>();
  const store = useStore();
  const { dateISO: selected } = useSelectedDate();
  const editing = params.entry ? store.workouts.find((w) => w.id === params.entry) : undefined;
  const exercise = EXERCISES.find((e) => e.id === (editing?.exerciseId ?? params.exercise));
  const imperial = store.profile?.units === 'imperial';
  const toDisp = (kg: number) => (imperial ? Math.round(kg * 2.20462 * 10) / 10 : kg);
  const toKg = (v: number) => (imperial ? v / 2.20462 : v);

  // Pre-fill from the last time this exercise was logged.
  const last = !editing && exercise ? [...store.workouts].filter((w) => w.exerciseId === exercise.id).sort((a, b) => b.dateISO.localeCompare(a.dateISO))[0] : undefined;
  const seed = editing?.sets ?? last?.sets;

  const [sets, setSets] = useState<Draft[]>(
    seed?.length ? seed.map((s) => ({ reps: String(s.reps), weight: s.weightKg != null ? String(toDisp(s.weightKg)) : '' })) : [{ reps: '', weight: '' }]
  );
  const [minutes, setMinutes] = useState(editing ? String(editing.durationMin) : '20');
  const [name, setName] = useState(editing?.exerciseName ?? '');
  const [dateISO, setDateISO] = useState(editing?.dateISO ?? params.date ?? selected);
  const weightKg = store.profile?.weightKg ?? 70;
  const min = Math.round(num(minutes));
  const cals = activityCalories(STRENGTH_MET, weightKg, min);
  const title = exercise ? t(`exerciseNames.${exercise.id}`, exercise.name) : name || t('exercise.strength', 'Strength training');
  const parsed: WorkoutSet[] = sets
    .filter((s) => num(s.reps) > 0)
    .map((s) => ({ reps: Math.round(num(s.reps)), weightKg: exercise?.logsWeight !== false && s.weight !== '' ? Math.round(toKg(num(s.weight)) * 10) / 10 : undefined }));
  const valid = parsed.length > 0 && min > 0 && (exercise || name.trim());

  const save = () => {
    const data = {
      type: 'strength' as const,
      exerciseId: exercise?.id,
      exerciseName: exercise ? exercise.name : name.trim(),
      sets: parsed,
      durationMin: min,
      caloriesBurned: cals,
      dateISO,
    };
    if (editing) store.updateWorkout(editing.id, data);
    else store.addWorkout(data);
    router.back();
  };

  const best = topSetWeightKg(last?.sets);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={editing ? t('exercise.editTitle', 'Edit Exercise') : t('exercise.logStrength', 'Log Strength')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        <View style={styles.head}>
          <View style={styles.icon}>
            <Icon name="dumbbell" size={28} color={colors.accent} />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Txt size={20} weight="semibold">
              {title}
            </Txt>
            {exercise ? (
              <Txt size={14} color={colors.textMuted}>
                {t(`exercises.category.${exercise.category}`)}
              </Txt>
            ) : null}
          </View>
        </View>
        {!exercise ? <Field label={t('exercise.name', 'Exercise name')} value={name} onChangeText={setName} style={{ marginBottom: 12 }} /> : null}
        {last && best != null ? (
          <Txt size={14} color={colors.textMuted} style={{ marginBottom: 8 }}>
            {t('exercise.lastTime', 'Last time: best set {{w}} {{u}}', { w: fmtNum(toDisp(best), 1), u: imperial ? 'lb' : 'kg' })}
          </Txt>
        ) : null}

        <View style={styles.setsHead}>
          <Txt size={13} color={colors.textMuted} style={{ width: 44 }}>
            {t('exercise.set', 'Set')}
          </Txt>
          <Txt size={13} color={colors.textMuted} style={{ flex: 1 }}>
            {t('addWorkout.reps')}
          </Txt>
          {exercise?.logsWeight !== false ? (
            <Txt size={13} color={colors.textMuted} style={{ flex: 1 }}>
              {imperial ? 'lb' : 'kg'}
            </Txt>
          ) : null}
          <View style={{ width: 40 }} />
        </View>
        {sets.map((s, i) => (
          <View key={i} style={styles.setRow}>
            <Txt size={17} weight="semibold" style={{ width: 44 }}>
              {i + 1}
            </Txt>
            <TextInput
              value={s.reps}
              onChangeText={(v) => setSets((cur) => cur.map((x, j) => (j === i ? { ...x, reps: v } : x)))}
              keyboardType="number-pad"
              placeholder="10"
              placeholderTextColor={colors.textFaint}
              style={styles.cell}
            />
            {exercise?.logsWeight !== false ? (
              <TextInput
                value={s.weight}
                onChangeText={(v) => setSets((cur) => cur.map((x, j) => (j === i ? { ...x, weight: v } : x)))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.textFaint}
                style={styles.cell}
              />
            ) : null}
            <IconBtn name="close" size={20} color={colors.textMuted} box={40} disabled={sets.length === 1} onPress={() => setSets((cur) => cur.filter((_, j) => j !== i))} />
          </View>
        ))}
        <Link
          label={`+ ${t('addWorkout.addSet')}`}
          onPress={() => setSets((cur) => [...cur, { ...cur[cur.length - 1] }])}
          style={{ marginTop: 10, marginBottom: 16 }}
        />

        <Field label={t('addWorkout.totalDuration')} value={minutes} onChangeText={setMinutes} keyboardType="number-pad" suffix="min" />
        <Txt size={14} color={colors.textMuted} style={{ marginTop: 8, marginBottom: 12 }}>
          {t('exercise.estCals', '≈ {{n}} calories burned', { n: fmtNum(cals) })}
        </Txt>
        <DateNav dateISO={dateISO} onChange={setDateISO} />
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        {editing ? (
          <PillButton
            label={t('common.remove')}
            variant="tonal"
            style={{ marginRight: 12 }}
            onPress={() =>
              Alert.alert(t('exercise.deleteQ', 'Delete this exercise?'), title, [
                { text: t('common.cancel'), style: 'cancel' },
                {
                  text: t('common.remove'),
                  style: 'destructive',
                  onPress: () => {
                    store.removeWorkout(editing.id);
                    router.back();
                  },
                },
              ])
            }
          />
        ) : null}
        <PillButton label={editing ? t('common.save') : t('exercise.log', 'Log Exercise')} variant="green" size="lg" flex disabled={!valid} onPress={save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  icon: { width: 56, height: 56, borderRadius: 28, borderWidth: 1.5, borderColor: colors.accentMuted, alignItems: 'center', justifyContent: 'center' },
  setsHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  setRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  cell: {
    flex: 1,
    height: 46,
    marginRight: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#5A5A5E',
    color: colors.textPrimary,
    fontSize: 18,
    textAlign: 'center',
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
