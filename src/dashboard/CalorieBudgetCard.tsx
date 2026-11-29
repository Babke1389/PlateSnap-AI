import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { addDaysISO } from '../lib/calories';
import { fmtNum } from '../lib/format';
import {
  budgetForDate,
  dayTotals,
  exerciseCalories,
  exerciseCredit,
  macroTargetsForDate,
  mealTypeCalories,
} from '../lib/selectors';
import { useStore } from '../lib/store';
import { MealType } from '../lib/types';
import { colors } from '../theme';
import { MCard } from '../ui/Card';
import { MoreMenu } from '../ui/MoreMenu';
import { ProgressBar } from '../ui/ProgressBar';
import { Icon, IconName, Link, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { Plate } from './Plate';
import { WeekBars } from './WeekBars';

function SideStat({
  label,
  value,
  icon,
  onPress,
}: {
  label: string;
  value?: string;
  icon?: IconName;
  onPress: () => void;
}) {
  return (
    <Touch onPress={onPress} style={styles.side}>
      <Txt size={16} color="#E3E3E8" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {label}
      </Txt>
      <View style={styles.sideVal}>
        {value !== undefined ? (
          <Txt size={22} color={colors.accent}>
            {value}
          </Txt>
        ) : null}
        {icon ? <Icon name={icon} size={24} color={colors.accent} style={{ marginLeft: value !== undefined ? 6 : 0 }} /> : null}
      </View>
    </Touch>
  );
}

function MacroCol({
  label,
  eaten,
  target,
  pct,
  color,
  showCals,
}: {
  label: string;
  eaten: number;
  target: number;
  pct: number;
  color: string;
  showCals?: boolean;
}) {
  const { t } = useTranslation();
  const left = Math.round(target - eaten);
  return (
    <View style={{ flex: 1, marginHorizontal: 6 }}>
      <View style={styles.macroTop}>
        <Txt size={14} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1, marginRight: 4 }}>
          {label}
        </Txt>
        <Txt size={14} numberOfLines={1}>
          {`${pct}%`}
          {showCals ? (
            <Txt size={11} color={colors.textSecondary}>
              {' ' + t('dash.cals', 'cals')}
            </Txt>
          ) : null}
        </Txt>
      </View>
      <ProgressBar value={eaten} max={target} color={color} height={5} style={{ marginVertical: 8 }} />
      <View style={styles.macroTop}>
        <Txt size={14} style={{ marginRight: 6 }}>{`${fmtNum(eaten)}g`}</Txt>
        <Txt size={14} color={left < 0 ? colors.orange : colors.textPrimary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1 }}>
          {left >= 0 ? t('dash.leftG', 'left {{g}}g', { g: fmtNum(left) }) : t('dash.overG', 'over {{g}}g', { g: fmtNum(-left) })}
        </Txt>
      </View>
    </View>
  );
}

