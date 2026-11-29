import { dbFood, scaleFood } from '../data/foods';
import { recipeById, recipeNutrition } from '../data/recipes';
import type { LabelData } from './recognize';
import { foodName } from '../food/names';
import { AppState, FoodItem, FoodServing, Meal, MealSource, MealType, SavedMealItem } from './types';

// Foods that came from outside the bundled catalog (Open Food Facts search,
// AI recognition) are parked here so the detail screen can open them by id.
const transient = new Map<string, FoodItem>();

export function rememberFood(food: FoodItem): void {
  transient.set(food.id, food);
}

export function recipeAsFood(id: string): FoodItem | undefined {
  const r = recipeById(id);
  if (!r) return undefined;
  const n = recipeNutrition(r);
  return {
    id: `recipe:${r.id}`,
    name: r.name,
    emoji: r.emoji,
    category: 'recipe',
    serving: { label: '1 serving' },
    calories: n.calories,
    proteinG: n.proteinG,
    carbsG: n.carbsG,
    fatG: n.fatG,
    micros: n.micros,
  };
}

export function userRecipeAsFood(state: AppState, id: string): FoodItem | undefined {
  const r = state.recipes.find((x) => x.id === id);
  if (!r) return undefined;
  const sum = (k: 'calories' | 'proteinG' | 'carbsG' | 'fatG') => r.ingredients.reduce((a, i) => a + i[k], 0) / Math.max(r.servings, 1);
  const micros: Record<string, number> = {};
  for (const ing of r.ingredients) {
    for (const [k, v] of Object.entries(ing.micros ?? {})) {
      if (typeof v === 'number') micros[k] = (micros[k] ?? 0) + v / Math.max(r.servings, 1);
    }
  }
  return {
    id: `urecipe:${r.id}`,
    name: r.name,
    emoji: r.emoji ?? '🍲',
    category: 'recipe',
    serving: { label: '1 serving' },
    calories: Math.round(sum('calories')),
    proteinG: Math.round(sum('proteinG') * 10) / 10,
    carbsG: Math.round(sum('carbsG') * 10) / 10,
    fatG: Math.round(sum('fatG') * 10) / 10,
    micros,
  };
}

export function resolveFood(state: AppState, id: string): FoodItem | undefined {
  if (id.startsWith('db:')) return dbFood(id);
  if (id.startsWith('recipe:')) return recipeAsFood(id.slice(7));
  if (id.startsWith('urecipe:')) return userRecipeAsFood(state, id.slice(8));
  return (
    state.customFoods.find((f) => f.id === id) ??
    state.favoriteFoods.find((f) => f.id === id) ??
    transient.get(id)
  );
}

// Rebuilds a per-serving catalog food from a logged entry (for foods that
// aren't in any catalog any more, e.g. an AI-recognized item).
export function foodFromMeal(m: Meal): FoodItem {
  const servings = m.servings && m.servings > 0 ? m.servings : 1;
  const per = (v: number) => Math.round((v / servings) * 10) / 10;
  const micros: Record<string, number> = {};
  for (const [k, v] of Object.entries(m.micros ?? {})) if (typeof v === 'number') micros[k] = per(v);
  return {
    id: m.foodId ?? `meal:${m.id}`,
    name: m.description,
    brand: m.brand,
    emoji: m.emoji,
    serving: { label: m.servingLabel ?? '1 serving', grams: m.servingGrams },
    calories: Math.round(m.calories / servings),
    proteinG: per(m.proteinG),
    carbsG: per(m.carbsG),
    fatG: per(m.fatG),
    micros,
  };
}

export type NewMealInput = Omit<Meal, 'id' | 'createdAt' | 'dateISO'> & { dateISO?: string };

export function mealFromFood(
  food: FoodItem,
  serving: FoodServing,
  amount: number,
  mealType: MealType,
  dateISO: string,
  source: MealSource = 'search'
): NewMealInput {
  const n = scaleFood(food, serving, amount);
  return {
    source,
    description: food.name,
    brand: food.brand,
    foodId: food.id,
    emoji: food.emoji,
    servings: amount,
    servingLabel: serving.label,
    servingGrams: serving.grams,
    calories: n.calories,
    proteinG: n.proteinG,
    carbsG: n.carbsG,
    fatG: n.fatG,
    micros: n.micros,
    mealType,
    dateISO,
  };
}

export function servingsOf(food: FoodItem): FoodServing[] {
  const list = food.servings?.length ? [...food.servings] : [food.serving];
  if (!list.some((s) => s.label === food.serving.label)) list.unshift(food.serving);
  if (food.serving.grams && !list.some((s) => s.label === 'g')) list.push({ label: 'g', grams: 1 });
  return list;
}

export function servingText(food: FoodItem): string {
  return food.serving.label;
}

// "1/2", "1 1/2", "0,5" and "2" all work as amounts.
export function parseAmount(s: string): number {
  const v = s.trim().replace(',', '.');
  const mixed = v.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = v.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}


// Label scan hands its reading to the custom-food form through here.
let pendingLabel: LabelData | null = null;

export function setPendingLabel(l: LabelData): void {
  pendingLabel = l;
}

export function takePendingLabel(): LabelData | null {
  const l = pendingLabel;
  pendingLabel = null;
  return l;
}

// A catalog food as an ingredient line of a saved meal or user recipe.
export function itemFromFood(f: FoodItem, amount: number): SavedMealItem {
  const n = scaleFood(f, f.serving, amount);
  return {
    foodId: f.id,
    name: foodName(f),
    brand: f.brand,
    servings: amount,
    servingLabel: f.serving.label,
    calories: n.calories,
    proteinG: n.proteinG,
    carbsG: n.carbsG,
    fatG: n.fatG,
    micros: n.micros,
  };
}

