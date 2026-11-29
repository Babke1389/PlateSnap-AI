import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { addDaysISO, todayISO } from '../lib/calories';
import { fmtNum } from '../lib/format';
import { workoutCalories } from '../lib/selectors';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { Chip } from '../ui/Chip';
import { Field, num } from '../ui/Field';
import { PillButton } from '../ui/PillButton';
import { ProgressBar } from '../ui/ProgressBar';
import { Txt } from '../ui/Txt';
import { PlanSection, Row } from './parts';

export function PlanExercise() {
  const { t } = useTranslation();
  const store = useStore();
  const [steps, setSteps] = useState(String(store.plan.stepsGoal));
  const [water, setWater] = useState(String(store.plan.waterGoalMl));
  const weight = store.profile?.weightKg ?? 70;
  const since = addDaysISO(todayISO(), -6);
  const week = store.workouts.filter((w) => w.dateISO >= since);
  const min = week.reduce((a, w) => a + w.durationMin, 0);
  const cal = week.reduce((a, w) => a + workoutCalories(w, weight), 0);

  return (
    <View>
      <PlanSection icon="dumbbell" iconColor={colors.teal} title={t('plan.addExercise', 'Add Exercise to Calorie Budget')}>
        <Txt size={15} color={colors.textSecondary} lh={21}>
          {t('plan.exerciseHelp', 'Exercise calories are estimates. Adding back only part of them keeps your weight loss on track.')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
          {[0, 25, 50, 75, 100].map((p) => (
            <Chip key={p} label={`${p}%`} selected={store.plan.exerciseBudgetPct === p} onPress={() => store.updatePlan({ exerciseBudgetPct: p })} />
          ))}
        </View>
      </PlanSection>

      <PlanSection icon="calendar-week" iconColor={colors.accent} title={t('plan.weeklyGoal', 'Weekly Exercise Goal')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {[75, 150, 225, 300].map((m) => (
            <Chip key={m} label={`${m} min`} selected={store.plan.weeklyExerciseGoalMin === m} onPress={() => store.updatePlan({ weeklyExerciseGoalMin: m })} />
          ))}
        </View>
        <ProgressBar value={min} max={store.plan.weeklyExerciseGoalMin} height={8} color={colors.green} style={{ marginTop: 10 }} />
        <Row label={t('plan.last7', 'Last 7 days')} value={`${min} min · ${fmtNum(cal)} cals`} onPress={() => router.push('/exercise')} />
        <Txt size={13} color={colors.textMuted} lh={18}>
          {t('plan.whoNote', 'Health guidelines recommend at least 150 minutes of moderate activity a week, plus strength training twice a week.')}
        </Txt>
      </PlanSection>

      <PlanSection icon="shoe-print" iconColor={colors.green} title={t('plan.dailyGoals', 'Daily Goals')} divider={false}>
        <View style={{ flexDirection: 'row' }}>
          <Field label={t('plan.stepsGoal', 'Steps')} value={steps} onChangeText={setSteps} keyboardType="number-pad" style={{ flex: 1, marginRight: 8 }} />
          <Field label={t('plan.waterGoal', 'Water')} value={water} onChangeText={setWater} keyboardType="number-pad" suffix="ml" style={{ flex: 1, marginLeft: 8 }} />
        </View>
        <PillButton
          label={t('common.save')}
          style={{ marginTop: 14 }}
          disabled={!(num(steps) > 0 && num(water) > 0)}
          onPress={() => store.updatePlan({ stepsGoal: Math.round(num(steps)), waterGoalMl: Math.round(num(water)) })}
        />
      </PlanSection>
    </View>
  );
}
