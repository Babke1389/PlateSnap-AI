import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACTIVITIES, activityById } from '../src/data/activities';
import { addDaysISO } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { fmtNum } from '../src/lib/format';
import { recognizeExercise, RecognizedExercise } from '../src/lib/recognize';
import { useSelectedDate } from '../src/lib/selectedDate';
import { exerciseCredit, workoutCalories } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { useVoiceInput } from '../src/lib/useVoice';
import { Workout } from '../src/lib/types';
import { workoutIcon, workoutName } from '../src/lib/workoutDisplay';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { BottomLinks } from '../src/ui/BottomLinks';
import { MCard } from '../src/ui/Card';
import { DateNav } from '../src/ui/DateNav';
import { ErrorNote } from '../src/ui/ErrorNote';
import { FabCluster } from '../src/ui/Fab';
import { PillButton } from '../src/ui/PillButton';
import { ProgressBar } from '../src/ui/ProgressBar';
import { Sheet } from '../src/ui/Sheet';
import { Icon, IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function ExerciseScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const { dateISO, setDateISO } = useSelectedDate();
  const [describe, setDescribe] = useState(false);
  const [summary, setSummary] = useState(false);
  const weight = store.profile?.weightKg ?? 70;

  const list = store.workouts.filter((w) => w.dateISO === dateISO);
  const totalMin = list.reduce((a, w) => a + w.durationMin, 0);
  const totalCal = list.reduce((a, w) => a + workoutCalories(w, weight), 0);

  const open = (w: Workout) =>
    router.push(w.type === 'strength' ? `/log-strength?entry=${w.id}` : `/log-exercise?entry=${w.id}`);

  const quick = (id: string) => router.push(`/log-exercise?activity=${id}&date=${dateISO}`);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="menu"
        title={t('exercise.title', 'Exercise Log')}
        premium
        right={
          <>
            <IconBtn name="magnify" size={28} onPress={() => router.push(`/exercise-search?date=${dateISO}`)} />
            <IconBtn name="cog-outline" size={26} onPress={() => router.push('/plan?tab=exercise')} />
            <IconBtn name="help-circle-outline" size={26} onPress={() => router.push('/help?topic=exercise')} />
          </>
        }
        below={<DateNav dateISO={dateISO} onChange={setDateISO} />}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 22, paddingBottom: 10 }}>
          <Link label={t('exercise.searchLog', 'Search and Log Exercise')} size={17} weight="regular" onPress={() => router.push(`/exercise-search?date=${dateISO}`)} />
        </View>
        {list.map((w) => (
          <Touch
            key={w.id}
            feedback="ripple"
            onPress={() => open(w)}
            onLongPress={() =>
              Alert.alert(workoutName(w), undefined, [
                { text: t('meals.copyTomorrow', 'Copy to Tomorrow'), onPress: () => store.addWorkout({ ...w, dateISO: addDaysISO(dateISO, 1) }) },
                { text: t('common.remove'), style: 'destructive', onPress: () => store.removeWorkout(w.id) },
                { text: t('common.cancel'), style: 'cancel' },
              ])
            }
            style={styles.row}
          >
            <View style={styles.iconCircle}>
              <Icon name={workoutIcon(w)} size={24} color={colors.accent} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Txt size={17} numberOfLines={1}>
                {workoutName(w)}
              </Txt>
              <Txt size={14} color={colors.textMuted}>
                {t('exercise.minutes', '{{n}} min', { n: w.durationMin })}
                {w.distanceKm ? ` · ${fmtNum(w.distanceKm, 1)} km` : ''}
                {w.sets?.length ? ` · ${t('workoutCard.setsCount', { count: w.sets.length })}` : ''}
              </Txt>
            </View>
            <Txt size={17} color={colors.accent}>
              {fmtNum(workoutCalories(w, weight))}
            </Txt>
          </Touch>
        ))}
        {list.length ? (
          <MCard style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row' }}>
              <Stat label={t('exercise.totalTime', 'Time')} value={`${totalMin} min`} />
              <Stat label={t('exercise.burned', 'Burned')} value={`${fmtNum(totalCal)} cals`} />
              <Stat label={t('exercise.addedBudget', 'Added to budget')} value={`${fmtNum(exerciseCredit(store, dateISO))} cals`} />
            </View>
            <Txt size={13} color={colors.textMuted} style={{ marginTop: 10 }} lh={18}>
              {t('exercise.creditNote', '{{pct}}% of exercise calories are added to your food budget. Change it in My Plan → Exercise Plan.', { pct: store.plan.exerciseBudgetPct })}
            </Txt>
          </MCard>
        ) : (
          <Txt size={16} color={colors.textMuted} align="center" style={{ marginTop: 80, marginHorizontal: 40 }} lh={22}>
            {t('exercise.empty', 'No exercise logged for this day. Tap + to search activities, or the wand to describe your workout.')}
          </Txt>
        )}
      </ScrollView>
      <FabCluster
        bottom={60 + insets.bottom + 14}
        secondaryIcon="auto-fix"
        onSecondary={() => setDescribe(true)}
        onPlus={() => router.push(`/exercise-search?date=${dateISO}`)}
      />
      <BottomLinks
        icons={[
          { icon: 'chart-box-outline', label: 'Summary', onPress: () => setSummary(true) },
          { icon: 'walk', label: 'Walk', onPress: () => quick('walking') },
          { icon: 'run', label: 'Run', onPress: () => quick('jogging') },
          { icon: 'bike', label: 'Bike', onPress: () => quick('cycling-moderate') },
        ]}
      />
      <DescribeExerciseSheet visible={describe} onClose={() => setDescribe(false)} dateISO={dateISO} />
      <WeekSummarySheet visible={summary} onClose={() => setSummary(false)} dateISO={dateISO} />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Txt size={13} color={colors.textMuted} align="center">
        {label}
      </Txt>
      <Txt size={17} color={colors.accent} style={{ marginTop: 4 }}>
        {value}
      </Txt>
    </View>
  );
}

