import i18n from '../i18n';
import { ActivityLevel, GoalDirection, MacroSplit, MealType, PlanSettings, Profile, Sex, Targets } from './types';

export const KCAL_PER_KG = 7700;
export const DEFAULT_MACRO_SPLIT: MacroSplit = { carbsPct: 45, proteinPct: 20, fatPct: 35 };
export const DEFAULT_WEEKLY_RATE_KG = 0.5;

const LOCALE_TAG: Record<string, string> = {
  en: 'en-US',
  sr: 'sr-Latn-RS',
  es: 'es-ES',
  de: 'de-DE',
  fr: 'fr-FR',
};

/** The full locale tag (e.g. 'sr-RS') matching the app's current language,
 * for native Intl/Date formatting — falls back to 'en-US'. */
export function currentLocaleTag(): string {
  return LOCALE_TAG[i18n.language] ?? 'en-US';
}

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

// Mifflin-St Jeor equation
export function calcBMR(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

export function calcTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return bmr * ACTIVITY_MULTIPLIER[activityLevel];
}

export function goalDirectionFor(currentKg: number, goalKg: number): GoalDirection {
  const diff = goalKg - currentKg;
  if (Math.abs(diff) < 0.5) return 'maintain';
  return diff < 0 ? 'lose' : 'gain';
}

export function ageFromDOB(dateOfBirth: string, now: Date = new Date()): number {
  const [y, m, d] = dateOfBirth.split('-').map(Number);
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return Math.max(age, 0);
}

export function profileAge(profile: Profile): number {
  return profile.dateOfBirth ? ageFromDOB(profile.dateOfBirth) : profile.age;
}

export function minCalorieFloor(sex: Sex): number {
  return sex === 'male' ? 1500 : 1200;
}

export function calcTargets(profile: Profile, plan?: Pick<PlanSettings, 'weeklyRateKg' | 'macroSplit'>): Targets {
  const { sex, weightKg, heightCm, activityLevel, goalWeightKg } = profile;
  const bmr = calcBMR(sex, weightKg, heightCm, profileAge(profile));
  const tdee = calcTDEE(bmr, activityLevel);
  const goalDirection = goalDirectionFor(weightKg, goalWeightKg);
  const dailyDelta = ((plan?.weeklyRateKg ?? DEFAULT_WEEKLY_RATE_KG) * KCAL_PER_KG) / 7;

  let calorieTarget = tdee;
  if (goalDirection === 'lose') {
    calorieTarget = Math.max(tdee - dailyDelta, minCalorieFloor(sex));
  } else if (goalDirection === 'gain') {
    calorieTarget = tdee + dailyDelta;
  }
  calorieTarget = Math.round(calorieTarget);

  const split = plan?.macroSplit ?? DEFAULT_MACRO_SPLIT;
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calorieTarget,
    goalDirection,
    proteinG: Math.round((calorieTarget * split.proteinPct) / 100 / 4),
    carbsG: Math.round((calorieTarget * split.carbsPct) / 100 / 4),
    fatG: Math.round((calorieTarget * split.fatPct) / 100 / 9),
  };
}

// Days until the goal weight at the planned weekly rate (null when already there).
export function daysToGoal(currentKg: number, goalKg: number, weeklyRateKg: number): number | null {
  const diff = Math.abs(goalKg - currentKg);
  if (diff < 0.5 || weeklyRateKg <= 0) return null;
  return Math.round((diff / weeklyRateKg) * 7);
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return m > 0 ? weightKg / (m * m) : 0;
}

/** Best-guess meal type from the time of day, used as the default selection
 * when logging a meal — the user can always override it. */
export function inferMealType(date: Date = new Date()): MealType {
  const hour = date.getHours();
  if (hour < 10) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}

export function kgToLb(kg: number): number {
  return kg * 2.20462;
}

export function lbToKg(lb: number): number {
  return lb / 2.20462;
}

export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const totalInches = cm / 2.54;
  const ft = Math.floor(totalInches / 12);
  const inch = Math.round(totalInches - ft * 12);
  return { ft, inch };
}

export function ftInToCm(ft: number, inch: number): number {
  return (ft * 12 + inch) * 2.54;
}

/**
 * Formats a Date as a YYYY-MM-DD string using its LOCAL calendar date —
 * never use `.toISOString().slice(0, 10)` for this, since that converts to
 * UTC first and silently shifts the date back a day for any timezone ahead
 * of UTC (i.e. most of Europe, Asia, Australia).
 */
export function toLocalISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toLocalISODate(new Date());
}

export function addDaysISO(dateISO: string, delta: number): string {
  const d = new Date(dateISO + 'T00:00:00');
  d.setDate(d.getDate() + delta);
  return toLocalISODate(d);
}

export function formatDayLabel(dateISO: string): string {
  const today = todayISO();
  if (dateISO === today) return i18n.t('common.today');
  if (dateISO === addDaysISO(today, -1)) return i18n.t('common.yesterday');
  return new Date(dateISO + 'T00:00:00').toLocaleDateString(currentLocaleTag(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number;
}

export function dateValueFromISO(dateISO: string): DateParts {
  const [year, month, day] = dateISO.split('-').map(Number);
  return { year, month, day };
}

export function isoFromDateValue(v: DateParts): string {
  const mm = String(v.month).padStart(2, '0');
  const dd = String(v.day).padStart(2, '0');
  return `${v.year}-${mm}-${dd}`;
}

/** Monday-first list of the 7 ISO dates in the week containing `dateISO`. */
export function weekDatesISO(dateISO: string): string[] {
  const ref = new Date(dateISO + 'T00:00:00');
  const day = ref.getDay(); // 0 = Sun ... 6 = Sat
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(ref);
  monday.setDate(ref.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toLocalISODate(d);
  });
}
