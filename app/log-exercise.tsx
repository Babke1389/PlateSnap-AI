import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activityById, activityCalories } from '../src/data/activities';
import { fmtNum } from '../src/lib/format';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Chip } from '../src/ui/Chip';
import { DateNav } from '../src/ui/DateNav';
import { Field, num } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { Icon } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function LogExercise() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ activity?: string; entry?: string; date?: string; name?: string; minutes?: string; cals?: string }>();
  const store = useStore();
  const { dateISO: selected } = useSelectedDate();
  const editing = params.entry ? store.workouts.find((w) => w.id === params.entry) : undefined;
  const activity = activityById(editing?.activityId ?? params.activity ?? '');
  const weight = store.profile?.weightKg ?? 70;

  const [minutes, setMinutes] = useState(editing ? String(editing.durationMin) : params.minutes ?? '30');
  const [distance, setDistance] = useState(editing?.distanceKm ? String(editing.distanceKm) : '');
  const [manualCals, setManualCals] = useState<string | null>(
    editing?.caloriesBurned !== undefined && !activity ? String(editing.caloriesBurned) : params.cals ? params.cals : null
  );
  const [name, setName] = useState(editing?.exerciseName ?? params.name ?? '');
  const [dateISO, setDateISO] = useState(editing?.dateISO ?? params.date ?? selected);

  const min = Math.round(num(minutes));
  const autoCals = activity ? activityCalories(activity.met, weight, min) : 0;
  const cals = manualCals !== null ? Math.round(num(manualCals)) : autoCals;
  const title = activity ? t(`activities.${activity.id}`, activity.name) : name || t('exercise.custom', 'Custom exercise');
  const valid = min > 0 && (activity || name.trim());

  const save = () => {
    const data = {
      type: 'cardio' as const,
      activityId: activity?.id,
      exerciseName: activity ? activity.name : name.trim(),
      durationMin: min,
      caloriesBurned: cals,
      distanceKm: num(distance) > 0 ? num(distance) : undefined,
      dateISO,
    };
    if (editing) store.updateWorkout(editing.id, data);
    else store.addWorkout(data);
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={editing ? t('exercise.editTitle', 'Edit Exercise') : t('exercise.logTitle', 'Log Exercise')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        <View style={styles.head}>
          <View style={styles.icon}>
            <Icon name={activity?.icon ?? 'run'} size={30} color={colors.accent} />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Txt size={20} weight="semibold">
              {title}
            </Txt>
            {activity ? (
              <Txt size={14} color={colors.textMuted}>
                MET {activity.met}
              </Txt>
            ) : null}
          </View>
        </View>

        {!activity ? <Field label={t('exercise.name', 'Exercise name')} value={name} onChangeText={setName} style={{ marginBottom: 12 }} /> : null}

        <Field label={t('exercise.duration', 'Duration')} value={minutes} onChangeText={setMinutes} keyboardType="number-pad" suffix="min" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
          {[10, 15, 20, 30, 45, 60, 90].map((m) => (
            <Chip key={m} label={`${m} min`} selected={min === m} onPress={() => setMinutes(String(m))} />
          ))}
        </View>

        {!activity || activity.distance ? (
          <Field label={t('exercise.distance', 'Distance (optional)')} value={distance} onChangeText={setDistance} keyboardType="decimal-pad" suffix="km" style={{ marginTop: 8 }} />
        ) : null}

        <View style={styles.calBox}>
          <Txt size={15} color={colors.textSecondary}>
            {t('exercise.caloriesBurned', 'Calories burned')}
          </Txt>
          <Txt size={40} color={colors.accent} weight="medium">
            {fmtNum(cals)}
          </Txt>
          <Txt size={13} color={colors.textMuted} align="center" lh={18}>
            {activity && manualCals === null
              ? t('exercise.autoCals', 'Estimated for your weight ({{kg}} kg). You can enter your own number below, e.g. from a fitness watch.', { kg: Math.round(weight) })
              : t('exercise.manualCals', 'Using the calories you entered.')}
          </Txt>
          <Field
            label={t('exercise.ownCals', 'Your own calories (optional)')}
            value={manualCals ?? ''}
            onChangeText={(v) => setManualCals(v === '' ? null : v)}
            keyboardType="number-pad"
            notchBg={colors.surface}
            style={{ alignSelf: 'stretch', marginTop: 10 }}
          />
        </View>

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
  calBox: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginVertical: 16 },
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
