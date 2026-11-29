import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { addDaysISO, KCAL_PER_KG, todayISO, weekDatesISO } from '../src/lib/calories';
import { fmtNum, shortDate } from '../src/lib/format';
import { dayTotals, exerciseCalories, isDayLogged } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { SectionTitle } from '../src/ui/Card';
import { Icon, IconBtn, IconName, Touch } from '../src/ui/Touch';
import { TrendsPreview } from '../src/ui/TrendsPreview';
import { Txt } from '../src/ui/Txt';

type Period = 'week' | 'month';

interface Analysis {
  fromISO: string;
  toISO: string;
  days: number;
  logged: number;
  weighIns: number;
  plannedKg: number;
  actualKg: number | null;
  actualDeficit: number;
  requiredDeficit: number;
  paceKg: number;
  direction: 'lose' | 'gain' | 'maintain';
}

function analyze(state: ReturnType<typeof useStore>, fromISO: string, toISO: string): Analysis {
  const days: string[] = [];
  for (let d = fromISO; d <= toISO && d <= todayISO(); d = addDaysISO(d, 1)) days.push(d);
  const logged = days.filter((d) => isDayLogged(state, d));
  const tdee = state.targets?.tdee ?? 2000;
  const deficits = logged.map((d) => tdee + exerciseCalories(state, d) - dayTotals(state, d).calories);
  const actualDeficit = deficits.length ? Math.round(deficits.reduce((a, b) => a + b, 0) / deficits.length) : 0;
  const weights = state.weightLog.filter((w) => w.dateISO >= fromISO && w.dateISO <= toISO);
  const before = [...state.weightLog].reverse().find((w) => w.dateISO < fromISO);
  const first = before ?? weights[0];
  const last = weights[weights.length - 1];
  const direction = state.targets?.goalDirection ?? 'maintain';
  const rate = state.plan.weeklyRateKg;
  const weeks = Math.max(days.length, 1) / 7;
  const sign = direction === 'lose' ? -1 : direction === 'gain' ? 1 : 0;
  return {
    fromISO,
    toISO,
    days: days.length,
    logged: logged.length,
    weighIns: weights.length,
    plannedKg: sign * rate * weeks,
    actualKg: first && last && first !== last ? Math.round((last.weightKg - first.weightKg) * 10) / 10 : null,
    actualDeficit,
    requiredDeficit: Math.round((sign * -1 * rate * KCAL_PER_KG) / 7),
    paceKg: Math.round(((actualDeficit * 7) / KCAL_PER_KG) * 10) / 10,
    direction,
  };
}

const EXAMPLE: Analysis = {
  fromISO: '2026-01-02',
  toISO: '2026-01-08',
  days: 7,
  logged: 7,
  weighIns: 4,
  plannedKg: -0.25,
  actualKg: -0.6,
  actualDeficit: 520,
  requiredDeficit: 259,
  paceKg: 0.5,
  direction: 'lose',
};

export default function TrendsScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ week?: string }>();
  const store = useStore();
  const [period, setPeriod] = useState<Period>('week');
  const [anchor, setAnchor] = useState(params.week ?? todayISO());
  const units = store.profile?.units ?? 'metric';
  const kg = (v: number) => (units === 'imperial' ? `${fmtNum(Math.abs(v) * 2.20462, 1)} lb` : `${fmtNum(Math.abs(v), 1)} kg`);

  const range = useMemo(() => {
    const week = weekDatesISO(anchor);
    return period === 'week' ? { from: week[0], to: week[6] } : { from: addDaysISO(week[6], -27), to: week[6] };
  }, [anchor, period]);
  const a = analyze(store, range.from, range.to);
  const enough = a.logged >= 3 && a.weighIns >= 1;
  const firstDay = store.meals.length ? store.meals.reduce((m, x) => (x.dateISO < m ? x.dateISO : m), store.meals[0].dateISO) : todayISO();
  const readyOn = addDaysISO(firstDay, 7);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={`${t('drawer.trends', 'My Diet Trends')} ${shortDate(range.from)} - ${shortDate(range.to)}`} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {!enough ? (
          <View style={{ padding: 16 }}>
            <Txt size={17} lh={24}>
              {t('trends.intro', 'The Diet Trends screen tells the story of how your calorie intake affects your weight over time and forecasts future weight. You can choose the range of dates to include in the analysis.')}
            </Txt>
            <Txt size={17} lh={24} style={{ marginTop: 16 }}>
              {t('trends.keepLogging', 'Keep logging your food and weight, and come back here on or after {{date}} for your first analysis. See an example below:', {
                date: shortDate(readyOn > todayISO() ? readyOn : addDaysISO(todayISO(), 3)),
              })}
            </Txt>
          </View>
        ) : null}
        <TrendCard
          a={enough ? a : EXAMPLE}
          example={!enough}
          kg={kg}
          period={period}
          onPrev={() => setAnchor(addDaysISO(anchor, period === 'week' ? -7 : -28))}
          onNext={() => setAnchor(addDaysISO(anchor, period === 'week' ? 7 : 28))}
          onPeriod={() => setPeriod(period === 'week' ? 'month' : 'week')}
        />
        <SectionTitle title={t('trends.weekly', 'Weekly Averages')} />
        <TrendsPreview />
      </ScrollView>
    </View>
  );
}