export function CalorieBudgetCard({
  dateISO,
  onSelectDate,
  onWater,
  onSteps,
  onNotes,
}: {
  dateISO: string;
  onSelectDate: (d: string) => void;
  onWater: () => void;
  onSteps: () => void;
  onNotes: () => void;
}) {
  const { t } = useTranslation();
  const store = useStore();
  const { steps, dayNotes, settings } = store;

  const budget = budgetForDate(store, dateISO);
  const credit = exerciseCredit(store, dateISO);
  const totals = dayTotals(store, dateISO);
  const eaten = Math.round(totals.calories);
  const left = budget + credit - eaten;
  const byMeal = mealTypeCalories(store, dateISO);
  const macros = macroTargetsForDate(store, dateISO);
  const water = store.waterForDate(dateISO);
  const glasses = water / (settings.glassMl || 250);
  const burned = exerciseCalories(store, dateISO);

  const macroCals = totals.carbsG * 4 + totals.proteinG * 4 + totals.fatG * 9;
  const pct = (g: number, k: number) => (macroCals > 0 ? Math.round(((g * k) / macroCals) * 100) : 0);

  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysISO(dateISO, i - 4)), [dateISO]);
  const weekVals = week.map((d) => dayTotals(store, d).calories);
  const weekBudgets = week.map((d) => budgetForDate(store, d) + exerciseCredit(store, d));

  const openMeal = (mt: MealType) => router.push(`/meals?focus=${mt}`);

  return (
    <MCard style={{ paddingHorizontal: 10 }}>
      <View style={styles.titleRow}>
        <Txt size={17} color="#E3E3E8">
          {t('dash.calorieBudget', 'Calorie Budget')}
        </Txt>
        <View style={styles.menu}>
          <MoreMenu
            items={[
              { label: t('dash.menu.plan', 'My Plan'), onPress: () => router.push('/plan') },
              { label: t('dash.menu.cycling', 'Calorie Cycling'), onPress: () => router.push('/plan?tab=calories') },
              { label: t('dash.menu.analysis', 'Daily Analysis'), onPress: () => router.push(`/analysis?date=${dateISO}`) },
              { label: t('common.help', 'Help'), onPress: () => router.push('/help?topic=budget') },
            ]}
          />
        </View>
      </View>
      <Touch onPress={() => router.push('/plan?tab=calories')} style={{ alignSelf: 'center' }}>
        <Txt size={23} color={colors.accent} align="center">
          {fmtNum(budget + credit)}
        </Txt>
      </Touch>

      <View style={styles.middle}>
        <View style={styles.column}>
          <SideStat label={t('dash.exercise', 'Exercise')} value={fmtNum(burned)} onPress={() => router.push('/exercise')} />
          <SideStat label={t('dash.steps', 'Steps')} value={fmtNum(steps[dateISO] ?? 0)} icon="shoe-print" onPress={onSteps} />
          <SideStat label={t('dash.water', 'Water')} value={fmtNum(glasses, 1)} icon="cup-outline" onPress={onWater} />
          <SideStat label={t('dash.notes', 'Notes')} icon={dayNotes[dateISO] ? 'note-text-outline' : 'paperclip'} onPress={onNotes} />
        </View>

        <Touch onPress={() => router.push('/meals')} style={styles.plateWrap} feedback="none">
          <Plate size={168} progress={eaten / Math.max(budget + credit, 1)} over={left < 0} />
          <View style={styles.plateText} pointerEvents="none">
            <Txt size={24} color={colors.green} align="center">
              {fmtNum(eaten)}
            </Txt>
            <Txt size={15} color="#D1D1D6" align="center" style={{ marginTop: 10 }}>
              {left >= 0 ? t('dash.left', 'Left') : t('dash.over', 'Over')}
            </Txt>
            <Txt size={31} color={left >= 0 ? '#D9D9DE' : colors.red} align="center">
              {fmtNum(Math.abs(left))}
            </Txt>
          </View>
        </Touch>

        <View style={styles.column}>
          <SideStat label={t('mealType.breakfast')} value={fmtNum(byMeal.breakfast)} onPress={() => openMeal('breakfast')} />
          <SideStat label={t('mealType.lunch')} value={fmtNum(byMeal.lunch)} onPress={() => openMeal('lunch')} />
          <SideStat label={t('mealType.dinner')} value={fmtNum(byMeal.dinner)} onPress={() => openMeal('dinner')} />
          <SideStat label={t('dash.snacks', 'Snacks')} value={fmtNum(byMeal.snack)} onPress={() => openMeal('snack')} />
        </View>
      </View>

      <View style={styles.viewAll}>
        <Link label={t('dash.viewAllMeals', 'View All Meals')} onPress={() => router.push('/meals')} size={17} weight="regular" />
        <Touch onPress={() => router.push('/plan?tab=calories')} hitSlop={10} style={{ marginLeft: 26 }}>
          <Icon name="pencil" size={20} color="#767676" />
        </Touch>
      </View>

      <View style={styles.macros}>
        <MacroCol label={t('dash.tCarbs', 'T. Carbs')} eaten={totals.carbsG} target={macros.carbsG} pct={pct(totals.carbsG, 4)} color={colors.carbs} showCals />
        <MacroCol label={t('common.protein')} eaten={totals.proteinG} target={macros.proteinG} pct={pct(totals.proteinG, 4)} color={colors.protein} />
        <MacroCol label={t('common.fat')} eaten={totals.fatG} target={macros.fatG} pct={pct(totals.fatG, 9)} color={colors.fat} />
      </View>

      <View style={{ marginTop: 20 }}>
        <WeekBars dates={week} selected={dateISO} values={weekVals} budgets={weekBudgets} onSelect={onSelectDate} />
      </View>
    </MCard>
  );
}

const styles = StyleSheet.create({
  titleRow: { alignItems: 'center', justifyContent: 'center', minHeight: 30 },
  menu: { position: 'absolute', right: -4, top: -6 },
  middle: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  column: { width: 92, height: 236, justifyContent: 'space-between', paddingVertical: 2 },
  side: { alignItems: 'center', paddingVertical: 2 },
  sideVal: { flexDirection: 'row', alignItems: 'center', minHeight: 30 },
  plateWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  plateText: { position: 'absolute', top: 14, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  viewAll: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, minHeight: 36 },
  macros: { flexDirection: 'row', marginTop: 22, marginHorizontal: -2 },
  macroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
