import { dietById } from '../data/diets';
import i18n from '../i18n';
import { appLanguageName, ChatMessage, groqChat } from './aiClient';
import { addDaysISO, profileAge } from './calories';
import {
  budgetForDate,
  completeLogStreak,
  dayTotals,
  exerciseCalories,
  exerciseCredit,
  latestWeight,
  macroTargetsForDate,
  MEAL_TYPES,
  mealsOn,
} from './selectors';
import { AppState } from './types';

const r = (n: number) => Math.round(n);

// A compact, factual snapshot of the user's data the coach can ground its
// answers in. Kept short so every question stays cheap and fast.
export function coachContext(state: AppState, dateISO: string): string {
  const lines: string[] = [];
  const p = state.profile;
  if (p) {
    lines.push(
      `Profile: ${p.sex}, ${profileAge(p)} y, ${r(p.heightCm)} cm, activity ${p.activityLevel}, current weight ${latestWeight(state)?.weightKg ?? p.weightKg} kg, goal weight ${p.goalWeightKg} kg, units ${p.units}.`
    );
  }
  const diet = state.plan.dietId ? dietById(state.plan.dietId) : undefined;
  lines.push(
    `Plan: daily calorie budget ${budgetForDate(state, dateISO)} kcal, weekly rate ${state.plan.weeklyRateKg} kg/week, ${state.plan.exerciseBudgetPct}% of exercise calories added back${diet ? `, diet: ${diet.name}${diet.subtitle ? ' ' + diet.subtitle : ''}` : ''}.`
  );
  const m = macroTargetsForDate(state, dateISO);
  lines.push(`Macro targets: carbs ${r(m.carbsG)} g, protein ${r(m.proteinG)} g, fat ${r(m.fatG)} g.`);

  const describeDay = (d: string, label: string) => {
    const tot = dayTotals(state, d);
    const meals = mealsOn(state, d);
    const ex = exerciseCalories(state, d);
    const left = budgetForDate(state, d) + exerciseCredit(state, d) - tot.calories;
    const out = [`${label} (${d}): eaten ${r(tot.calories)} kcal (carbs ${r(tot.carbsG)} g, protein ${r(tot.proteinG)} g, fat ${r(tot.fatG)} g), exercise ${r(ex)} kcal, ${left >= 0 ? `${r(left)} kcal left` : `${r(-left)} kcal over budget`}.`];
    const mi = tot.micros;
    const micro = [
      mi.fiberG !== undefined ? `fiber ${r(mi.fiberG)} g` : '',
      mi.sugarG !== undefined ? `sugar ${r(mi.sugarG)} g` : '',
      mi.sodiumMg !== undefined ? `sodium ${r(mi.sodiumMg)} mg` : '',
      mi.saturatedFatG !== undefined ? `saturated fat ${r(mi.saturatedFatG)} g` : '',
    ].filter(Boolean);
    if (micro.length) out.push(`  Nutrients: ${micro.join(', ')}.`);
    for (const type of MEAL_TYPES) {
      const items = meals.filter((x) => (x.mealType ?? 'snack') === type);
      if (!items.length) continue;
      out.push(`  ${type}: ${items.map((x) => `${x.description}${x.servings && x.servings !== 1 ? ` x${Math.round(x.servings * 100) / 100}` : ''} (${r(x.calories)} kcal)`).join('; ')}`);
    }
    const workouts = state.workouts.filter((w) => w.dateISO === d);
    if (workouts.length) out.push(`  Exercise: ${workouts.map((w) => `${w.exerciseName ?? w.activityId ?? w.type} ${w.durationMin} min`).join('; ')}`);
    const water = state.water.find((w) => w.dateISO === d)?.ml;
    if (water) out.push(`  Water: ${water} ml (goal ${state.plan.waterGoalMl} ml).`);
    if (state.steps[d]) out.push(`  Steps: ${state.steps[d]} (goal ${state.plan.stepsGoal}).`);
    if (state.dayNotes[d]) out.push(`  Note: ${state.dayNotes[d].slice(0, 200)}`);
    return out.join('\n');
  };

  lines.push(describeDay(dateISO, 'Selected day'));
  const prev = addDaysISO(dateISO, -1);
  if (mealsOn(state, prev).length) lines.push(describeDay(prev, 'Day before'));

  let sum = 0;
  let days = 0;
  for (let i = 1; i <= 7; i++) {
    const d = addDaysISO(dateISO, -i);
    const c = dayTotals(state, d).calories;
    if (c > 0) {
      sum += c;
      days += 1;
    }
  }
  if (days) lines.push(`Average over the ${days} logged day(s) of the previous week: ${r(sum / days)} kcal/day.`);

  const weights = state.weightLog.slice(-5);
  if (weights.length) lines.push(`Recent weigh-ins: ${weights.map((w) => `${w.dateISO} ${w.weightKg} kg`).join(', ')}.`);
  lines.push(`Complete food log streak: ${completeLogStreak(state)} day(s).`);
  if (state.fasting.activeStart) lines.push(`Currently fasting since ${state.fasting.activeStart}.`);
  return lines.join('\n');
}

export function coachSystemPrompt(state: AppState, dateISO: string): string {
  const name = state.profile?.name?.trim();
  const tone =
    state.settings.aiCoachTone === 'direct'
      ? 'Be direct and concise; skip pleasantries.'
      : 'Be warm, encouraging and supportive, like a friendly dietitian.';
  return [
    'You are the AI Coach inside PlateSnap AI, a calorie and nutrition tracking app.',
    `Always reply in ${appLanguageName()}.`,
    tone,
    'Ground your answers in the user data below when it is relevant, and quote their actual numbers.',
    'Keep answers short: at most about 170 words, using short paragraphs or "- " bullet points. You may use **bold** for key numbers.',
    'Give practical food and habit suggestions. Do not diagnose medical conditions or adjust medication; suggest seeing a doctor or registered dietitian for medical questions, eating disorders, pregnancy or diabetes medication.',
    'Never recommend eating below 1200 kcal/day (women) or 1500 kcal/day (men) without medical supervision.',
    name ? `The user's name is ${name}.` : '',
    '',
    'User data:',
    coachContext(state, dateISO),
  ]
    .filter((l) => l !== '')
    .join('\n');
}

export function reviewDayPrompt(dateISO: string, todayISO: string): string {
  const which = dateISO === todayISO ? i18n.t('coach.today', 'today') : dateISO;
  return i18n.t('coach.reviewPrompt', 'Review my day ({{day}}): how did I do against my budget and macros, what went well, and what is one concrete thing I should change?', {
    day: which,
  });
}

export async function askCoach(state: AppState, dateISO: string, history: { role: 'user' | 'assistant'; text: string }[]): Promise<string> {
  const messages: ChatMessage[] = [
    { role: 'system', content: coachSystemPrompt(state, dateISO) },
    ...history.slice(-12).map((m) => ({ role: m.role, content: m.text }) as ChatMessage),
  ];
  const answer = await groqChat(messages, 0.6, 700);
  return answer.trim() || i18n.t('coach.empty', "Sorry, I couldn't come up with an answer. Please try asking in a different way.");
}