function DescribeExerciseSheet({ visible, onClose, dateISO }: { visible: boolean; onClose: () => void; dateISO: string }) {
  const { t } = useTranslation();
  const store = useStore();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<RecognizedExercise[] | null>(null);
  const voice = useVoiceInput((s) => setText((c) => (c ? `${c} ${s}` : s)));
  const weight = store.profile?.weightKg ?? 70;

  const reset = () => {
    setText('');
    setItems(null);
    setError(null);
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      setItems(await recognizeExercise(text.trim(), weight, ACTIVITIES));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const logAll = () => {
    for (const it of items ?? []) {
      store.addWorkout({
        type: 'cardio',
        activityId: it.activityId,
        exerciseName: it.name,
        durationMin: it.minutes,
        caloriesBurned: it.calories,
        distanceKm: it.distanceKm,
        dateISO,
      });
    }
    reset();
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t('exercise.describeTitle', 'Describe Exercise')}>
      <View style={{ padding: 16 }}>
        {items ? (
          <>
            {items.map((it, i) => (
              <View key={i} style={styles.row}>
                <View style={styles.iconCircle}>
                  <Icon name={(it.activityId && activityById(it.activityId)?.icon) || 'run'} size={22} color={colors.accent} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt size={16}>{it.name}</Txt>
                  <Txt size={13} color={colors.textMuted}>
                    {it.minutes} min{it.distanceKm ? ` · ${it.distanceKm} km` : ''}
                  </Txt>
                </View>
                <Txt size={16} color={colors.accent}>
                  {fmtNum(it.calories)}
                </Txt>
              </View>
            ))}
            <View style={{ flexDirection: 'row', marginTop: 16 }}>
              <PillButton label={t('recognize.again', 'Start Over')} variant="outline" flex onPress={reset} />
              <View style={{ width: 12 }} />
              <PillButton label={t('exercise.logAll', 'Log Exercise')} variant="green" flex onPress={logAll} />
            </View>
          </>
        ) : (
          <>
            <View style={styles.describeBox}>
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                autoFocus
                placeholder={t('exercise.describePh', 'e.g. 40 minutes brisk walk and 20 minutes of weights')}
                placeholderTextColor={colors.textMuted}
                style={{ color: colors.textPrimary, fontSize: 17, minHeight: 70, textAlignVertical: 'top', padding: 0 }}
              />
              <Touch onPress={voice.toggle} style={[styles.mic, voice.recording && { backgroundColor: colors.red }]}>
                {voice.busy ? <ActivityIndicator color={colors.accent} /> : <Icon name={voice.recording ? 'stop' : 'microphone-outline'} size={24} color={voice.recording ? '#fff' : colors.textSecondary} />}
              </Touch>
            </View>
            {voice.error ? <ErrorNote text={voice.error} /> : null}
            {error ? <ErrorNote text={error} /> : null}
            <PillButton label={t('exercise.recognize', 'Recognize Exercise')} loading={busy} disabled={!text.trim()} onPress={run} style={{ marginTop: 16 }} />
          </>
        )}
      </View>
    </Sheet>
  );
}

function WeekSummarySheet({ visible, onClose, dateISO }: { visible: boolean; onClose: () => void; dateISO: string }) {
  const { t } = useTranslation();
  const store = useStore();
  const weight = store.profile?.weightKg ?? 70;
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(dateISO, i - 6));
  const perDay = days.map((d) => {
    const ws = store.workouts.filter((w) => w.dateISO === d);
    return { d, min: ws.reduce((a, w) => a + w.durationMin, 0), cal: ws.reduce((a, w) => a + workoutCalories(w, weight), 0) };
  });
  const min = perDay.reduce((a, x) => a + x.min, 0);
  const cal = perDay.reduce((a, x) => a + x.cal, 0);
  const goal = store.plan.weeklyExerciseGoalMin;
  return (
    <Sheet visible={visible} onClose={onClose} title={t('exercise.weekSummary', 'Last 7 Days')}>
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row' }}>
          <Stat label={t('exercise.totalTime', 'Time')} value={`${min} min`} />
          <Stat label={t('exercise.burned', 'Burned')} value={`${fmtNum(cal)} cals`} />
          <Stat label={t('exercise.activeDays', 'Active days')} value={`${perDay.filter((x) => x.min > 0).length}/7`} />
        </View>
        <ProgressBar value={min} max={goal} height={8} color={colors.green} style={{ marginTop: 18 }} />
        <Txt size={14} color={colors.textMuted} style={{ marginTop: 8 }}>
          {t('exercise.weeklyGoal', 'Weekly goal: {{n}} min of activity', { n: goal })}
        </Txt>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, minHeight: 60 },
  iconCircle: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: colors.accentMuted, alignItems: 'center', justifyContent: 'center' },
  describeBox: { borderWidth: 1.5, borderColor: colors.accent, borderRadius: 8, padding: 12, paddingBottom: 48 },
  mic: { position: 'absolute', right: 8, bottom: 6, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
