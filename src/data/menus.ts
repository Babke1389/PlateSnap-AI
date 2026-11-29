import { MealType } from '../lib/types';
import { Recipe, RECIPES, recipeNutrition } from './recipes';

export interface MenuPlan {
  id: string;
  kcal: number;
  tagline: string;
  colors: string[];
  emojis: string[];
}

export const MENUS: MenuPlan[] = [
  { id: 'm2400', kcal: 2400, tagline: 'This easy-to-follow plan guides the way to healthy eating', colors: ['#0F5E66', '#1F8A8F', '#C27A2E'], emojis: ['🥙', '🫐', '🥑', '🍲'] },
  { id: 'm2000', kcal: 2000, tagline: 'Balanced, satisfying meals for steady progress', colors: ['#6B2E14', '#A8551E', '#2E5A3A'], emojis: ['🍳', '🥗', '🍝', '🍎'] },
  { id: 'm1800', kcal: 1800, tagline: "You won't feel deprived with this satisfying plan", colors: ['#1E2A3A', '#2F4A6B', '#7A3E1D'], emojis: ['🍛', '🍌', '🥪', '🥣'] },
  { id: 'm1500', kcal: 1500, tagline: 'Lighter days that still keep you full', colors: ['#2A3A10', '#4E7A1E', '#C2A33A'], emojis: ['🥗', '🐟', '🍓', '🥚'] },
  { id: 'm1200', kcal: 1200, tagline: 'A structured low-calorie plan with plenty of protein', colors: ['#3A1530', '#6E2E5A', '#2E5A7A'], emojis: ['🥒', '🍗', '🫛', '🍊'] },
];

const SHARE: Record<MealType, number> = { breakfast: 0.25, lunch: 0.32, dinner: 0.33, snack: 0.1 };

export interface MenuItem {
  mealType: MealType;
  recipe: Recipe;
  servings: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

function pool(meal: MealType): Recipe[] {
  const base = RECIPES.filter((r) => r.section === meal);
  if (meal === 'lunch' || meal === 'dinner') {
    // Seasonal soups and stews rotate into lunch and dinner.
    return [...base, ...RECIPES.filter((r) => r.section === 'seasonal' && r.id !== 'apple-crumble')];
  }
  if (meal === 'snack') return [...base, ...RECIPES.filter((r) => r.id === 'apple-crumble')];
  return base;
}

// One day of a menu: a recipe per meal, portioned (in half servings) to hit
// the menu's calorie level. Deterministic, so day N always shows the same meals.
export function menuDay(menu: MenuPlan, day: number): MenuItem[] {
  const offset = Math.round(menu.kcal / 300);
  return (['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mt, i) => {
    const list = pool(mt);
    const recipe = list[(day * 3 + offset + i * 2) % list.length];
    const n = recipeNutrition(recipe);
    const target = menu.kcal * SHARE[mt];
    const servings = Math.min(3, Math.max(0.5, Math.round((target / Math.max(n.calories, 1)) * 2) / 2));
    return {
      mealType: mt,
      recipe,
      servings,
      calories: Math.round(n.calories * servings),
      proteinG: Math.round(n.proteinG * servings),
      carbsG: Math.round(n.carbsG * servings),
      fatG: Math.round(n.fatG * servings),
    };
  });
}

export function recommendedMenu(budget: number): MenuPlan {
  return MENUS.reduce((best, m) => (Math.abs(m.kcal - budget) < Math.abs(best.kcal - budget) ? m : best), MENUS[0]);
}

export function menuById(id: string): MenuPlan | undefined {
  return MENUS.find((m) => m.id === id);
}
