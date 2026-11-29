import { addDaysISO, KCAL_PER_KG, minCalorieFloor, todayISO } from './calories';
import { getEffectiveTargets } from './nutrients';
import { AppState } from './types';

function daysBetween(a: string, b: string): number {
  return Math.round((new Date(b + 'T00:00:00').getTime() - new Date(a + 'T00:00:00').getTime()) / 86400000);
}

// Slope of weight over time in kg per week (least squares).
function weeklySlope(points: { dateISO: string; weightKg: number }[]): number | null {
  if (points.length < 3) return null;
  const x0 = points[0].dateISO;
  const xs = points.map((p) => daysBetween(x0, p.dateISO));
  const ys = points.map((p) => p.weightKg);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return null;
  return (num / den) * 7;
}

// Advanced Autopilot: once a week, compares the real weight trend with the
// planned rate and nudges the calorie budget (by at most 150 cals) toward it.
// Returns the new state, or null when nothing should change.
export function runAutopilot(s: AppState): AppState | null {
  if (!s.plan.autopilot || !s.profile || !s.targets) return null;
  const today = todayISO();
  if (s.plan.autopilotLastISO && daysBetween(s.plan.autopilotLastISO, today) < 7) return null;
  const since = addDaysISO(today, -21);
  const recent = s.weightLog.filter((w) => w.dateISO >= since);
  const logged = new Set(s.meals.filter((m) => m.dateISO >= addDaysISO(today, -14)).map((m) => m.dateISO));
  const slope = weeklySlope(recent);
  if (slope === null || logged.size < 10) return { ...s, plan: { ...s.plan, autopilotLastISO: today } };
  const dir = s.targets.goalDirection;
  const expected = dir === 'lose' ? -s.plan.weeklyRateKg : dir === 'gain' ? s.plan.weeklyRateKg : 0;
  const diff = slope - expected; // + means heavier than planned
  if (Math.abs(diff) < 0.15) return { ...s, plan: { ...s.plan, autopilotLastISO: today } };
  const step = Math.max(-150, Math.min(150, Math.round(((-diff * KCAL_PER_KG) / 7) / 10) * 10));
  const current = getEffectiveTargets(s.targets, s.customGoals).calories;
  const next = Math.max(minCalorieFloor(s.profile.sex), current + step);
  if (next === current) return { ...s, plan: { ...s.plan, autopilotLastISO: today } };
  return {
    ...s,
    customGoals: { ...(s.customGoals ?? {}), calories: next },
    plan: { ...s.plan, autopilotLastISO: today },
    planHistory: [
      { id: `ap-${today}`, dateISO: today, calorieTarget: next, goalWeightKg: s.profile.goalWeightKg, weeklyRateKg: s.plan.weeklyRateKg, note: 'autopilot' },
      ...s.planHistory,
    ].slice(0, 100),
  };
}
