import i18n from '../i18n';
import { FOOD_NAMES, SERVING_WORDS, STAPLE_NAMES } from '../data/foodNames';
import { FoodItem } from '../lib/types';

export function foodName(f: Pick<FoodItem, 'id' | 'name'>): string {
  return FOOD_NAMES[i18n.language]?.[f.id.replace(/^db:/, '')] ?? f.name;
}

export function localizedDbName(f: FoodItem): string | undefined {
  return FOOD_NAMES[i18n.language]?.[f.id.replace(/^db:/, '')];
}

// "1 cup" -> "1 šolja": swaps known household-measure words, keeps numbers.
export function servingName(label: string): string {
  const words = SERVING_WORDS[i18n.language];
  if (!words) return label;
  return label.replace(/[A-Za-z][A-Za-z ]*[A-Za-z]|[A-Za-z]/g, (w) => words[w] ?? words[w.toLowerCase()] ?? w);
}

export function stapleName(id: string, fallback: string): string {
  return STAPLE_NAMES[i18n.language]?.[id] ?? fallback;
}
