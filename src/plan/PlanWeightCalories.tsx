import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { addDaysISO, currentLocaleTag, daysToGoal, kgToLb, lbToKg, minCalorieFloor, todayISO } from '../lib/calories';
import { fmtNum, kgToDisplay, shortDate } from '../lib/format';
import { getEffectiveTargets } from '../lib/nutrients';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { Chip } from '../ui/Chip';
import { Field, num } from '../ui/Field';
import { PillButton } from '../ui/PillButton';
import { Toggle } from '../ui/Toggle';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { PlanSection, Row, Stepper } from './parts';

const LOSE_RATES = [0.25, 0.5, 0.75, 1];
const GAIN_RATES = [0.25, 0.5];

export function PlanWeightCalories() {
  const { t } = useTranslation();
  const store = useStore();
  const profile = store.profile!;
  const targets = store.targets!;
  const imperial = profile.units === 'imperial';
  const toDisp = (kg: number) => Math.round((imperial ? kgToLb(kg) : kg) * 10) / 10;
  const unit = imperial ? 'lb' : 'kg';
  const [goalText, setGoalText] = useState(String(toDisp(profile.goalWeightKg)));
  const [ownBudget, setOwnBudget] = useState(store.customGoals?.calories ? String(store.customGoals.calories) : '');
  const [sel, setSel] = useState(5);
  const eff = getEffectiveTargets(targets, store.customGoals);
  const dir = targets.goalDirection;
  const days = daysToGoal(profile.weightKg, profile.goalWeightKg, store.plan.weeklyRateKg);
  const floor = minCalorieFloor(profile.sex);
  const rates = dir === 'gain' ? GAIN_RATES : LOSE_RATES;
  const w = store.plan.cyclingWeights;
  const mean = w.reduce((a, b) => a + b, 0) / 7 || 1;
  const dayNames = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(currentLocaleTag(), { weekday: 'short' }).replace('.', '')
  );

  const setWeight = (i: number, d: number) => {
    const next = [...w];
    next[i] = Math.min(1.6, Math.max(0.6, Math.round((next[i] + d) * 100) / 100));
    store.updatePlan({ cyclingWeights: next, cyclingEnabled: true });
  };

  return (
    <View>
      <PlanSection icon="scale-bathroom" iconColor={colors.green} title={t('drawer.weight', 'Weight')}>
        <Row label={t('plan.currentWeight', 'Current Weight')} value={`${fmtNum(kgToDisplay(profile.weightKg, profile.units).value, 1)} ${unit}`} onPress={() => router.push('/weigh-in')} />
        <View style={styles.goalRow}>
          <Field label={t('plan.targetWeight', 'Target Weight')} value={goalText} onChangeText={setGoalText} keyboardType="decimal-pad" suffix={unit} style={{ flex: 1 }} />
          <PillButton
            label={t('common.save')}
            size="sm"
            style={{ marginLeft: 12, marginTop: 8 }}
            disabled={!(num(goalText) > 20) || Math.abs(num(goalText) - toDisp(profile.goalWeightKg)) < 0.05}
            onPress={() => store.setGoalWeight(imperial ? lbToKg(num(goalText)) : num(goalText))}
          />
        </View>
        {dir !== 'maintain' ? (
          <>
            <Txt size={16} style={{ marginTop: 18 }}>
              {dir === 'lose' ? t('plan.loseRate', 'Weekly weight loss') : t('plan.gainRate', 'Weekly weight gain')}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
              {rates.map((r) => (
                <Chip
                  key={r}
                  label={imperial ? `${fmtNum(kgToLb(r), 1)} lb` : `${fmtNum(r, 2)} kg`}
                  selected={Math.abs(store.plan.weeklyRateKg - r) < 0.01}
                  onPress={() => store.updatePlan({ weeklyRateKg: r })}
                />
              ))}
            </View>
            <Row label={t('plan.projectedDate', 'Projected Target Date')} value={days === null ? '—' : shortDate(addDaysISO(todayISO(), days))} />
          </>
        ) : (
          <Txt size={15} color={colors.textMuted} style={{ marginTop: 12 }}>
            {t('plan.maintainNote', 'Your target equals your current weight, so your plan is to maintain.')}
          </Txt>
        )}
      </PlanSection>

      <PlanSection icon="room-service-outline" iconColor="#7FA6F0" title={t('plan.calories', 'Calories')}>
        <Row label={t('plan.maintenance', 'Weight Maintenance Calories')} value={fmtNum(targets.tdee)} />
        <Row label={t('plan.bmr', 'Basal Metabolic Rate (BMR)')} value={fmtNum(targets.bmr)} />
        <Row label={t('plan.calculated', 'Calculated Budget')} value={fmtNum(targets.calorieTarget)} />
        <Row label={t('plan.foodBudget', 'Food Calorie Budget')} value={fmtNum(eff.calories)} valueSize={26} />
        {dir === 'lose' && targets.calorieTarget <= floor ? (
          <Txt size={14} color={colors.orange} lh={19} style={{ marginTop: 4 }}>
            {t('plan.floorNote', 'Your budget is held at the safe minimum of {{n}} calories. Choose a slower weekly rate or add exercise.', { n: floor })}
          </Txt>
        ) : null}
        <Txt size={16} style={{ marginTop: 16 }}>
          {t('plan.ownBudget', 'Set my own calorie budget')}
        </Txt>
        <View style={styles.goalRow}>
          <Field label={t('plan.calsPerDay', 'Calories per day')} value={ownBudget} onChangeText={setOwnBudget} keyboardType="number-pad" style={{ flex: 1 }} />
          <PillButton
            label={t('common.save')}
            size="sm"
            style={{ marginLeft: 12, marginTop: 8 }}
            disabled={!(num(ownBudget) >= 800)}
            onPress={() => store.updateCustomGoals({ calories: Math.round(num(ownBudget)) })}
          />
        </View>
        {store.customGoals?.calories ? (
          <Touch
            onPress={() => {
              store.updateCustomGoals({ calories: undefined });
              setOwnBudget('');
            }}
            style={{ marginTop: 10 }}
          >
            <Txt size={15} color={colors.accent}>
              {t('plan.useCalculated', 'Use calculated budget ({{n}})', { n: fmtNum(targets.calorieTarget) })}
            </Txt>
          </Touch>
        ) : null}
      </PlanSection>

      <PlanSection icon="chart-bar" iconColor={colors.yellow} title={t('plan.cycling', 'Cycling Calories and Macros')}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt size={16} style={{ flex: 1 }}>
            {t('plan.cyclingToggle', 'Use calorie cycling')}
          </Txt>
          <Toggle value={store.plan.cyclingEnabled} onChange={(v) => store.updatePlan({ cyclingEnabled: v })} />
        </View>
        <View style={styles.cycleRow}>
          {w.map((x, i) => {
            const cal = Math.round(eff.calories * (x / mean));
            return (
              <Touch key={i} feedback="none" onPress={() => setSel(i)} style={{ flex: 1, alignItems: 'center' }}>
                <Txt size={11} color={colors.textMuted}>
                  {fmtNum(cal)}
                </Txt>
                <View style={{ height: 80, justifyContent: 'flex-end', marginTop: 4 }}>
                  <View style={[styles.cycleBar, { height: (x / mean) * 50, backgroundColor: i === sel ? colors.accent : '#4C7F8A' }]} />
                </View>
                <Txt size={13} weight={i === sel ? 'bold' : 'regular'} color={i === sel ? colors.textPrimary : colors.textSecondary} style={{ marginTop: 6 }}>
                  {dayNames[i]}
                </Txt>
              </Touch>
            );
          })}
        </View>
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <Stepper
            value={`${Math.round((w[sel] / mean) * 100)}%`}
            label={dayNames[sel]}
            onMinus={() => setWeight(sel, -0.05)}
            onPlus={() => setWeight(sel, 0.05)}
          />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 }}>
          <Chip label={t('plan.even', 'Even every day')} onPress={() => store.updatePlan({ cyclingWeights: [1, 1, 1, 1, 1, 1, 1] })} />
          <Chip label={t('plan.weekendPlus', 'Weekend +20%')} onPress={() => store.updatePlan({ cyclingWeights: [1, 1, 1, 1, 1, 1.2, 1.2], cyclingEnabled: true })} />
          <Chip label={t('plan.fridayWeekend', 'Fri–Sun +15%')} onPress={() => store.updatePlan({ cyclingWeights: [1, 1, 1, 1, 1.15, 1.15, 1.15], cyclingEnabled: true })} />
        </View>
        <Txt size={14} color={colors.textMuted} lh={19} style={{ marginTop: 6 }}>
          {t('plan.cyclingHelp', 'Your weekly total stays the same; days you raise take calories from the other days.')}
        </Txt>
      </PlanSection>
    </View>
  );
}

const styles = StyleSheet.create({
  goalRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  cycleRow: { flexDirection: 'row', marginTop: 14 },
  cycleBar: { width: 28, borderRadius: 6 },
});
