import { addDaysISO, profileAge, todayISO } from './calories';
import { getEffectiveTargets } from './nutrients';
import { AppState, FoodItem, Meal, MealType, MicroKey, MicronutrientValues, WeightEntry, Workout } from './types';

export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export interface DayTotals {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  micros: MicronutrientValues;
}

export function sumMeals(meals: Meal[]): DayTotals {
  const micros: Record<string, number> = {};
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  for (const m of meals) {
    calories += m.calories;
    proteinG += m.proteinG;
    carbsG += m.carbsG;
    fatG += m.fatG;
    if (m.micros) {
      for (const [k, v] of Object.entries(m.micros)) {
        if (typeof v === 'number') micros[k] = (micros[k] ?? 0) + v;
      }
    }
  }
  return { calories, proteinG, carbsG, fatG, micros: micros as MicronutrientValues };
}

export function mealsOn(state: AppState, dateISO: string): Meal[] {
  return state.meals.filter((m) => m.dateISO === dateISO);
}

export function dayTotals(state: AppState, dateISO: string): DayTotals {
  return sumMeals(mealsOn(state, dateISO));
}

export function mealTypeCalories(state: AppState, dateISO: string): Record<MealType, number> {
  const out: Record<MealType, number> = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
  for (const m of mealsOn(state, dateISO)) out[m.mealType ?? 'snack'] += m.calories;
  return out;
}

// Workouts logged before calorie estimates existed get a moderate-intensity
// guess (MET 5) so they still count toward the day.
export function workoutCalories(w: Workout, weightKg: number): number {
  if (typeof w.caloriesBurned === 'number') return w.caloriesBurned;
  return Math.round(5 * weightKg * (w.durationMin / 60));
}

export function exerciseCalories(state: AppState, dateISO: string): number {
  const weight = state.profile?.weightKg ?? 70;
  return state.workouts
    .filter((w) => w.dateISO === dateISO)
    .reduce((sum, w) => sum + workoutCalories(w, weight), 0);
}

// Monday = 0 ... Sunday = 6
export function weekdayMonFirst(dateISO: string): number {
  const d = new Date(dateISO + 'T00:00:00').getDay();
  return (d + 6) % 7;
}

export function baseBudget(state: AppState): number {
  return getEffectiveTargets(state.targets, state.customGoals).calories;
}

function cyclingFactor(state: AppState, dateISO: string): number {
  if (!state.plan.cyclingEnabled) return 1;
  const w = state.plan.cyclingWeights;
  const mean = w.reduce((a, b) => a + b, 0) / (w.length || 1) || 1;
  return (w[weekdayMonFirst(dateISO)] ?? 1) / mean;
}

export function budgetForDate(state: AppState, dateISO: string): number {
  return Math.round(baseBudget(state) * cyclingFactor(state, dateISO));
}

export function exerciseCredit(state: AppState, dateISO: string): number {
  return Math.round((exerciseCalories(state, dateISO) * state.plan.exerciseBudgetPct) / 100);
}

export function caloriesLeft(state: AppState, dateISO: string): number {
  return budgetForDate(state, dateISO) + exerciseCredit(state, dateISO) - dayTotals(state, dateISO).calories;
}

export function macroTargetsForDate(state: AppState, dateISO: string) {
  const eff = getEffectiveTargets(state.targets, state.customGoals);
  const f = cyclingFactor(state, dateISO);
  return {
    proteinG: Math.round(eff.proteinG * f),
    carbsG: Math.round(eff.carbsG * f),
    fatG: Math.round(eff.fatG * f),
    micros: eff.micros,
  };
}

export function latestWeight(state: AppState): WeightEntry | undefined {
  return state.weightLog[state.weightLog.length - 1];
}

export function weightOnOrBefore(state: AppState, dateISO: string): WeightEntry | undefined {
  let found: WeightEntry | undefined;
  for (const w of state.weightLog) {
    if (w.dateISO <= dateISO) found = w;
  }
  return found;
}

