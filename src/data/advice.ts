export type AdviceCategory = 'weight' | 'nutrition' | 'habits' | 'exercise' | 'feature';

export interface Advice {
  id: string;
  category: AdviceCategory;
  emoji: string;
  bg: string;
  fg: string;
  title: string;
  body: string[];
  action?: { label: string; href: string };
}

// Daily advice library. Cards use a pastel color + emoji instead of photos.
export const ADVICE: Advice[] = [
  {
    id: 'try-advice',
    category: 'feature',
    emoji: '💡',
    bg: '#DDF5C9',
    fg: '#1B2A12',
    title: 'Try Advice in the App',
    body: [
      'Every day you get a few short, practical tips picked for you. Open one when you have a minute: most take less than a minute to read.',
      'Tap the star on any tip to keep it in Favorites. Everything you open is saved in My Advice, so you can find it again later.',
      'You can turn daily advice off in App Settings → Advice & Tips if you prefer a cleaner dashboard.',
    ],
    action: { label: 'Open My Advice', href: '/advice' },
  },
  {
    id: 'red-flags',
    category: 'weight',
    emoji: '🚩',
    bg: '#F4DDE2',
    fg: '#2B1418',
    title: 'Weight-Loss Plan Red Flags',
    body: [
      'Be careful with any plan that promises more than 1 kg of weight loss per week for months, bans whole food groups for no medical reason, or asks you to buy special products to succeed.',
      'Very low calorie budgets (under about 1200 for women or 1500 for men) make it hard to get enough protein, fiber, vitamins and minerals, and they are hard to keep up.',
      'A good plan fits your normal life: foods you like, a pace you can sustain, and room for social meals. Slow and steady usually wins.',
    ],
  },
  {
    id: 'feature-meal-scan',
    category: 'feature',
    emoji: '📸',
    bg: '#8E5CF0',
    fg: '#FFFFFF',
    title: 'Feature: Meal Scan',
    body: [
      'Point your camera at your plate and Meal Scan recognizes the foods and estimates portions, calories, macros and micronutrients.',
      'Use "Photo & Hint" to add a short note (for example "with olive oil" or "half portion") for a more accurate estimate.',
      'Meal Scan also reads barcodes, nutrition labels and restaurant menus. Switch modes at the bottom of the camera screen.',
    ],
    action: { label: 'Open Meal Scan', href: '/scan?mode=meal' },
  },
  {
    id: 'feature-describe',
    category: 'feature',
    emoji: '💬',
    bg: '#CFF4E7',
    fg: '#0F2A22',
    title: 'Feature: Describe Food',
    body: [
      'Type or say what you ate in plain words, like "two eggs, a slice of toast with butter and a coffee with milk".',
      'The AI splits it into separate foods with portions, which you can review before logging.',
    ],
    action: { label: 'Describe a meal', href: '/food-search?tab=describe' },
  },
  {
    id: 'feature-coach',
    category: 'feature',
    emoji: '✨',
    bg: '#D6E6FF',
    fg: '#13203A',
    title: 'Feature: AI Coach',
    body: [
      'AI Coach looks at your plan, recent logs and weight trend and answers questions like "Why am I not losing weight?" or "What should I eat for dinner to hit my protein?"',
      'Tap "My Analysis" for an instant review of today.',
    ],
    action: { label: 'Ask AI Coach', href: '/coach' },
  },
  {
    id: 'protein-breakfast',
    category: 'nutrition',
    emoji: '🍳',
    bg: '#FFE9C7',
    fg: '#2E1E05',
    title: 'Protein at Breakfast',
    body: [
      'A breakfast with 20–30 g of protein keeps many people fuller until lunch and makes evening snacking less likely.',
      'Easy options: Greek yogurt with berries, eggs with whole-grain toast, cottage cheese with fruit, or a protein smoothie.',
      'Spreading protein across meals also helps preserve muscle while you lose weight.',
    ],
  },
  {
    id: 'fiber-fullness',
    category: 'nutrition',
    emoji: '🥦',
    bg: '#D9F2D0',
    fg: '#142811',
    title: 'Fiber: The Fullness Factor',
    body: [
      'Fiber slows digestion and adds volume with few calories. Most adults need 25–38 g a day, but typical intake is far lower.',
      'Add vegetables to two meals a day, choose whole grains, and keep beans, lentils, oats and fruit on hand.',
      'Increase fiber gradually and drink enough water to avoid bloating.',
    ],
  },
  {
    id: 'drink-calories',
    category: 'nutrition',
    emoji: '🥤',
    bg: '#FFD9D2',
    fg: '#2E120D',
    title: 'Hidden Calories in Drinks',
    body: [
      'Juice, soda, sweet coffee drinks and alcohol can add 300–600 calories a day without making you feel full.',
      'Log every drink for a week. Many people find a single swap — like water or unsweetened tea instead of soda — closes most of the gap.',
    ],
  },
  {
    id: 'weigh-in-habits',
    category: 'weight',
    emoji: '⚖️',
    bg: '#E4E1FF',
    fg: '#1A1638',
    title: 'Weigh-in Habits That Work',
    body: [
      'Weigh yourself at the same time, ideally in the morning after the bathroom and before eating or drinking.',
      'Daily weight jumps of 0.5–1.5 kg are normal and mostly water. Watch the weekly trend instead of single numbers.',
      'Weekly weigh-ins keep your Weigh-in Streak going and give your plan the data it needs.',
    ],
    action: { label: 'Log Weigh-in', href: '/weigh-in' },
  },
  {
    id: 'plateaus',
    category: 'weight',
    emoji: '📉',
    bg: '#D7EEF7',
    fg: '#0E2530',
    title: 'Plateaus Are Normal',
    body: [
      'As you lose weight your body needs fewer calories, so the same budget produces slower results over time.',
      'Before cutting calories further, check your logging for a week: weigh portions, log oils and sauces, and count weekend meals.',
      'Adding steps or strength training is often easier to sustain than eating less.',
    ],
  },
  {
    id: 'sleep-appetite',
    category: 'habits',
    emoji: '😴',
    bg: '#DCD8F2',
    fg: '#17142D',
    title: 'Sleep and Appetite',
    body: [
      'Short sleep raises hunger hormones and makes high-calorie foods more tempting the next day.',
      'Aim for 7–9 hours. A consistent bedtime, a dark room and no screens in the last half hour help most people.',
    ],
  },
  {
    id: 'eating-out',
    category: 'habits',
    emoji: '🍽️',
    bg: '#FCE3C8',
    fg: '#2D1A06',
    title: 'Eating Out Smart',
    body: [
      'Look at the menu ahead of time and decide before you arrive. Grilled, baked or steamed dishes are usually lighter than fried or creamy ones.',
      'Ask for sauces and dressings on the side, share a dessert, and box half of a large portion right away.',
      'Use Menu Scan to get estimates for dishes before you order.',
    ],
    action: { label: 'Scan a menu', href: '/scan?mode=menu' },
  },
  {
    id: 'snack-swaps',
    category: 'nutrition',
    emoji: '🍎',
    bg: '#E2F5D5',
    fg: '#17280E',
    title: 'Snack Swaps Under 200 Calories',
    body: [
      'An apple with 1 tbsp peanut butter (190), Greek yogurt (100–150), a boiled egg and a carrot (110), 25 almonds (170), or popcorn — 3 cups air-popped (95).',
      'Plan snacks like meals: decide what and when, instead of grazing.',
    ],
  },
  {
    id: 'sodium-water',
    category: 'nutrition',
    emoji: '🧂',
    bg: '#E6E6E6',
    fg: '#1E1E1E',
    title: 'Sodium and Water Weight',
    body: [
      'A salty restaurant meal can add 1–2 kg of water weight overnight. It disappears in a few days as sodium returns to normal.',
      'Potassium-rich foods (beans, potatoes, bananas, leafy greens, yogurt) help balance sodium.',
    ],
  },
  {
    id: 'strength-training',
    category: 'exercise',
    emoji: '🏋️',
    bg: '#D2F0EA',
    fg: '#0D2722',
    title: 'Strength Training While Dieting',
    body: [
      'Lifting weights 2–3 times a week helps you keep muscle while losing fat, so more of the weight you lose comes from fat.',
      'Combine it with enough protein — about 1.2–1.6 g per kg of body weight — for the best results.',
    ],
    action: { label: 'Log Exercise', href: '/exercise' },
  },
  {
    id: 'mindful-eating',
    category: 'habits',
    emoji: '🧘',
    bg: '#F2E3F5',
    fg: '#28132B',
    title: 'Mindful Eating Basics',
    body: [
      'Eat sitting down, without screens, and put your fork down between bites. It takes about 20 minutes for fullness signals to arrive.',
      'Before seconds, wait ten minutes and drink a glass of water.',
    ],
  },
  {
    id: 'meal-prep',
    category: 'habits',
    emoji: '🥡',
    bg: '#FFF1BF',
    fg: '#2A2205',
    title: 'Meal Prep in 60 Minutes',
    body: [
      'Roast a tray of vegetables, cook a pot of grains, and bake or grill a protein. Mix and match them into bowls all week.',
      'Log a prepared meal once with "Create Meal" and re-log it in one tap.',
    ],
    action: { label: 'Create a Meal', href: '/create-meal' },
  },
  {
    id: 'reading-labels',
    category: 'nutrition',
    emoji: '🏷️',
    bg: '#DFF0FF',
    fg: '#0C2133',
    title: 'Reading Nutrition Labels',
    body: [
      'Start with the serving size: all numbers on the label refer to it, and packages often contain several servings.',
      'Check calories, protein, fiber, added sugar and sodium. The ingredient list is ordered by weight.',
      'Label Scan can read a label for you and create a custom food.',
    ],
    action: { label: 'Scan a label', href: '/scan?mode=label' },
  },
  {
    id: 'alcohol',
    category: 'nutrition',
    emoji: '🍷',
    bg: '#EED6E3',
    fg: '#2B111E',
    title: 'Alcohol and Weight Loss',
    body: [
      'A glass of wine has about 120–150 calories and a pint of beer 180–250, before any snacks that come with it.',
      'Alternate alcoholic drinks with water, choose lighter options, and set a limit before you start.',
    ],
  },
  {
    id: 'hydration',
    category: 'habits',
    emoji: '💧',
    bg: '#D3F3FA',
    fg: '#0A262D',
    title: 'Hydration Myths',
    body: [
      'You don\'t need to force 8 glasses if you\'re not thirsty — water in food, tea and coffee counts too.',
      'Still, a glass of water before meals helps some people eat a little less. Track water from the Dashboard.',
    ],
  },
  {
    id: 'weekends',
    category: 'weight',
    emoji: '🎉',
    bg: '#FFE0EC',
    fg: '#2E0D19',
    title: 'Weekend Overeating',
    body: [
      'Two big weekend days can erase a week of careful eating. Keep logging on weekends, even if you go over budget.',
      'Calorie Cycling in My Plan can move some calories from weekdays to the weekend so you stay on track overall.',
    ],
    action: { label: 'Setup Cycling', href: '/plan?tab=calories' },
  },
  {
    id: 'potassium',
    category: 'nutrition',
    emoji: '🍌',
    bg: '#FFF5C2',
    fg: '#2A2405',
    title: 'Potassium-Rich Foods',
    body: [
      'Potassium supports blood pressure and muscle function. Beans, lentils, potatoes, spinach, avocado, yogurt and bananas are great sources.',
      'Most people get far less than the 4,700 mg target. Check the Nutrients tab in Analysis.',
    ],
  },
  {
    id: 'calcium',
    category: 'nutrition',
    emoji: '🥛',
    bg: '#F0F0F5',
    fg: '#1A1A22',
    title: 'Calcium Without Dairy',
    body: [
      'Fortified plant milks, tofu made with calcium, canned sardines and salmon with bones, almonds and leafy greens all provide calcium.',
      'Vitamin D helps your body absorb it.',
    ],
  },
  {
    id: 'iron',
    category: 'nutrition',
    emoji: '🫘',
    bg: '#F3DDD3',
    fg: '#2B150C',
    title: 'Iron: Getting Enough',
    body: [
      'Red meat, poultry, fish, beans, lentils, tofu and fortified cereals provide iron.',
      'Pair plant iron with vitamin C (peppers, citrus, tomatoes) to absorb more, and avoid tea or coffee right with iron-rich meals.',
    ],
  },
  {
    id: 'steps',
    category: 'exercise',
    emoji: '👟',
    bg: '#DCEFD9',
    fg: '#13250F',
    title: 'Steps Add Up',
    body: [
      'Going from 4,000 to 8,000 steps a day burns roughly 150–250 extra calories for most people.',
      'Short walks after meals also help with blood sugar. Log steps from the Dashboard.',
    ],
  },
];

export function adviceById(id: string): Advice | undefined {
  return ADVICE.find((a) => a.id === id);
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// The day's picks (MyNetDiary order): an intro/feature card, a tip, then —
// after the caller's "Recipe of the Day" — another feature or tip.
// Deterministic per date so the set doesn't reshuffle during the day.
export function dailyAdvice(dateISO: string, seen: Set<string>): Advice[] {
  const features = ADVICE.filter((a) => a.category === 'feature');
  const tips = ADVICE.filter((a) => a.category !== 'feature');
  const h = hash(dateISO);
  const unseen = tips.filter((a) => !seen.has(a.id));
  const pool = unseen.length >= 2 ? unseen : tips;
  const first = seen.has('try-advice') ? features[h % features.length] : features[0];
  const i1 = h % pool.length;
  let i2 = (h >>> 3) % pool.length;
  if (i2 === i1) i2 = (i1 + 1) % pool.length;
  const mealScan = features.find((f) => f.id === 'feature-meal-scan');
  const last = mealScan && mealScan !== first ? mealScan : pool[i2];
  return [first, pool[i1], last];
}
