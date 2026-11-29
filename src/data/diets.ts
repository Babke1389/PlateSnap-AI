import { MacroSplit } from '../lib/types';

export interface Diet {
  id: string;
  name: string;
  subtitle?: string;
  tagline: string;
  colors: string[];
  emojis: string[];
  split: MacroSplit;
  about: string[];
  principles: string[];
  enjoy: string[];
  limit: string[];
  fasting?: boolean;
}

// Diet programs. Choosing one applies its macro split to My Plan.
export const DIETS: Diet[] = [
  {
    id: 'calorie-counting',
    name: 'Premium',
    subtitle: 'Calorie Counting',
    tagline: 'Time-tested and proven.\nNo food is off-limits.',
    colors: ['#5A2A10', '#A8551E', '#3E6B25'],
    emojis: ['🥗', '🍗', '🍊', '🫐'],
    split: { carbsPct: 45, proteinPct: 20, fatPct: 35 },
    about: [
      'Classic calorie counting: eat what you like and stay within your daily calorie budget. It is the most studied way to lose or maintain weight.',
      'Your budget comes from your body, activity and weekly goal, and adjusts as your weight changes.',
    ],
    principles: ['Log everything, including drinks and cooking oil', 'Aim for your budget most days — not perfection', 'Spread protein across meals', 'Weigh in weekly and watch the trend'],
    enjoy: ['All foods in sensible portions', 'Vegetables and fruit at most meals', 'Lean protein', 'Whole grains'],
    limit: ['Sugary drinks', 'Large portions of fried foods', 'Grazing without logging'],
  },
  {
    id: 'high-protein',
    name: 'High-Protein',
    tagline: 'Stay full longer and keep your muscle while you lose fat.',
    colors: ['#2B1A14', '#6E2E22', '#7A1F1F'],
    emojis: ['🍗', '🥚', '🫘', '🌶️'],
    split: { carbsPct: 35, proteinPct: 35, fatPct: 30 },
    about: [
      'Protein is the most filling macronutrient and helps preserve muscle in a calorie deficit.',
      'This plan sets protein to about 35% of calories, with moderate carbs and fat.',
    ],
    principles: ['Include a protein food at every meal', 'Choose lean meats, fish, eggs, dairy and legumes', 'Pair protein with vegetables for volume', 'Strength train 2–3 times a week'],
    enjoy: ['Chicken, turkey, fish', 'Eggs and Greek yogurt', 'Cottage cheese', 'Beans, lentils, tofu'],
    limit: ['Processed meats', 'Sugary snacks', 'Protein bars as meal replacements'],
  },
  {
    id: 'low-carb',
    name: 'Low-Carb',
    tagline: 'Fewer refined carbs, more protein and healthy fats.',
    colors: ['#1F3A2A', '#2E6B45', '#5E8B3A'],
    emojis: ['🥑', '🥩', '🥦', '🧀'],
    split: { carbsPct: 25, proteinPct: 30, fatPct: 45 },
    about: [
      'A moderate low-carb approach: about 25% of calories from carbs, mostly from vegetables, fruit and legumes.',
      'Many people find it easier to control appetite and blood sugar this way.',
    ],
    principles: ['Fill half the plate with non-starchy vegetables', 'Choose whole-food carbs in small portions', 'Use olive oil, nuts and avocado for fat', 'Watch hidden sugars in sauces and drinks'],
    enjoy: ['Vegetables', 'Eggs, fish, poultry', 'Nuts and seeds', 'Berries'],
    limit: ['White bread and pastries', 'Sugary drinks and sweets', 'Large rice and pasta portions'],
  },
  {
    id: 'keto',
    name: 'Keto',
    tagline: 'Very low carb, high fat — for those who like structure.',
    colors: ['#2E2410', '#6B5520', '#8A6A1E'],
    emojis: ['🥓', '🥑', '🧈', '🥚'],
    split: { carbsPct: 5, proteinPct: 20, fatPct: 75 },
    about: [
      'The ketogenic diet keeps carbs very low (usually 20–30 g net per day) so the body burns mostly fat for fuel.',
      'It is restrictive; check with your doctor first, especially if you take medication for diabetes or blood pressure.',
    ],
    principles: ['Keep net carbs under about 25 g a day', 'Get fat mostly from unsaturated sources', 'Eat enough vegetables for fiber', 'Drink plenty of water and get enough salt'],
    enjoy: ['Eggs, meat, fish', 'Leafy greens and low-carb vegetables', 'Avocado, olive oil, nuts', 'Cheese in moderation'],
    limit: ['Bread, rice, pasta, potatoes', 'Fruit except berries', 'Sugar in any form'],
  },
  {
    id: 'mediterranean',
    name: 'Mediterranean',
    tagline: 'Olive oil, vegetables, fish and whole grains — heart healthy and delicious.',
    colors: ['#123B5C', '#2F6F8F', '#C46A2B'],
    emojis: ['🫒', '🐟', '🍅', '🍇'],
    split: { carbsPct: 45, proteinPct: 20, fatPct: 35 },
    about: [
      'Inspired by traditional eating in Greece, Italy and Spain. Strong evidence for heart health and long-term weight control.',
      'Most fat comes from olive oil, nuts and fish; meals are built around plants.',
    ],
    principles: ['Cook with olive oil', 'Eat fish twice a week', 'Vegetables, legumes and whole grains every day', 'Red meat only occasionally'],
    enjoy: ['Olive oil', 'Fish and seafood', 'Beans, lentils, chickpeas', 'Vegetables, fruit, nuts'],
    limit: ['Red and processed meat', 'Sweets', 'Refined grains'],
  },
  {
    id: 'dash',
    name: 'DASH',
    tagline: 'Designed to lower blood pressure.',
    colors: ['#3B1530', '#7A2E5A', '#2E5A7A'],
    emojis: ['🥬', '🍌', '🥛', '🫘'],
    split: { carbsPct: 55, proteinPct: 18, fatPct: 27 },
    about: [
      'Dietary Approaches to Stop Hypertension: rich in vegetables, fruit, low-fat dairy and whole grains, low in sodium and saturated fat.',
      'This plan tracks sodium closely; aim for under 2,300 mg a day, ideally 1,500 mg.',
    ],
    principles: ['4–5 servings each of fruit and vegetables daily', '2–3 servings of low-fat dairy', 'Choose potassium-rich foods', 'Keep sodium low — cook at home more'],
    enjoy: ['Vegetables and fruit', 'Low-fat dairy', 'Whole grains', 'Beans and nuts'],
    limit: ['Salt and salty snacks', 'Processed meats', 'Sugary drinks'],
  },
  {
    id: 'vegetarian',
    name: 'Vegetarian',
    tagline: 'Plant-forward, with eggs and dairy.',
    colors: ['#1E4A1E', '#3F7F3A', '#7BA33A'],
    emojis: ['🥦', '🧀', '🍳', '🫘'],
    split: { carbsPct: 50, proteinPct: 20, fatPct: 30 },
    about: ['No meat or fish; eggs and dairy are included. Plan protein at every meal from legumes, dairy, eggs and soy.'],
    principles: ['Protein at every meal', 'Watch iron and vitamin B12', 'Pair plant iron with vitamin C', 'Choose whole foods over processed meat substitutes'],
    enjoy: ['Legumes and tofu', 'Eggs and dairy', 'Whole grains', 'Nuts and seeds'],
    limit: ['Refined carbs as the main food', 'Fried snacks'],
  },
  {
    id: 'vegan',
    name: 'Vegan',
    tagline: '100% plant-based.',
    colors: ['#16402E', '#2E7A55', '#8BC34A'],
    emojis: ['🥑', '🫘', '🥬', '🍠'],
    split: { carbsPct: 55, proteinPct: 15, fatPct: 30 },
    about: ['No animal foods. Needs planning for protein, vitamin B12, iron, calcium, zinc, iodine and omega-3s.'],
    principles: ['Take a vitamin B12 supplement', 'Legumes or soy at most meals', 'Fortified plant milks for calcium', 'Nuts and seeds daily'],
    enjoy: ['Beans, lentils, tofu, tempeh', 'Whole grains', 'Vegetables and fruit', 'Nuts and seeds'],
    limit: ['Highly processed vegan junk food', 'Sugary drinks'],
  },
  {
    id: 'heart-healthy',
    name: 'Heart Healthy',
    tagline: 'Less saturated fat and sodium, more fiber.',
    colors: ['#4A1020', '#8A2034', '#C2405A'],
    emojis: ['❤️', '🥣', '🐟', '🍎'],
    split: { carbsPct: 50, proteinPct: 20, fatPct: 30 },
    about: ['Based on American Heart Association guidance: keep saturated fat under 6% of calories, limit sodium, and get plenty of fiber.'],
    principles: ['Choose unsaturated fats', 'Oats, beans and fruit for soluble fiber', 'Fish twice a week', 'Limit salt and processed food'],
    enjoy: ['Oats and whole grains', 'Fish', 'Vegetables and fruit', 'Nuts'],
    limit: ['Butter and fatty meat', 'Pastries', 'Salty snacks'],
  },
  {
    id: 'diabetes',
    name: 'Diabetes-Friendly',
    tagline: 'Steady carbs, steady blood sugar.',
    colors: ['#13304A', '#245A85', '#3E8AB8'],
    emojis: ['🩸', '🥗', '🍗', '🫐'],
    split: { carbsPct: 40, proteinPct: 25, fatPct: 35 },
    about: ['Spreads carbohydrates evenly through the day and favors high-fiber, low-glycemic carbs. Not a substitute for advice from your care team.'],
    principles: ['Similar carb amounts at each meal', 'Pair carbs with protein and fat', 'Prefer whole grains and legumes', 'Walk after meals'],
    enjoy: ['Non-starchy vegetables', 'Legumes', 'Lean protein', 'Berries'],
    limit: ['Juice and soda', 'White bread and sweets', 'Large single-meal carb loads'],
  },
  {
    id: 'intermittent-fasting',
    name: 'Intermittent Fasting',
    tagline: 'When you eat matters too.',
    colors: ['#1A1A3A', '#3A2E7A', '#2ED3A0'],
    emojis: ['⏱️', '🍳', '🥗', '🌙'],
    split: { carbsPct: 45, proteinPct: 25, fatPct: 30 },
    fasting: true,
    about: ['Eat within a daily window (for example 8 hours) and fast the rest. Total calories still matter; fasting simply makes the budget easier for some people.'],
    principles: ['Pick a schedule you can keep (12:12, 14:10, 16:8)', 'Break the fast with protein and vegetables', 'Drink water, tea or black coffee while fasting', 'Not for pregnancy or a history of eating disorders'],
    enjoy: ['Balanced meals in your window', 'Water, tea, black coffee while fasting'],
    limit: ['Overeating at the end of a fast', 'Sugary drinks during the fast'],
  },
  {
    id: 'low-fat',
    name: 'Low-Fat',
    tagline: 'Lean proteins, whole grains and plenty of produce.',
    colors: ['#2A3A10', '#5A7A1E', '#C2A33A'],
    emojis: ['🍚', '🥬', '🍎', '🐟'],
    split: { carbsPct: 60, proteinPct: 20, fatPct: 20 },
    about: ['Keeps fat around 20% of calories by choosing lean proteins, low-fat dairy and lots of grains, fruit and vegetables.'],
    principles: ['Grill, bake or steam instead of frying', 'Choose low-fat dairy', 'Measure oils and spreads', 'Fill up on whole grains and produce'],
    enjoy: ['Whole grains', 'Fruit and vegetables', 'Lean protein', 'Low-fat dairy'],
    limit: ['Fried foods', 'Fatty meats', 'Rich sauces and pastries'],
  },
];

export function dietById(id: string): Diet | undefined {
  return DIETS.find((d) => d.id === id);
}