// Consecutive days marked "Complete Day Food Log", ending today (or
// yesterday, so the streak isn't shown as broken before today is finished).
export function completeLogStreak(state: AppState): number {
  const done = new Set(state.completedDays);
  let cursor = todayISO();
  if (!done.has(cursor)) cursor = addDaysISO(cursor, -1);
  let n = 0;
  while (done.has(cursor)) {
    n += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return n;
}

// Days the weigh-in streak has been alive: every gap between consecutive
// weigh-ins is within the allowed window, and the latest one is too.
export function weighInStreakDays(state: AppState): number {
  const windowDays = state.settings.weighInFrequency === 'daily' ? 1 : 7;
  const dates = Array.from(new Set(state.weightLog.map((w) => w.dateISO))).sort();
  if (dates.length === 0) return 0;
  const today = todayISO();
  const daysBetween = (a: string, b: string) =>
    Math.round((new Date(b + 'T00:00:00').getTime() - new Date(a + 'T00:00:00').getTime()) / 86400000);
  let last = dates[dates.length - 1];
  if (daysBetween(last, today) > windowDays) return 0;
  let start = last;
  for (let i = dates.length - 2; i >= 0; i--) {
    if (daysBetween(dates[i], last) > windowDays) break;
    start = dates[i];
    last = dates[i];
  }
  return daysBetween(start, today) + 1;
}

const FACTORS: Record<string, MicroKey[]> = {
  electrolytes: ['sodiumMg', 'potassiumMg', 'magnesiumMg', 'calciumMg'],
  bone: ['calciumMg', 'vitaminDMcg', 'phosphorusMg', 'magnesiumMg', 'vitaminKMcg'],
  energy: ['vitaminB1Mg', 'vitaminB2Mg', 'vitaminB3Mg', 'vitaminB6Mg', 'vitaminB12Mcg', 'ironMg', 'magnesiumMg'],
  blood: ['ironMg', 'vitaminB12Mcg', 'vitaminB9Mcg', 'vitaminKMcg', 'vitaminB6Mg', 'vitaminCMg'],
  immune: ['vitaminCMg', 'zincMg', 'vitaminAMcg', 'vitaminDMcg', 'vitaminEMg'],
};

export type HealthFactorId = 'electrolytes' | 'bone' | 'energy' | 'blood' | 'immune';
export const HEALTH_FACTORS: HealthFactorId[] = ['electrolytes', 'bone', 'energy', 'blood', 'immune'];

export function healthFactorScore(
  id: HealthFactorId,
  intake: MicronutrientValues,
  targets: Required<MicronutrientValues>
): number {
  const keys = FACTORS[id];
  const parts = keys.map((k) => {
    const target = targets[k];
    if (!target) return 1;
    return Math.min((intake[k] ?? 0) / target, 1);
  });
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
}

export function healthFactorNutrients(id: HealthFactorId): MicroKey[] {
  return FACTORS[id];
}

export function isDayLogged(state: AppState, dateISO: string): boolean {
  return state.meals.some((m) => m.dateISO === dateISO);
}

export function age(state: AppState): number {
  return state.profile ? profileAge(state.profile) : 30;
}

export interface RecentMealGroup {
  key: string;
  dateISO: string;
  mealType: MealType;
  items: Meal[];
  calories: number;
}

export function recentMealGroups(state: AppState, limit = 40): RecentMealGroup[] {
  const groups = new Map<string, RecentMealGroup>();
  const sorted = [...state.meals].sort((a, b) => b.dateISO.localeCompare(a.dateISO) || b.createdAt.localeCompare(a.createdAt));
  for (const m of sorted) {
    const type = m.mealType ?? 'snack';
    const key = `${m.dateISO}:${type}`;
    const g = groups.get(key) ?? { key, dateISO: m.dateISO, mealType: type, items: [], calories: 0 };
    g.items.push(m);
    g.calories += m.calories;
    groups.set(key, g);
    if (groups.size > limit) break;
  }
  return Array.from(groups.values());
}

// Each logged entry turned back into a catalog food (per one serving), ranked
// by how often it was logged.
export function frequentFoods(state: AppState, limit = 50): { food: FoodItem; count: number }[] {
  const byKey = new Map<string, { food: FoodItem; count: number }>();
  for (const m of state.meals) {
    const key = (m.foodId ?? `${m.description}|${m.brand ?? ''}`).toLowerCase();
    const servings = m.servings && m.servings > 0 ? m.servings : 1;
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const per = (v: number) => Math.round((v / servings) * 10) / 10;
    const micros: MicronutrientValues = {};
    if (m.micros) {
      for (const [k, v] of Object.entries(m.micros)) {
        if (typeof v === 'number') (micros as Record<string, number>)[k] = per(v);
      }
    }
    byKey.set(key, {
      count: 1,
      food: {
        id: m.foodId ?? `log:${key}`,
        name: m.description,
        brand: m.brand,
        serving: { label: m.servingLabel ?? '1 serving' },
        calories: Math.round(m.calories / servings),
        proteinG: per(m.proteinG),
        carbsG: per(m.carbsG),
        fatG: per(m.fatG),
        micros,
      },
    });
  }
  return Array.from(byKey.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
