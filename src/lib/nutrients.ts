import { CustomGoals, MicronutrientValues, Targets } from './types';

// FDA 2020 %DV reference table (the same reference values printed on US
// nutrition labels). transFatG/polyunsaturatedFatG/monounsaturatedFatG have
// no official recommended daily value ("as low as possible" isn't a number
// for trans fat; the other two are a healthy-fat ratio, not a gram target),
// so they default to 0 rather than an invented figure.
export const RDA_DEFAULTS: Required<MicronutrientValues> = {
  saturatedFatG: 20,
  transFatG: 0,
  polyunsaturatedFatG: 0,
  monounsaturatedFatG: 0,
  fiberG: 28,
  sugarG: 50,
  cholesterolMg: 300,
  sodiumMg: 2300,
  potassiumMg: 4700,
  calciumMg: 1300,
  ironMg: 18,
  magnesiumMg: 420,
  zincMg: 11,
  phosphorusMg: 1250,
  vitaminAMcg: 900,
  vitaminCMg: 90,
  vitaminDMcg: 20,
  vitaminEMg: 15,
  vitaminKMcg: 120,
  vitaminB1Mg: 1.2,
  vitaminB2Mg: 1.3,
  vitaminB3Mg: 16,
  vitaminB6Mg: 1.7,
  vitaminB9Mcg: 400,
  vitaminB12Mcg: 2.4,
};

export type NutrientGroup = 'fat' | 'other' | 'mineral' | 'vitamin';

interface NutrientMeta {
  label: string;
  unit: string;
  group: NutrientGroup;
}

export const NUTRIENT_META: Record<keyof MicronutrientValues, NutrientMeta> = {
  saturatedFatG: { label: 'Saturated Fat', unit: 'g', group: 'fat' },
  transFatG: { label: 'Trans Fat', unit: 'g', group: 'fat' },
  polyunsaturatedFatG: { label: 'Polyunsaturated Fat', unit: 'g', group: 'fat' },
  monounsaturatedFatG: { label: 'Monounsaturated Fat', unit: 'g', group: 'fat' },
  fiberG: { label: 'Fiber', unit: 'g', group: 'other' },
  sugarG: { label: 'Sugar', unit: 'g', group: 'other' },
  cholesterolMg: { label: 'Cholesterol', unit: 'mg', group: 'other' },
  sodiumMg: { label: 'Sodium', unit: 'mg', group: 'mineral' },
  potassiumMg: { label: 'Potassium', unit: 'mg', group: 'mineral' },
  calciumMg: { label: 'Calcium', unit: 'mg', group: 'mineral' },
  ironMg: { label: 'Iron', unit: 'mg', group: 'mineral' },
  magnesiumMg: { label: 'Magnesium', unit: 'mg', group: 'mineral' },
  zincMg: { label: 'Zinc', unit: 'mg', group: 'mineral' },
  phosphorusMg: { label: 'Phosphorus', unit: 'mg', group: 'mineral' },
  vitaminAMcg: { label: 'Vitamin A', unit: 'mcg', group: 'vitamin' },
  vitaminCMg: { label: 'Vitamin C', unit: 'mg', group: 'vitamin' },
  vitaminDMcg: { label: 'Vitamin D', unit: 'mcg', group: 'vitamin' },
  vitaminEMg: { label: 'Vitamin E', unit: 'mg', group: 'vitamin' },
  vitaminKMcg: { label: 'Vitamin K', unit: 'mcg', group: 'vitamin' },
  vitaminB1Mg: { label: 'Vitamin B1 (Thiamin)', unit: 'mg', group: 'vitamin' },
  vitaminB2Mg: { label: 'Vitamin B2 (Riboflavin)', unit: 'mg', group: 'vitamin' },
  vitaminB3Mg: { label: 'Vitamin B3 (Niacin)', unit: 'mg', group: 'vitamin' },
  vitaminB6Mg: { label: 'Vitamin B6', unit: 'mg', group: 'vitamin' },
  vitaminB9Mcg: { label: 'Vitamin B9 (Folate)', unit: 'mcg', group: 'vitamin' },
  vitaminB12Mcg: { label: 'Vitamin B12', unit: 'mcg', group: 'vitamin' },
};

export const NUTRIENT_KEYS = Object.keys(NUTRIENT_META) as (keyof MicronutrientValues)[];

export const GROUP_LABELS: Record<NutrientGroup, string> = {
  fat: 'Fat breakdown',
  other: 'Fiber, Sugar & Cholesterol',
  mineral: 'Minerals',
  vitamin: 'Vitamins',
};

export function nutrientKeysByGroup(group: NutrientGroup): (keyof MicronutrientValues)[] {
  return NUTRIENT_KEYS.filter((key) => NUTRIENT_META[key].group === group);
}

export interface EffectiveTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  micros: Required<MicronutrientValues>;
}

export function getEffectiveTargets(
  targets: Targets | null,
  customGoals: CustomGoals | null
): EffectiveTargets {
  return {
    calories: customGoals?.calories ?? targets?.calorieTarget ?? 2000,
    proteinG: customGoals?.proteinG ?? targets?.proteinG ?? 0,
    carbsG: customGoals?.carbsG ?? targets?.carbsG ?? 0,
    fatG: customGoals?.fatG ?? targets?.fatG ?? 0,
    micros: mergeMicros(RDA_DEFAULTS, customGoals?.micros),
  };
}

function mergeMicros(
  base: Required<MicronutrientValues>,
  overrides?: MicronutrientValues
): Required<MicronutrientValues> {
  const result = { ...base };
  if (overrides) {
    for (const [key, value] of Object.entries(overrides)) {
      if (value != null) (result as Record<string, number>)[key] = value;
    }
  }
  return result;
}
