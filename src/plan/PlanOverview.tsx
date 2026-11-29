import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { dietById } from '../data/diets';
import { MacroPie, macroPercents } from '../food/MacroPie';
import { addDaysISO, currentLocaleTag, daysToGoal, todayISO } from '../lib/calories';
import { fmtNum, kgToDisplay, shortDate } from '../lib/format';
import { getEffectiveTargets } from '../lib/nutrients';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { PillButton } from '../ui/PillButton';
import { Sheet } from '../ui/Sheet';
import { Txt } from '../ui/Txt';
import { PlanSection, RightLink, Row } from './parts';

export type PlanTab = 'overview' | 'weight' | 'macros' | 'nutrients' | 'exercise';

export function CyclingBars({ weights }: { weights: number[] }) {
  const mean = weights.reduce((a, b) => a + b, 0) / 7 || 1;
  const names = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(currentLocaleTag(), { weekday: 'short' }).replace('.', '')
  );
  return (
    <View style={styles.bars}>
      {weights.map((w, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ height: 70, justifyContent: 'flex-end' }}>
            <View style={[styles.bar, { height: Math.max(18, (w / mean) * 44) }]} />
          </View>
          <Txt size={14} color={colors.textSecondary} style={{ marginTop: 6 }}>
            {names[i]}
          </Txt>
        </View>
      ))}
    </View>
  );
}

