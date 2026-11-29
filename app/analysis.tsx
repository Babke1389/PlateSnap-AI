import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { KCAL_PER_KG, todayISO } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { fmtNum } from '../src/lib/format';
import { getEffectiveTargets, NUTRIENT_META } from '../src/lib/nutrients';
import { shareReportPdf } from '../src/lib/report';
import { useSelectedDate } from '../src/lib/selectedDate';
import {
  budgetForDate,
  dayTotals,
  exerciseCalories,
  exerciseCredit,
  HEALTH_FACTORS,
  HealthFactorId,
  healthFactorNutrients,
  healthFactorScore,
  isDayLogged,
} from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { MicroKey } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { BottomLinks } from '../src/ui/BottomLinks';
import { DateNav } from '../src/ui/DateNav';
import { Divider } from '../src/ui/Divider';
import { MoreMenu } from '../src/ui/MoreMenu';
import { ProgressBar } from '../src/ui/ProgressBar';
import { Sheet } from '../src/ui/Sheet';
import { Icon, IconBtn, IconName, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const FACTOR_UI: Record<HealthFactorId, { icon: IconName; color: string; label: string }> = {
  electrolytes: { icon: 'lightning-bolt-circle', color: '#5FC9D4', label: 'Electrolytes' },
  bone: { icon: 'bone', color: '#E9E9EE', label: 'Bone Health' },
  energy: { icon: 'lightning-bolt', color: '#F5D23C', label: 'Energy Support' },
  blood: { icon: 'water', color: '#F06A7C', label: 'Blood Health' },
  immune: { icon: 'shield-plus', color: '#7FB0F0', label: 'Immune Support' },
};

export default function AnalysisScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ date?: string }>();
  const store = useStore();
  const { dateISO, setDateISO } = useSelectedDate();
  const [factor, setFactor] = useState<HealthFactorId | null>(null);
  const [calSheet, setCalSheet] = useState(false);

  useEffect(() => {
    if (params.date) setDateISO(params.date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.date]);

  const eff = getEffectiveTargets(store.targets, store.customGoals);
  const totals = dayTotals(store, dateISO);
  const budget = budgetForDate(store, dateISO);
  const credit = exerciseCredit(store, dateISO);
  const burnedEx = exerciseCalories(store, dateISO);
  const tdee = store.targets?.tdee ?? budget;
  const eaten = Math.round(totals.calories);
  const logged = isDayLogged(store, dateISO);
  const complete = store.completedDays.includes(dateISO);
  const future = dateISO > todayISO();
  const deficit = tdee + burnedEx - eaten;
  const paceKg = (deficit * 7) / KCAL_PER_KG;
  const limit = budget + credit;
  const units = store.profile?.units ?? 'metric';
  const pace = units === 'imperial' ? `${fmtNum(Math.abs(paceKg) * 2.20462, 1)} lb` : `${fmtNum(Math.abs(paceKg), 2)} kg`;

  let tone: 'info' | 'good' | 'warn' = 'info';
  let message: string;
  if (future) {
    message = t('analysis.future', 'This day is in the future. Plan your meals ahead with the Meal Planner, then come back to see how you did.');
  } else if (!logged || !complete) {
    message = t('analysis.needsComplete', 'Calorie deficit analysis needs a complete log. Please tap Food Log below to review and complete your log.');
  } else if (eaten > limit) {
    tone = 'warn';
    message = t('analysis.over', 'You went over your budget by {{n}} cals. One day over is fine — what matters is your weekly average. Consider a lighter dinner or a walk tomorrow.', { n: fmtNum(eaten - limit) });
  } else if (eaten < limit * 0.8) {
    tone = 'warn';
    message = t('analysis.under', 'You ate {{n}} cals less than your budget. Eating far below your budget can increase hunger and slow progress; aim to stay close to it.', { n: fmtNum(limit - eaten) });
  } else {
    tone = 'good';
    message =
      deficit >= 0
        ? t('analysis.onTrackLose', 'On target! You ate {{e}} of {{b}} cals. If every day were like today, you would lose about {{p}} per week.', { e: fmtNum(eaten), b: fmtNum(limit), p: pace })
        : t('analysis.onTrackGain', 'On target! You ate {{e}} of {{b}} cals. If every day were like today, you would gain about {{p}} per week.', { e: fmtNum(eaten), b: fmtNum(limit), p: pace });
  }

  const logState = !logged ? 'missing' : complete ? 'complete' : 'incomplete';
  const logColor = logState === 'missing' ? '#F06A7C' : logState === 'incomplete' ? colors.orange : colors.green;
  const logLabel =
    logState === 'missing' ? t('analysis.missing', 'Missing') : logState === 'incomplete' ? t('analysis.incomplete', 'Incomplete') : t('analysis.complete', 'Complete');

  const microRow = (k: MicroKey) => {
    const target = eff.micros[k];
    const v = totals.micros[k] ?? 0;
    const pct = target ? Math.round((v / target) * 100) : 0;
    const limitType = k === 'sodiumMg' || k === 'sugarG' || k === 'saturatedFatG' || k === 'cholesterolMg' || k === 'transFatG';
    return (
      <View key={k} style={styles.microRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt size={15} style={{ flex: 1 }}>
            {t(`nutrients.${k}`, NUTRIENT_META[k].label)}
          </Txt>
          <Txt size={14} color={colors.textSecondary}>
            {fmtNum(v, 1)} / {target ? fmtNum(target, 1) : '—'} {NUTRIENT_META[k].unit}
          </Txt>
        </View>
        <ProgressBar
          value={v}
          max={target || 1}
          height={5}
          color={limitType ? (pct > 100 ? colors.orange : colors.green) : pct >= 100 ? colors.green : colors.accent}
          style={{ marginTop: 6 }}
        />
      </View>
    );
  };

  const pdf = async () => {
    try {
      await shareReportPdf(store, dateISO, 1);
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="menu"
        title={t('analysis.title', 'Daily Analysis')}
        right={<IconBtn name="help-circle-outline" size={28} onPress={() => router.push('/help?topic=analysis')} />}
        below={<DateNav dateISO={dateISO} onChange={setDateISO} />}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={styles.block}>
          <Txt size={18} weight="medium">
            {t('analysis.onTarget', 'Am I on Target Today?')}
          </Txt>
          <View style={styles.msgRow}>
            <View style={[styles.bulb, { borderColor: tone === 'good' ? colors.green : tone === 'warn' ? colors.orange : '#C9B23A' }]}>
              <Icon name={tone === 'good' ? 'check-bold' : tone === 'warn' ? 'alert-outline' : 'lightbulb-on-outline'} size={26} color={tone === 'good' ? colors.green : tone === 'warn' ? colors.orange : '#F5D23C'} />
            </View>
            <Txt size={17} lh={24} style={{ flex: 1, marginLeft: 16 }}>
              {message}
            </Txt>
            <MoreMenu
              items={[
                { label: t('analysis.askCoach', 'Ask AI Coach about today'), onPress: () => router.push(`/coach?analyze=${dateISO}`) },
                { label: t('common.help', 'Help'), onPress: () => router.push('/help?topic=analysis') },
              ]}
            />
          </View>
          <View style={{ alignItems: 'flex-end', marginTop: 10 }}>
            <Link label={t('analysis.calorieAnalysis', 'Calorie Analysis')} size={17} weight="regular" onPress={() => setCalSheet(true)} />
          </View>
          <Touch onPress={() => router.push('/meals')} style={styles.logRow}>
            <View style={[styles.bulb, { borderColor: logColor }]}>
              <Icon name="pencil" size={24} color={logColor} />
            </View>
            <Txt size={17} style={{ marginLeft: 16 }}>
              {t('analysis.foodLog', 'Food Log:')}{' '}
              <Txt size={17} color={logColor}>
                {logLabel}
              </Txt>
            </Txt>
          </Touch>
        </View>
        <Divider />

        <View style={styles.block}>
          <Txt size={18} weight="medium" style={{ marginBottom: 6 }}>
            {t('analysis.healthFactors', 'Health Factors')}
          </Txt>
          {HEALTH_FACTORS.map((id) => {
            const score = healthFactorScore(id, totals.micros, eff.micros);
            const ui = FACTOR_UI[id];
            return (
              <Touch key={id} feedback="none" onPress={() => setFactor(id)} style={styles.factorRow}>
                <View style={[styles.bulb, { borderColor: ui.color }]}>
                  <Icon name={ui.icon} size={24} color={ui.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <View style={{ flexDirection: 'row' }}>
                    <Txt size={17} style={{ flex: 1 }}>
                      {t(`analysis.factor.${id}`, ui.label)}
                    </Txt>
                    <Txt size={17}>{score}%</Txt>
                  </View>
                  <ProgressBar value={score} max={100} height={6} color={score >= 80 ? colors.green : score >= 50 ? colors.yellow : colors.accent} track="#2C2C2E" style={{ marginTop: 8 }} />
                </View>
              </Touch>
            );
          })}
        </View>
        <Divider />

        <View style={styles.block}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Txt size={18} weight="medium" style={{ flex: 1 }}>
              {t('analysis.myNutrients', 'My Nutrients')}
            </Txt>
            <Link label={t('plan.selectNutrients', 'Select Nutrients')} size={15} onPress={() => router.push('/plan?tab=nutrients')} />
          </View>
          {store.plan.trackedNutrients.map(microRow)}
          <Txt size={12} color={colors.textFaint} lh={17} style={{ marginTop: 10 }}>
            {t('analysis.microNote', 'Nutrient totals include only foods that have nutrient data. AI estimates for vitamins and minerals are approximate.')}
          </Txt>
        </View>
      </ScrollView>
      <BottomLinks
        links={[
          { label: t('analysis.pdf', 'PDF Report'), onPress: pdf },
          { label: t('meals.dayReport', 'Day Food Report'), onPress: () => router.push(`/day-report?date=${dateISO}`) },
        ]}
      />

      <Sheet visible={factor !== null} onClose={() => setFactor(null)} title={factor ? t(`analysis.factor.${factor}`, FACTOR_UI[factor].label) : ''}>
        <View style={{ padding: 16 }}>{factor ? healthFactorNutrients(factor).map(microRow) : null}</View>
      </Sheet>

      <Sheet visible={calSheet} onClose={() => setCalSheet(false)} title={t('analysis.calorieAnalysis', 'Calorie Analysis')}>
        <View style={{ padding: 16 }}>
          <CalRow label={t('analysis.maintenance', 'Weight maintenance calories')} value={tdee} />
          <CalRow label={t('analysis.exerciseBurned', 'Burned by exercise')} value={burnedEx} />
          <CalRow label={t('analysis.totalBurned', 'Total calories burned')} value={tdee + burnedEx} bold />
          <CalRow label={t('analysis.eaten', 'Calories eaten')} value={eaten} />
          <CalRow label={deficit >= 0 ? t('analysis.deficit', 'Calorie deficit') : t('analysis.surplus', 'Calorie surplus')} value={Math.abs(deficit)} bold color={deficit >= 0 ? colors.green : colors.orange} />
          <Divider style={{ marginVertical: 10 }} />
          <CalRow label={t('analysis.budget', 'Food budget')} value={budget} />
          <CalRow label={t('analysis.credit', 'Exercise added to budget')} value={credit} />
          <CalRow label={limit - eaten >= 0 ? t('dash.left', 'Left') : t('dash.over', 'Over')} value={Math.abs(limit - eaten)} bold />
          <Txt size={13} color={colors.textMuted} lh={18} style={{ marginTop: 10 }}>
            {t('analysis.paceNote', 'About {{n}} calories equal one kilogram of body weight.', { n: fmtNum(KCAL_PER_KG) })}
          </Txt>
        </View>
      </Sheet>
    </View>
  );
}

function CalRow({ label, value, bold, color }: { label: string; value: number; bold?: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 6 }}>
      <Txt size={16} weight={bold ? 'semibold' : 'regular'} style={{ flex: 1 }}>
        {label}
      </Txt>
      <Txt size={16} weight={bold ? 'semibold' : 'regular'} color={color ?? colors.accent}>
        {fmtNum(Math.round(value))}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingHorizontal: 16, paddingVertical: 18 },
  msgRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  bulb: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  logRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  factorRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  microRow: { paddingVertical: 8 },
});