function Block({ icon, color, title, children }: { icon: IconName; color: string; title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 16 }}>
      <Txt size={17} weight="semibold">
        {title}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 10 }}>
        <View style={[styles.circle, { borderColor: color }]}>
          <Icon name={icon} size={24} color={color} />
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>{children}</View>
      </View>
    </View>
  );
}

function TrendCard({
  a,
  example,
  kg,
  period,
  onPrev,
  onNext,
  onPeriod,
}: {
  a: Analysis;
  example: boolean;
  kg: (v: number) => string;
  period: Period;
  onPrev: () => void;
  onNext: () => void;
  onPeriod: () => void;
}) {
  const { t } = useTranslation();
  const lose = a.direction === 'lose';
  const gain = a.direction === 'gain';
  const required = Math.abs(a.requiredDeficit);
  const actual = lose ? a.actualDeficit : -a.actualDeficit;
  const onTarget = a.direction === 'maintain' ? Math.abs(a.actualDeficit) < 250 : actual >= required * 0.9;
  const weightGood = a.actualKg !== null && ((lose && a.actualKg < 0) || (gain && a.actualKg > 0) || (!lose && !gain && Math.abs(a.actualKg) < 0.5));
  return (
    <View style={styles.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt size={17} color={colors.accent} style={{ flex: 1 }}>
          {shortDate(a.fromISO)} - {shortDate(a.toISO)}
        </Txt>
        <IconBtn name="chevron-left" color={colors.accent} onPress={onPrev} disabled={example} />
        <Touch onPress={onPeriod} disabled={example}>
          <Txt size={17} color={colors.accent}>
            {period === 'week' ? t('weight.period.week', 'Week') : t('weight.period.month', 'Month')}
          </Txt>
        </Touch>
        <IconBtn name="chevron-right" color={colors.accent} onPress={onNext} disabled={example} />
      </View>

      <Block icon="bullseye-arrow" color="#8CE3F5" title={t('trends.planTitle', 'Weight Plan for the Period')}>
        <Txt size={16} lh={22}>
          {a.direction === 'maintain'
            ? t('trends.planMaintain', 'To keep your weight stable over {{d}} days.', { d: a.days })
            : t(lose ? 'trends.planLose' : 'trends.planGain', lose ? 'To lose {{w}} in {{d}} days as a part of a bigger plan.' : 'To gain {{w}} in {{d}} days as a part of a bigger plan.', {
                w: kg(a.plannedKg),
                d: a.days,
              })}
        </Txt>
      </Block>

      <Block icon="scale-bathroom" color={colors.green} title={t('trends.actualTitle', 'Actual Weight')}>
        <View style={[styles.pill, { borderColor: weightGood ? colors.green : colors.orange }]}>
          <Txt size={16} color={weightGood ? colors.green : colors.orange}>
            {a.actualKg === null
              ? t('trends.noWeighIns', 'Not enough weigh-ins yet')
              : `${kg(a.actualKg)} ${a.actualKg < 0 ? t('trends.lost', 'lost') : t('trends.gained', 'gained')}, ${t('trends.weighIns', { count: a.weighIns, defaultValue_one: '{{count}} weigh-in', defaultValue_other: '{{count}} weigh-ins' })}`}
          </Txt>
        </View>
        <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 8 }}>
          {weightGood
            ? t('trends.congrats', '👍 Congratulations! Your weight is moving the right way. Good job logging weight.')
            : t('trends.keepGoing', 'Weight changes day to day with water and salt. Keep weighing in weekly to see the trend.')}
        </Txt>
      </Block>

      <Block icon="flask-outline" color={colors.green} title={t('trends.forecastTitle', 'Calories & Weight Forecast')}>
        <View style={[styles.pill, { borderColor: onTarget ? colors.green : colors.orange }]}>
          <Txt size={16} color={onTarget ? colors.green : colors.orange}>
            {lose || a.direction === 'maintain'
              ? t('trends.deficitLine', '{{a}} cals Actual Deficit {{op}} {{r}} cals Required Deficit', { a: fmtNum(a.actualDeficit), r: fmtNum(required), op: onTarget ? '≥' : '<' })
              : t('trends.surplusLine', '{{a}} cals Actual Surplus {{op}} {{r}} cals Required Surplus', { a: fmtNum(-a.actualDeficit), r: fmtNum(required), op: onTarget ? '≥' : '<' })}
          </Txt>
        </View>
        <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 8 }}>
          <Txt size={15} color={onTarget ? colors.green : colors.orange} weight="semibold">
            {onTarget ? t('trends.onTarget', 'On Target:') : t('trends.offTarget', 'Off Target:')}
          </Txt>{' '}
          {a.paceKg >= 0
            ? t('trends.paceLose', 'At this rate you will be losing about {{w}} weekly.', { w: kg(a.paceKg) })
            : t('trends.paceGain', 'At this rate you will be gaining about {{w}} weekly.', { w: kg(a.paceKg) })}
        </Txt>
      </Block>
      {example ? (
        <Txt size={12} color={colors.textFaint} style={{ marginTop: 14 }}>
          {t('trends.exampleNote', 'Example data')}
        </Txt>
      ) : (
        <Txt size={12} color={colors.textFaint} style={{ marginTop: 14 }}>
          {t('trends.basedOn', 'Based on {{n}} logged days.', { n: a.logged })}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { margin: 14, padding: 16, borderRadius: 14, backgroundColor: colors.surface },
  circle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pill: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
});
