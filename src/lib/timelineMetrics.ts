import i18n from '../i18n';
import { fmtNum, kgToDisplay } from './format';
import { NUTRIENT_KEYS, NUTRIENT_META } from './nutrients';
import { budgetForDate, dayTotals, exerciseCalories, exerciseCredit } from './selectors';
import { AppState, MicroKey } from './types';

export const BASE_METRICS = ['calories', 'budget', 'protein', 'carbs', 'fat', 'exercise', 'weight', 'water', 'steps'] as const;
export type BaseMetric = (typeof BASE_METRICS)[number];

export function allMetrics(): string[] {
  return [...BASE_METRICS, ...NUTRIENT_KEYS];
}

export function metricLabel(m: string): string {
  switch (m) {
    case 'calories':
      return i18n.t('timeline.m.calories', 'Calories eaten');
    case 'budget':
      return i18n.t('timeline.m.budget', 'Calorie budget');
    case 'protein':
      return i18n.t('common.protein');
    case 'carbs':
      return i18n.t('common.carbs');
    case 'fat':
      return i18n.t('common.fat');
    case 'exercise':
      return i18n.t('timeline.m.exercise', 'Exercise cals');
    case 'weight':
      return i18n.t('common.weight');
    case 'water':
      return i18n.t('dash.water', 'Water');
    case 'steps':
      return i18n.t('dash.steps', 'Steps');
    default:
      return NUTRIENT_META[m as MicroKey] ? i18n.t(`nutrients.${m}`, NUTRIENT_META[m as MicroKey].label) : m;
  }
}

// Display value of one metric on one day, or null when there is no data.
export function metricValue(state: AppState, m: string, dateISO: string): string | null {
  const units = state.profile?.units ?? 'metric';
  switch (m) {
    case 'calories': {
      const c = dayTotals(state, dateISO).calories;
      return c > 0 ? fmtNum(c) : null;
    }
    case 'budget':
      return fmtNum(budgetForDate(state, dateISO) + exerciseCredit(state, dateISO));
    case 'protein':
    case 'carbs':
    case 'fat': {
      const tot = dayTotals(state, dateISO);
      const v = m === 'protein' ? tot.proteinG : m === 'carbs' ? tot.carbsG : tot.fatG;
      return tot.calories > 0 ? `${fmtNum(v)} g` : null;
    }
    case 'exercise': {
      const v = exerciseCalories(state, dateISO);
      return v > 0 ? fmtNum(v) : null;
    }
    case 'weight': {
      const w = state.weightLog.find((x) => x.dateISO === dateISO);
      if (!w) return null;
      const d = kgToDisplay(w.weightKg, units);
      return `${fmtNum(d.value, 1)} ${d.unit}`;
    }
    case 'water': {
      const ml = state.water.find((x) => x.dateISO === dateISO)?.ml ?? 0;
      return ml > 0 ? `${fmtNum(ml)} ml` : null;
    }
    case 'steps': {
      const s = state.steps[dateISO];
      return s ? fmtNum(s) : null;
    }
    default: {
      const meta = NUTRIENT_META[m as MicroKey];
      if (!meta) return null;
      const v = dayTotals(state, dateISO).micros[m as MicroKey];
      return v !== undefined ? `${fmtNum(v, 1)} ${meta.unit}` : null;
    }
  }
}