export function PlanOverview({ goTab }: { goTab: (t: PlanTab) => void }) {
  const { t } = useTranslation();
  const store = useStore();
  const [history, setHistory] = useState<null | 'plan' | 'target'>(null);
  const profile = store.profile;
  const targets = store.targets;
  if (!profile || !targets) return null;
  const units = profile.units;
  const eff = getEffectiveTargets(targets, store.customGoals);
  const cur = kgToDisplay(profile.weightKg, units);
  const goal = kgToDisplay(profile.goalWeightKg, units);
  const diff = Math.abs(goal.value - cur.value);
  const days = daysToGoal(profile.weightKg, profile.goalWeightKg, store.plan.weeklyRateKg);
  const dir = targets.goalDirection;
  const budget = eff.calories;
  const delta = budget - targets.tdee;
  const pct = macroPercents(eff.carbsG, eff.proteinG, eff.fatG);
  const diet = store.plan.dietId ? dietById(store.plan.dietId) : undefined;

  const sentence =
    dir === 'maintain' || days === null
      ? t('plan.sentenceMaintain', 'I plan to maintain my weight by eating about {{cals}} cals a day', { cals: fmtNum(budget) })
      : dir === 'lose'
        ? t('plan.sentenceLose', 'I plan to lose {{n}} {{u}} in {{days}} days by eating no more than {{cals}} cals a day', {
            n: fmtNum(diff, 1),
            u: cur.unit,
            days,
            cals: fmtNum(budget),
          })
        : t('plan.sentenceGain', 'I plan to gain {{n}} {{u}} in {{days}} days by eating about {{cals}} cals a day', {
            n: fmtNum(diff, 1),
            u: cur.unit,
            days,
            cals: fmtNum(budget),
          });

  return (
    <View>
      <PlanSection>
        <Txt size={18} weight="medium" lh={25}>
          {sentence}
        </Txt>
      </PlanSection>

      <PlanSection icon="scale-bathroom" iconColor={colors.green} title={t('drawer.weight', 'Weight')} onPress={() => goTab('weight')}>
        <Row label={t('plan.targetWeight', 'Target Weight')} value={`${fmtNum(goal.value, 1)} ${goal.unit}`} onPress={() => goTab('weight')} />
        <Row
          label={t('plan.projectedDate', 'Projected Target Date')}
          value={days === null ? '—' : shortDate(addDaysISO(todayISO(), days))}
          onPress={() => goTab('weight')}
        />
      </PlanSection>

      <PlanSection icon="room-service-outline" iconColor="#7FA6F0" title={t('plan.calories', 'Calories')} onPress={() => goTab('weight')}>
        <Row label={t('plan.foodBudget', 'Food Calorie Budget')} value={fmtNum(budget)} valueSize={30} onPress={() => goTab('weight')} />
        <Txt size={15} color={colors.textSecondary} lh={21}>
          {delta >= 0
            ? t('plan.moreThanMaint', 'This is {{n}} more cals than your current Weight Maintenance Calories {{m}}', { n: fmtNum(delta), m: fmtNum(targets.tdee) })
            : t('plan.lessThanMaint', 'This is {{n}} fewer cals than your current Weight Maintenance Calories {{m}}', { n: fmtNum(-delta), m: fmtNum(targets.tdee) })}
        </Txt>
      </PlanSection>

      <PlanSection>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt size={18} weight="medium" style={{ flex: 1 }}>
            {t('plan.autopilot', 'Advanced Autopilot')}
          </Txt>
          <PillButton
            label={store.plan.autopilot ? t('plan.autopilotOn', 'Active') : t('plan.activate', 'Activate')}
            variant={store.plan.autopilot ? 'filled' : 'outline'}
            onPress={() => store.updatePlan({ autopilot: !store.plan.autopilot })}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
          <Txt size={50}>🤖</Txt>
          <Txt size={16} color={colors.textSecondary} style={{ flex: 1, marginLeft: 14 }} lh={22}>
            {t('plan.autopilotText', 'Smart algorithms that adapt to your metabolism and adjust your calorie target each week based on your real weight trend, just like a nutrition coach would.')}
          </Txt>
        </View>
      </PlanSection>

      <PlanSection icon="chart-pie" iconColor={colors.fat} title={t('plan.avgMacros', 'Average Macros')} onPress={() => goTab('macros')}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ alignItems: 'center', paddingHorizontal: 18 }}>
            <MacroPie carbsG={eff.carbsG} proteinG={eff.proteinG} fatG={eff.fatG} size={120} />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <MacroLine color={colors.carbs} label={t('dash.tCarbs', 'T. Carbs')} g={eff.carbsG} pct={pct.carbs} />
            <MacroLine color={colors.protein} label={t('common.protein')} g={eff.proteinG} pct={pct.protein} />
            <MacroLine color={colors.fat} label={t('common.fat')} g={eff.fatG} pct={pct.fat} />
          </View>
        </View>
      </PlanSection>

      <PlanSection icon="fire" iconColor={colors.yellow} title={t('dietTools.myDiet', 'My Diet')} onPress={() => router.push(diet ? `/diet/${diet.id}` : '/diets')}>
        <Txt size={16} color={colors.textSecondary}>
          {diet ? t(`diets.${diet.id}.name`, diet.subtitle ?? diet.name) : t('dietTools.myDietSub', 'Find a diet that fits your lifestyle')}
        </Txt>
      </PlanSection>

      <PlanSection icon="calendar-clock" iconColor={colors.yellow} title={t('dietTools.planner', 'Meal Planner')} onPress={() => router.push('/planner')}>
        <Txt size={16} color={colors.textSecondary}>
          {t('dietTools.plannerSub', "Plan your week's meals in advance")}
        </Txt>
      </PlanSection>

      <PlanSection icon="fruit-grapes" iconColor={colors.purple} title={t('plan.nutritionStrategy', 'Nutrition Strategy')} onPress={() => goTab('nutrients')} divider={false}>
        <Txt size={16} color={colors.textSecondary} lh={22}>
          {t('plan.nutritionStrategyText', 'Track and set targets for 25 nutrients (vitamins, minerals, fiber, sodium and more).')}
        </Txt>
      </PlanSection>
      <RightLink label={t('plan.selectNutrients', 'Select Nutrients')} onPress={() => goTab('nutrients')} />

      <PlanSection icon="dumbbell" iconColor={colors.teal} title={t('plan.exercise', 'Exercise')} onPress={() => goTab('exercise')}>
        <Row label={t('plan.addExercise', 'Add Exercise to Calorie Budget')} value={`${store.plan.exerciseBudgetPct}%`} onPress={() => goTab('exercise')} />
      </PlanSection>

      <PlanSection icon="chart-bar" iconColor={colors.yellow} title={t('plan.cycling', 'Cycling Calories and Macros')} onPress={() => goTab('weight')} divider={false}>
        <CyclingBars weights={store.plan.cyclingWeights} />
        <Txt size={16} color={colors.textSecondary} lh={22} style={{ marginTop: 12 }}>
          {store.plan.cyclingEnabled
            ? t('plan.cyclingOn', 'Calorie cycling is on: your budget changes by weekday while the weekly total stays the same.')
            : t('plan.cyclingText', 'If you like to eat more on particular days of the week, you can shift some of your weekly calories from other days.')}
        </Txt>
      </PlanSection>
      <RightLink label={t('plan.setupCycling', 'Setup Cycling')} onPress={() => goTab('weight')} />

      {!store.isPro ? (
        <PlanSection>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Txt size={50}>🍏</Txt>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Txt size={17} weight="medium" color={colors.green}>
                {t('plan.premiumTitle', 'Go Premium, Get Results')}
              </Txt>
              <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 4 }}>
                {t('plan.premiumText', 'Unlimited Meal Scan, Describe, voice logging and AI Coach questions.')}
              </Txt>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end', marginTop: 10 }}>
            <PillButton label={t('plan.getPremium', 'Get Premium')} variant="outline" size="sm" onPress={() => router.push('/paywall')} />
          </View>
        </PlanSection>
      ) : null}

      <RightLink label={t('plan.planHistory', 'Plan History')} onPress={() => setHistory('plan')} />
      <RightLink label={t('plan.targetHistory', 'Target Weight History')} onPress={() => setHistory('target')} />
      <RightLink label={t('weight.help', 'Help & Tips')} onPress={() => router.push('/help?topic=plan')} />
      <RightLink label={t('plan.sources', 'Sources of Information')} onPress={() => router.push('/help?topic=sources')} />

      <Sheet visible={history !== null} onClose={() => setHistory(null)} title={history === 'plan' ? t('plan.planHistory', 'Plan History') : t('plan.targetHistory', 'Target Weight History')}>
        <View style={{ padding: 16, maxHeight: 420 }}>
          {history === 'plan'
            ? store.planHistory.length
              ? store.planHistory.slice(0, 30).map((h) => (
                  <View key={h.id} style={styles.histRow}>
                    <Txt size={15} style={{ flex: 1 }}>
                      {shortDate(h.dateISO)}
                    </Txt>
                    <Txt size={15} color={colors.accent}>
                      {fmtNum(h.calorieTarget)} cals · {fmtNum(kgToDisplay(h.goalWeightKg, units).value, 1)} {cur.unit} · {h.weeklyRateKg} kg/{t('plan.week', 'wk')}
                    </Txt>
                  </View>
                ))
              : (
                  <Txt size={15} color={colors.textMuted}>
                    {t('plan.noHistory', 'Changes to your plan will be listed here.')}
                  </Txt>
                )
            : store.targetWeightHistory.length
              ? store.targetWeightHistory.slice(0, 30).map((h, i) => (
                  <View key={`${h.dateISO}-${i}`} style={styles.histRow}>
                    <Txt size={15} style={{ flex: 1 }}>
                      {shortDate(h.dateISO)}
                    </Txt>
                    <Txt size={15} color={colors.accent}>
                      {fmtNum(kgToDisplay(h.goalWeightKg, units).value, 1)} {cur.unit}
                    </Txt>
                  </View>
                ))
              : (
                  <Txt size={15} color={colors.textMuted}>
                    {t('plan.noTargetHistory', 'Target weight changes will be listed here.')}
                  </Txt>
                )}
        </View>
      </Sheet>
    </View>
  );
}

export function MacroLine({ color, label, g, pct }: { color: string; label: string; g: number; pct: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 4 }}>
      <Txt size={16} color={color} style={{ width: 84 }}>
        {label}
      </Txt>
      <Txt size={16} weight="semibold">
        {fmtNum(g)}g
      </Txt>
      <Txt size={14} color={colors.textMuted}>
        {'  '}
        {pct}%
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 },
  bar: { width: 34, borderRadius: 6, backgroundColor: '#4C7F8A' },
  histRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
