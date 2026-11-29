import { addDaysISO, todayISO, weekDatesISO } from './calories';
import { budgetForDate, dayTotals, exerciseCredit, workoutCalories } from './selectors';
import { AppState } from './types';

export interface WeekTrend {
  startISO: string;
  endISO: string;
  daysLogged: number;
  avgCalories: number;
  avgBudget: number;
  avgProteinG: number;
  avgCarbsG: number;
  avgFatG: number;
  avgFiberG: number;
  avgSodiumMg: number;
  exerciseMin: number;
  exerciseCal: number;
  weightChangeKg: number | null;
  status: 'under' | 'onTrack' | 'over' | 'noData';
}

export function weekTrend(state: AppState, anyDayISO: string): WeekTrend {
  const days = weekDatesISO(anyDayISO);
  const today = todayISO();
  const past = days.filter((d) => d <= today);
  const logged = past.filter((d) => state.meals.some((m) => m.dateISO === d));
  const tot = logged.map((d) => dayTotals(state, d));
  const avg = (f: (i: number) => number) => (logged.length ? tot.reduce((a, _, i) => a + f(i), 0) / logged.length : 0);
  const budgets = logged.map((d) => budgetForDate(state, d) + exerciseCredit(state, d));
  const avgCalories = Math.round(avg((i) => tot[i].calories));
  const avgBudget = Math.round(budgets.length ? budgets.reduce((a, b) => a + b, 0) / budgets.length : budgetForDate(state, days[0]));
  const weights = state.weightLog.filter((w) => w.dateISO >= days[0] && w.dateISO <= days[6]);
  const weightKg = state.profile?.weightKg ?? 70;
  const ws = state.workouts.filter((w) => w.dateISO >= days[0] && w.dateISO <= days[6]);
  const ratio = avgBudget > 0 ? avgCalories / avgBudget : 1;
  return {
    startISO: days[0],
    endISO: days[6],
    daysLogged: logged.length,
    avgCalories,
    avgBudget,
    avgProteinG: Math.round(avg((i) => tot[i].proteinG)),
    avgCarbsG: Math.round(avg((i) => tot[i].carbsG)),
    avgFatG: Math.round(avg((i) => tot[i].fatG)),
    avgFiberG: Math.round(avg((i) => tot[i].micros.fiberG ?? 0)),
    avgSodiumMg: Math.round(avg((i) => tot[i].micros.sodiumMg ?? 0)),
    exerciseMin: ws.reduce((a, w) => a + w.durationMin, 0),
    exerciseCal: ws.reduce((a, w) => a + workoutCalories(w, weightKg), 0),
    weightChangeKg: weights.length >= 2 ? Math.round((weights[weights.length - 1].weightKg - weights[0].weightKg) * 10) / 10 : null,
    status: !logged.length ? 'noData' : ratio > 1.08 ? 'over' : ratio < 0.85 ? 'under' : 'onTrack',
  };
}

export function recentWeeks(state: AppState, count: number, fromISO = todayISO()): WeekTrend[] {
  return Array.from({ length: count }, (_, i) => weekTrend(state, addDaysISO(fromISO, -7 * i)));
}
