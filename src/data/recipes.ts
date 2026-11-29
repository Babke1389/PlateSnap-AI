import { MealType, MicronutrientValues } from '../lib/types';
import { dbFood, scaleFood } from './foods';

export type RecipeSection = 'seasonal' | 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface RecipeIngredient {
  food: string; // DB food id
  grams: number;
  label: string; // "2 large eggs"
}

export interface Recipe {
  id: string;
  name: string;
  emoji: string;
  color: string;
  section: RecipeSection;
  servings: number;
  minutes: number;
  vegetarian?: boolean;
  description: string;
  ingredients: RecipeIngredient[];
  steps: string[];
}

export interface RecipeNutrition {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  micros: MicronutrientValues;
}

const i = (food: string, grams: number, label: string): RecipeIngredient => ({ food, grams, label });

export const RECIPES: Recipe[] = [
  // Seasonal
  {
    id: 'beef-goulash', name: 'Beef Goulash', emoji: '🍲', color: '#7A3E1D', section: 'seasonal', servings: 4, minutes: 90,
    description: 'A warming paprika stew with tender beef, peppers and potatoes. Even better the next day.',
    ingredients: [i('steak', 450, '450 g beef, cubed'), i('onion', 220, '2 onions, chopped'), i('bell-pepper', 119, '1 red bell pepper'), i('potato', 346, '2 medium potatoes'), i('tomato-sauce', 125, '1/2 cup tomato sauce'), i('sunflower-oil', 13.6, '1 tbsp oil')],
    steps: ['Brown the onions in oil, add the beef and sear on all sides.', 'Stir in paprika, tomato sauce and 1 liter of water; simmer covered for 1 hour.', 'Add diced pepper and potatoes and cook 25 minutes more until tender.', 'Season with salt and pepper and serve hot.'],
  },
  {
    id: 'sweet-potato-soup', name: 'Roasted Sweet Potato Soup', emoji: '🥣', color: '#C46A2B', section: 'seasonal', servings: 4, minutes: 45, vegetarian: true,
    description: 'Velvety soup of roasted sweet potato and carrot with a splash of cream.',
    ingredients: [i('sweet-potato', 456, '4 medium sweet potatoes'), i('carrot', 122, '2 carrots'), i('onion', 110, '1 onion'), i('olive-oil', 13.5, '1 tbsp olive oil'), i('heavy-cream', 30, '2 tbsp cream')],
    steps: ['Roast cubed sweet potatoes and carrots with oil at 200 °C for 30 minutes.', 'Sauté the onion, add roasted vegetables and 1 liter of broth.', 'Blend until smooth, stir in the cream and season.'],
  },
  {
    id: 'prebranac', name: 'Prebranac (Baked Beans)', emoji: '🫘', color: '#8B4A2B', section: 'seasonal', servings: 4, minutes: 70, vegetarian: true,
    description: 'Classic Serbian baked white beans with slow-cooked onions and paprika.',
    ingredients: [i('white-beans', 716, '4 cups cooked white beans'), i('onion', 330, '3 onions, sliced'), i('sunflower-oil', 27, '2 tbsp oil'), i('tomato-sauce', 62, '1/4 cup tomato sauce'), i('garlic', 6, '2 cloves garlic')],
    steps: ['Cook the onions slowly in oil until soft and golden, about 20 minutes.', 'Add garlic, paprika and tomato sauce; mix with the beans.', 'Bake in a dish at 200 °C for 40 minutes until the top is crisp.'],
  },
  {
    id: 'chicken-corba', name: 'Chicken Čorba', emoji: '🍲', color: '#B8892E', section: 'seasonal', servings: 4, minutes: 50,
    description: 'A creamy chicken and vegetable soup thickened with sour cream and egg.',
    ingredients: [i('chicken-breast', 300, '300 g chicken breast'), i('carrot', 122, '2 carrots'), i('potato', 173, '1 potato'), i('onion', 110, '1 onion'), i('sour-cream', 48, '4 tbsp sour cream'), i('egg', 50, '1 egg')],
    steps: ['Simmer the chicken with chopped vegetables in 1.5 liters of water for 35 minutes.', 'Remove the chicken, shred it and return to the pot.', 'Whisk sour cream with the egg and a ladle of hot soup, then stir it in off the heat.'],
  },
  {
    id: 'apple-crumble', name: 'Apple Oat Crumble', emoji: '🍏', color: '#7E9A3A', section: 'seasonal', servings: 6, minutes: 45, vegetarian: true,
    description: 'Cinnamon apples under a crunchy oat and walnut topping.',
    ingredients: [i('apple', 546, '3 large apples'), i('rolled-oats', 80, '1 cup rolled oats'), i('butter', 28, '2 tbsp butter'), i('honey', 42, '2 tbsp honey'), i('walnuts', 28, '1/4 cup walnuts')],
    steps: ['Slice the apples into a baking dish and sprinkle with cinnamon.', 'Rub oats, butter, honey and chopped walnuts together and scatter over the apples.', 'Bake at 180 °C for 30–35 minutes until golden.'],
  },
  {
    id: 'lighter-moussaka', name: 'Lighter Moussaka', emoji: '🥘', color: '#8C5A2E', section: 'seasonal', servings: 6, minutes: 75,
    description: 'Layers of potato and lean turkey baked under a light egg and milk topping.',
    ingredients: [i('potato', 600, '4 potatoes, sliced'), i('ground-turkey', 340, '340 g ground turkey'), i('onion', 110, '1 onion'), i('egg', 100, '2 eggs'), i('milk-2', 244, '1 cup milk'), i('olive-oil', 13.5, '1 tbsp olive oil')],
    steps: ['Brown the onion and turkey in oil; season with paprika, salt and pepper.', 'Layer potatoes and meat in a baking dish, finishing with potatoes.', 'Add a little water and bake covered at 200 °C for 40 minutes.', 'Pour beaten eggs with milk over the top and bake 15 minutes uncovered.'],
  },

  // Breakfast
  {
    id: 'spinach-feta-omelet', name: 'Spinach & Feta Omelet', emoji: '🍳', color: '#E3B23C', section: 'breakfast', servings: 1, minutes: 10, vegetarian: true,
    description: 'A fluffy two-egg omelet filled with spinach, tomato and feta.',
    ingredients: [i('egg', 100, '2 large eggs'), i('spinach', 30, '1 cup spinach'), i('feta', 28, '1 oz feta'), i('tomato', 60, '1/2 tomato'), i('olive-oil', 4.5, '1 tsp olive oil')],
    steps: ['Wilt the spinach in oil over medium heat.', 'Pour in beaten eggs and cook until almost set.', 'Add tomato and feta, fold and serve.'],
  },
  {
    id: 'berry-overnight-oats', name: 'Berry Overnight Oats', emoji: '🥣', color: '#7C5BA8', section: 'breakfast', servings: 1, minutes: 5, vegetarian: true,
    description: 'Creamy oats soaked overnight with yogurt, chia and blueberries.',
    ingredients: [i('rolled-oats', 40, '1/2 cup rolled oats'), i('milk-2', 120, '1/2 cup milk'), i('greek-yogurt', 85, '1/3 cup Greek yogurt'), i('blueberries', 74, '1/2 cup blueberries'), i('chia-seeds', 12, '1 tbsp chia seeds'), i('honey', 7, '1 tsp honey')],
    steps: ['Mix oats, milk, yogurt, chia and honey in a jar.', 'Top with blueberries, cover and refrigerate overnight.'],
  },
  {
    id: 'avocado-egg-toast', name: 'Avocado Toast with Egg', emoji: '🥑', color: '#5E8B3A', section: 'breakfast', servings: 1, minutes: 10, vegetarian: true,
    description: 'Whole-grain toast with smashed avocado, tomato and a boiled egg.',
    ingredients: [i('whole-wheat-bread', 64, '2 slices whole wheat bread'), i('avocado', 75, '1/2 avocado'), i('egg', 50, '1 large egg'), i('tomato', 60, '1/2 tomato')],
    steps: ['Toast the bread and spread with mashed avocado.', 'Top with sliced tomato and egg; season with salt, pepper and chili flakes.'],
  },
  {
    id: 'yogurt-parfait', name: 'Greek Yogurt Parfait', emoji: '🍓', color: '#C2405A', section: 'breakfast', servings: 1, minutes: 5, vegetarian: true,
    description: 'Layers of protein-rich yogurt, crunchy granola and strawberries.',
    ingredients: [i('greek-yogurt', 170, '1 container Greek yogurt'), i('granola', 30, '1/4 cup granola'), i('strawberries', 76, '1/2 cup strawberries'), i('honey', 7, '1 tsp honey')],
    steps: ['Layer yogurt, strawberries and granola in a glass.', 'Drizzle with honey and serve.'],
  },
  {
    id: 'banana-oat-pancakes', name: 'Banana Oat Pancakes', emoji: '🥞', color: '#D19A3B', section: 'breakfast', servings: 2, minutes: 20, vegetarian: true,
    description: 'Flour-free pancakes made with banana, eggs and oats.',
    ingredients: [i('banana', 118, '1 ripe banana'), i('egg', 100, '2 eggs'), i('rolled-oats', 40, '1/2 cup oats'), i('milk-2', 60, '1/4 cup milk'), i('butter', 5, '1 tsp butter'), i('blueberries', 74, '1/2 cup blueberries')],
    steps: ['Blend banana, eggs, oats and milk into a batter.', 'Cook small pancakes in a buttered pan, 2 minutes per side.', 'Serve topped with blueberries.'],
  },
  {
    id: 'pb-protein-smoothie', name: 'Peanut Butter Protein Smoothie', emoji: '🥤', color: '#8A5A3C', section: 'breakfast', servings: 1, minutes: 5, vegetarian: true,
    description: 'A thick, filling shake with 30 g of protein.',
    ingredients: [i('whey-protein', 30, '1 scoop protein powder'), i('banana', 118, '1 banana'), i('peanut-butter', 16, '1 tbsp peanut butter'), i('almond-milk', 240, '1 cup almond milk')],
    steps: ['Blend everything with a handful of ice until smooth.'],
  },
  {
    id: 'cottage-fruit-bowl', name: 'Cottage Cheese & Fruit Bowl', emoji: '🍑', color: '#E07B4F', section: 'breakfast', servings: 1, minutes: 5, vegetarian: true,
    description: 'High-protein cottage cheese with juicy peach, walnuts and honey.',
    ingredients: [i('cottage-cheese', 170, '3/4 cup cottage cheese'), i('peach', 150, '1 peach'), i('walnuts', 14, '2 tbsp walnuts'), i('honey', 7, '1 tsp honey')],
    steps: ['Top cottage cheese with sliced peach and walnuts.', 'Drizzle with honey.'],
  },
  {
    id: 'eggs-kajmak-ajvar', name: 'Eggs with Kajmak & Ajvar', emoji: '🍳', color: '#B5452E', section: 'breakfast', servings: 1, minutes: 10, vegetarian: true,
    description: 'A Serbian-style breakfast plate: fried eggs, kajmak, ajvar and fresh bread.',
    ingredients: [i('egg-fried', 92, '2 fried eggs'), i('kajmak', 20, '1 tbsp kajmak'), i('ajvar', 30, '2 tbsp ajvar'), i('bread-roll', 57, '1 bread roll'), i('cucumber', 52, '1/2 cup cucumber')],
    steps: ['Fry the eggs to your liking.', 'Serve with kajmak, ajvar, bread and cucumber.'],
  },

  // Lunch
  {
    id: 'chicken-quinoa-bowl', name: 'Chicken Quinoa Power Bowl', emoji: '🥗', color: '#3E7D5A', section: 'lunch', servings: 2, minutes: 25,
    description: 'Grilled chicken over quinoa with chickpeas, spinach and peppers in lemon dressing.',
    ingredients: [i('chicken-breast', 240, '240 g chicken breast'), i('quinoa', 370, '2 cups cooked quinoa'), i('spinach', 60, '2 cups spinach'), i('bell-pepper', 119, '1 bell pepper'), i('chickpeas', 82, '1/2 cup chickpeas'), i('olive-oil', 13.5, '1 tbsp olive oil'), i('lemon-juice', 15, '1 tbsp lemon juice')],
    steps: ['Grill the seasoned chicken and slice it.', 'Divide quinoa, spinach, peppers and chickpeas into two bowls.', 'Top with chicken and drizzle with olive oil and lemon.'],
  },
  {
    id: 'turkey-hummus-wrap', name: 'Turkey Hummus Wrap', emoji: '🌯', color: '#A0662F', section: 'lunch', servings: 1, minutes: 5,
    description: 'A quick wrap with turkey, hummus and crunchy vegetables.',
    ingredients: [i('tortilla', 45, '1 flour tortilla'), i('turkey-deli', 56, '2 slices turkey'), i('hummus', 30, '2 tbsp hummus'), i('spinach', 30, '1 cup spinach'), i('tomato', 60, '1/2 tomato'), i('cucumber', 52, '1/2 cup cucumber')],
    steps: ['Spread hummus over the tortilla.', 'Layer turkey and vegetables, roll up tightly and slice in half.'],
  },
  {
    id: 'med-tuna-salad', name: 'Mediterranean Tuna Salad', emoji: '🐟', color: '#2F6F8F', section: 'lunch', servings: 2, minutes: 10,
    description: 'Tuna and chickpeas with cucumber, tomato, red onion and feta.',
    ingredients: [i('tuna-canned', 142, '1 can tuna, drained'), i('chickpeas', 82, '1/2 cup chickpeas'), i('cucumber', 104, '1 cup cucumber'), i('tomato', 123, '1 tomato'), i('onion', 40, '1/4 red onion'), i('feta', 28, '1 oz feta'), i('olive-oil', 13.5, '1 tbsp olive oil'), i('lemon-juice', 15, '1 tbsp lemon juice')],
    steps: ['Chop the vegetables and combine with tuna and chickpeas.', 'Dress with oil and lemon, top with crumbled feta.'],
  },
  {
    id: 'hearty-lentil-soup', name: 'Hearty Lentil Soup', emoji: '🥣', color: '#8D5B2E', section: 'lunch', servings: 4, minutes: 40, vegetarian: true,
    description: 'Lentils simmered with carrots, tomatoes and spinach — high in fiber and iron.',
    ingredients: [i('lentils', 396, '2 cups cooked lentils'), i('carrot', 122, '2 carrots'), i('onion', 110, '1 onion'), i('tomato', 246, '2 tomatoes'), i('olive-oil', 13.5, '1 tbsp olive oil'), i('garlic', 6, '2 cloves garlic'), i('spinach', 60, '2 cups spinach')],
    steps: ['Sauté onion, carrot and garlic in oil for 5 minutes.', 'Add tomatoes, lentils and 1 liter of broth; simmer 20 minutes.', 'Stir in spinach until wilted and season.'],
  },
  {
    id: 'caprese-sandwich', name: 'Caprese Sandwich', emoji: '🥪', color: '#B33A3A', section: 'lunch', servings: 1, minutes: 5, vegetarian: true,
    description: 'Fresh mozzarella, tomato and pesto on a crusty roll.',
    ingredients: [i('bread-roll', 57, '1 bread roll'), i('mozzarella', 56, '2 oz mozzarella'), i('tomato', 90, '3/4 tomato'), i('pesto', 16, '1 tbsp pesto')],
    steps: ['Spread pesto on the roll.', 'Layer sliced mozzarella and tomato, season and close.'],
  },
  {
    id: 'lighter-caesar', name: 'Lighter Chicken Caesar', emoji: '🥗', color: '#6A8E3F', section: 'lunch', servings: 1, minutes: 15,
    description: 'Crisp greens and chicken with a yogurt-parmesan Caesar dressing.',
    ingredients: [i('chicken-breast', 120, '120 g chicken breast'), i('green-salad', 150, '1 bowl salad greens'), i('parmesan', 10, '2 tbsp parmesan'), i('white-bread', 25, '1 slice bread, as croutons'), i('greek-yogurt', 40, '3 tbsp Greek yogurt'), i('lemon-juice', 10, '2 tsp lemon juice'), i('olive-oil', 4.5, '1 tsp olive oil')],
    steps: ['Grill the chicken; toast the bread cubes into croutons.', 'Whisk yogurt, lemon, oil and half the parmesan into a dressing.', 'Toss greens with dressing and top with chicken, croutons and remaining parmesan.'],
  },
  {
    id: 'burrito-bowl', name: 'Black Bean Burrito Bowl', emoji: '🌯', color: '#4A3A2A', section: 'lunch', servings: 2, minutes: 15, vegetarian: true,
    description: 'Brown rice, black beans, corn, salsa and avocado.',
    ingredients: [i('brown-rice', 195, '1 cup cooked brown rice'), i('black-beans', 172, '1 cup black beans'), i('corn', 145, '1 cup corn'), i('salsa', 64, '4 tbsp salsa'), i('avocado', 75, '1/2 avocado'), i('cheddar', 28, '1 oz cheddar')],
    steps: ['Warm the rice, beans and corn.', 'Divide into bowls and top with salsa, avocado and cheese.'],
  },
  {
    id: 'chicken-shopska-plate', name: 'Grilled Chicken Shopska Plate', emoji: '🍗', color: '#3F7F3A', section: 'lunch', servings: 1, minutes: 20,
    description: 'Juicy grilled chicken with a big shopska salad and warm pita.',
    ingredients: [i('chicken-breast', 150, '150 g chicken breast'), i('shopska-salad', 250, '1 bowl shopska salad'), i('pita', 60, '1 pita')],
    steps: ['Season and grill the chicken for 6 minutes per side.', 'Serve with shopska salad and warm pita.'],
  },

  // Dinner
  {
    id: 'lemon-garlic-salmon', name: 'Lemon Garlic Salmon with Broccoli', emoji: '🍣', color: '#D2693C', section: 'dinner', servings: 2, minutes: 25,
    description: 'Oven-baked salmon with garlic, lemon and broccoli over brown rice — rich in omega-3s and vitamin D.',
    ingredients: [i('salmon', 308, '2 salmon fillets'), i('broccoli', 312, '2 cups broccoli'), i('olive-oil', 13.5, '1 tbsp olive oil'), i('lemon-juice', 30, '2 tbsp lemon juice'), i('garlic', 6, '2 cloves garlic'), i('brown-rice', 195, '1 cup cooked brown rice')],
    steps: ['Place salmon and broccoli on a tray; drizzle with oil, lemon and garlic.', 'Bake at 200 °C for 15 minutes.', 'Serve with brown rice.'],
  },
  {
    id: 'turkey-bean-chili', name: 'Turkey Bean Chili', emoji: '🌶️', color: '#9B2D20', section: 'dinner', servings: 4, minutes: 40,
    description: 'A hearty chili with lean turkey, kidney beans, peppers and corn.',
    ingredients: [i('ground-turkey', 340, '340 g ground turkey'), i('kidney-beans', 354, '2 cups kidney beans'), i('tomato-sauce', 250, '1 cup tomato sauce'), i('onion', 110, '1 onion'), i('bell-pepper', 119, '1 bell pepper'), i('corn', 145, '1 cup corn'), i('olive-oil', 13.5, '1 tbsp olive oil')],
    steps: ['Brown the turkey with onion and pepper in oil.', 'Add chili powder, cumin, tomato sauce, beans and corn.', 'Simmer 25 minutes, stirring occasionally.'],
  },
  {
    id: 'chicken-stir-fry', name: 'Chicken & Vegetable Stir-Fry', emoji: '🥢', color: '#C2762E', section: 'dinner', servings: 3, minutes: 25,
    description: 'Quick wok-fried chicken with crisp vegetables and soy sauce over rice.',
    ingredients: [i('chicken-breast', 340, '340 g chicken breast'), i('broccoli', 156, '1 cup broccoli'), i('bell-pepper', 119, '1 bell pepper'), i('carrot', 61, '1 carrot'), i('soy-sauce', 32, '2 tbsp soy sauce'), i('sunflower-oil', 13.6, '1 tbsp oil'), i('white-rice', 316, '2 cups cooked rice')],
    steps: ['Stir-fry sliced chicken in hot oil until golden; remove.', 'Stir-fry the vegetables for 4 minutes.', 'Return the chicken, add soy sauce and serve over rice.'],
  },
  {
    id: 'turkey-bolognese', name: 'Spaghetti with Turkey Bolognese', emoji: '🍝', color: '#A33B2A', section: 'dinner', servings: 3, minutes: 35,
    description: 'A lighter bolognese made with lean turkey and lots of tomato.',
    ingredients: [i('pasta', 420, '3 cups cooked spaghetti'), i('ground-turkey', 255, '255 g ground turkey'), i('tomato-sauce', 250, '1 cup tomato sauce'), i('onion', 110, '1 onion'), i('garlic', 6, '2 cloves garlic'), i('parmesan', 15, '3 tbsp parmesan'), i('olive-oil', 13.5, '1 tbsp olive oil')],
    steps: ['Cook onion and garlic in oil, add turkey and brown.', 'Add tomato sauce and simmer 15 minutes.', 'Toss with spaghetti and top with parmesan.'],
  },
  {
    id: 'herb-baked-cod', name: 'Herb Baked Cod with Potatoes', emoji: '🐟', color: '#3E6E8E', section: 'dinner', servings: 2, minutes: 35,
    description: 'Flaky cod with roasted potatoes and green beans.',
    ingredients: [i('cod', 360, '2 cod fillets'), i('potato', 346, '2 medium potatoes'), i('olive-oil', 13.5, '1 tbsp olive oil'), i('lemon-juice', 15, '1 tbsp lemon juice'), i('green-beans', 250, '2 cups green beans')],
    steps: ['Roast potato wedges with half the oil at 210 °C for 20 minutes.', 'Add cod and green beans, drizzle with oil, lemon and herbs.', 'Bake 12 minutes more.'],
  },
  {
    id: 'stuffed-peppers', name: 'Stuffed Peppers (Punjene paprike)', emoji: '🫑', color: '#B2402E', section: 'dinner', servings: 4, minutes: 60,
    description: 'Peppers filled with beef and rice, baked in tomato sauce.',
    ingredients: [i('bell-pepper', 476, '4 bell peppers'), i('ground-beef', 255, '255 g ground beef'), i('white-rice', 158, '1 cup cooked rice'), i('onion', 110, '1 onion'), i('tomato-sauce', 250, '1 cup tomato sauce'), i('sour-cream', 48, '4 tbsp sour cream')],
    steps: ['Mix beef, rice, chopped onion and seasoning.', 'Fill hollowed peppers and set in a pot with the tomato sauce and a cup of water.', 'Simmer covered for 45 minutes; serve with sour cream.'],
  },
  {
    id: 'chickpea-curry', name: 'Chickpea Spinach Curry', emoji: '🍛', color: '#C78A1E', section: 'dinner', servings: 3, minutes: 30, vegetarian: true,
    description: 'A fragrant tomato curry with chickpeas and spinach over rice.',
    ingredients: [i('chickpeas', 328, '2 cups chickpeas'), i('spinach', 90, '3 cups spinach'), i('tomato-sauce', 250, '1 cup tomato sauce'), i('onion', 110, '1 onion'), i('coconut-oil', 13.6, '1 tbsp coconut oil'), i('garlic', 6, '2 cloves garlic'), i('white-rice', 316, '2 cups cooked rice')],
    steps: ['Sauté onion and garlic in oil with curry powder.', 'Add tomato sauce and chickpeas; simmer 15 minutes.', 'Stir in spinach and serve over rice.'],
  },
  {
    id: 'steak-sweet-potato', name: 'Steak with Sweet Potato & Salad', emoji: '🥩', color: '#6E2E22', section: 'dinner', servings: 2, minutes: 30,
    description: 'Grilled steak with baked sweet potatoes and a crisp green salad.',
    ingredients: [i('steak', 200, '200 g sirloin steak'), i('sweet-potato', 228, '2 sweet potatoes'), i('green-salad', 150, '1 bowl greens'), i('olive-oil', 13.5, '1 tbsp olive oil'), i('vinaigrette', 32, '2 tbsp vinaigrette')],
    steps: ['Bake sweet potatoes at 200 °C for 30 minutes.', 'Grill the steak 3–4 minutes per side and rest 5 minutes.', 'Serve sliced with potatoes and dressed greens.'],
  },

  // Snack
  {
    id: 'hummus-veggies', name: 'Hummus & Veggie Sticks', emoji: '🥕', color: '#D9822B', section: 'snack', servings: 1, minutes: 5, vegetarian: true,
    description: 'Crunchy vegetables with creamy hummus.',
    ingredients: [i('hummus', 62, '1/4 cup hummus'), i('carrot', 61, '1 carrot'), i('cucumber', 104, '1 cup cucumber'), i('bell-pepper', 60, '1/2 bell pepper')],
    steps: ['Cut vegetables into sticks and serve with hummus.'],
  },
  {
    id: 'apple-peanut-butter', name: 'Apple with Peanut Butter', emoji: '🍎', color: '#C0392B', section: 'snack', servings: 1, minutes: 2, vegetarian: true,
    description: 'A classic sweet-salty snack with fiber and healthy fat.',
    ingredients: [i('apple', 182, '1 medium apple'), i('peanut-butter', 16, '1 tbsp peanut butter')],
    steps: ['Slice the apple and dip in peanut butter.'],
  },
  {
    id: 'energy-bites', name: 'No-Bake Energy Bites', emoji: '🍪', color: '#7A5230', section: 'snack', servings: 8, minutes: 15, vegetarian: true,
    description: 'Oat, peanut butter and dark chocolate bites — perfect pre-workout.',
    ingredients: [i('rolled-oats', 80, '1 cup oats'), i('peanut-butter', 64, '4 tbsp peanut butter'), i('honey', 42, '2 tbsp honey'), i('dark-chocolate', 28, '1 oz dark chocolate, chopped'), i('flaxseed', 14, '2 tbsp ground flaxseed')],
    steps: ['Mix everything in a bowl.', 'Chill 20 minutes, then roll into 16 balls (2 per serving).'],
  },
  {
    id: 'trail-mix', name: 'Homemade Trail Mix', emoji: '🥜', color: '#8E6B3E', section: 'snack', servings: 4, minutes: 5, vegetarian: true,
    description: 'Nuts, seeds, raisins and a little dark chocolate.',
    ingredients: [i('almonds', 28, '1 oz almonds'), i('walnuts', 28, '1 oz walnuts'), i('raisins', 43, '1 small box raisins'), i('dark-chocolate', 20, '2 squares dark chocolate'), i('pumpkin-seeds', 28, '1 oz pumpkin seeds')],
    steps: ['Mix and portion into 4 small bags.'],
  },
  {
    id: 'yogurt-bark', name: 'Frozen Yogurt Berry Bark', emoji: '🍧', color: '#B23A6E', section: 'snack', servings: 6, minutes: 10, vegetarian: true,
    description: 'Frozen Greek yogurt studded with berries — a cool, high-protein treat.',
    ingredients: [i('greek-yogurt', 340, '2 containers Greek yogurt'), i('strawberries', 152, '1 cup strawberries'), i('blueberries', 74, '1/2 cup blueberries'), i('honey', 21, '1 tbsp honey')],
    steps: ['Spread yogurt mixed with honey on a lined tray.', 'Scatter berries on top and freeze 3 hours; break into pieces.'],
  },
  {
    id: 'cucumber-feta-bites', name: 'Cucumber Feta Bites', emoji: '🥒', color: '#4E8A4A', section: 'snack', servings: 2, minutes: 10, vegetarian: true,
    description: 'Cool cucumber rounds topped with feta and tomato.',
    ingredients: [i('cucumber', 201, '1 cucumber'), i('feta', 56, '2 oz feta'), i('tomato', 60, '1/2 tomato'), i('olive-oil', 4.5, '1 tsp olive oil')],
    steps: ['Slice the cucumber into thick rounds.', 'Top with crumbled feta, diced tomato and a drizzle of oil.'],
  },
  {
    id: 'sea-salt-edamame', name: 'Sea Salt Edamame', emoji: '🫛', color: '#5C8F3C', section: 'snack', servings: 1, minutes: 5, vegetarian: true,
    description: 'Steamed edamame with flaky salt — 12 g of plant protein.',
    ingredients: [i('edamame', 155, '1 cup edamame')],
    steps: ['Steam or microwave the edamame and sprinkle with sea salt.'],
  },
  {
    id: 'banana-nice-cream', name: 'Banana "Nice" Cream', emoji: '🍨', color: '#D4A72C', section: 'snack', servings: 2, minutes: 5, vegetarian: true,
    description: 'Frozen bananas blended into soft-serve, topped with dark chocolate.',
    ingredients: [i('banana', 236, '2 frozen bananas'), i('almond-milk', 60, '1/4 cup almond milk'), i('dark-chocolate', 14, '1 square dark chocolate, grated')],
    steps: ['Blend frozen banana with almond milk until creamy.', 'Top with grated chocolate and serve immediately.'],
  },
];

const BY_ID = new Map(RECIPES.map((r) => [r.id, r]));

export function recipeById(id: string): Recipe | undefined {
  return BY_ID.get(id);
}

const cache = new Map<string, RecipeNutrition>();

// Nutrition for one serving, summed from the ingredients.
export function recipeNutrition(r: Recipe): RecipeNutrition {
  const hit = cache.get(r.id);
  if (hit) return hit;
  const total: RecipeNutrition = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, micros: {} };
  for (const ing of r.ingredients) {
    const food = dbFood(ing.food);
    if (!food) continue;
    const n = scaleFood(food, { label: 'g', grams: ing.grams }, 1);
    total.calories += n.calories;
    total.proteinG += n.proteinG;
    total.carbsG += n.carbsG;
    total.fatG += n.fatG;
    for (const [k, v] of Object.entries(n.micros)) {
      (total.micros as Record<string, number>)[k] = ((total.micros as Record<string, number>)[k] ?? 0) + (v as number);
    }
  }
  const per = (v: number) => Math.round((v / r.servings) * 10) / 10;
  const micros: MicronutrientValues = {};
  for (const [k, v] of Object.entries(total.micros)) (micros as Record<string, number>)[k] = per(v as number);
  const out = {
    calories: Math.round(total.calories / r.servings),
    proteinG: per(total.proteinG),
    carbsG: per(total.carbsG),
    fatG: per(total.fatG),
    micros,
  };
  cache.set(r.id, out);
  return out;
}

export type RecipeTag = 'highProtein' | 'lowCarb' | 'highFiber' | 'lowCalorie' | 'vegetarian' | 'quick' | 'heartHealthy';

export function recipeTags(r: Recipe): RecipeTag[] {
  const n = recipeNutrition(r);
  const kcal = Math.max(n.calories, 1);
  const tags: RecipeTag[] = [];
  if ((n.proteinG * 4) / kcal >= 0.3) tags.push('highProtein');
  if ((n.carbsG * 4) / kcal < 0.2) tags.push('lowCarb');
  if ((n.micros.fiberG ?? 0) >= 6) tags.push('highFiber');
  if (kcal < (r.section === 'snack' ? 150 : 350)) tags.push('lowCalorie');
  if (r.vegetarian) tags.push('vegetarian');
  if (r.minutes <= 15) tags.push('quick');
  if ((n.micros.saturatedFatG ?? 0) < 4 && (n.micros.sodiumMg ?? 0) < 600) tags.push('heartHealthy');
  return tags;
}

export const TAG_COLORS: Record<RecipeTag, string> = {
  highProtein: '#A06CF5',
  lowCarb: '#2ED3A0',
  highFiber: '#3FCF5B',
  lowCalorie: '#6BB6DB',
  vegetarian: '#7BC67E',
  quick: '#F5C242',
  heartHealthy: '#E8467C',
};

export function sectionForMeal(meal: MealType): RecipeSection {
  return meal;
}

export function currentSeason(date = new Date()): 'winter' | 'spring' | 'summer' | 'fall' {
  const m = date.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'fall';
}

export function recipeOfTheDay(dateISO: string): Recipe {
  let h = 0;
  for (const c of dateISO) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return RECIPES[h % RECIPES.length];
}

// ---- Allergen / diet labels ---------------------------------------------------

const GROUPS: Record<string, string[]> = {
  seafood: ['salmon', 'tuna-canned', 'shrimp', 'cod', 'tilapia', 'sardines', 'trout', 'fish-sticks', 'mackerel'],
  dairy: ['milk-2', 'milk-whole', 'milk-skim', 'greek-yogurt', 'yogurt', 'fruit-yogurt', 'kefir', 'cheddar', 'mozzarella', 'feta', 'parmesan', 'cottage-cheese', 'cream-cheese', 'gouda', 'swiss', 'kajmak', 'butter', 'heavy-cream', 'sour-cream', 'whey-protein', 'gibanica', 'burek-cheese'],
  egg: ['egg', 'egg-fried', 'scrambled-eggs', 'omelet', 'egg-white', 'pancakes', 'gibanica'],
  wheat: ['white-bread', 'whole-wheat-bread', 'rye-bread', 'bagel', 'tortilla', 'pita', 'croissant', 'bread-roll', 'burger-bun', 'crackers', 'pasta', 'ww-pasta', 'couscous', 'flour', 'pancakes', 'burek-cheese', 'burek-meat', 'gibanica', 'granola', 'muesli', 'rolled-oats', 'oatmeal', 'soy-sauce'],
  peanut: ['peanuts', 'peanut-butter'],
  treeNut: ['almonds', 'walnuts', 'cashews', 'pistachios', 'hazelnuts', 'pesto'],
  soy: ['tofu', 'edamame', 'soy-milk', 'soy-sauce'],
  sesame: ['hummus'],
  beef: ['ground-beef', 'steak', 'cevapi', 'pljeskavica', 'goulash'],
  pork: ['bacon', 'ham', 'sausage', 'pork-chop', 'salami', 'prosciutto', 'lard', 'hot-dog'],
  poultry: ['chicken-breast', 'chicken-thigh', 'chicken-drumstick', 'chicken-wings', 'turkey-breast', 'turkey-deli', 'rotisserie-chicken', 'chicken-nuggets', 'ground-turkey'],
};

export const CONTAINS_LABEL: Record<string, string> = {
  seafood: 'Seafood',
  dairy: 'Dairy',
  egg: 'Egg',
  wheat: 'Wheat',
  peanut: 'Peanuts',
  treeNut: 'Tree Nuts',
  soy: 'Soy',
  sesame: 'Sesame',
  beef: 'Beef',
  pork: 'Pork',
  poultry: 'Poultry',
};

export const FREE_LABEL: Record<string, string> = {
  seafood: 'Seafood-Free',
  dairy: 'Dairy-Free',
  egg: 'Egg-Free',
  wheat: 'Wheat-Free',
  peanut: 'Peanut-Free',
  treeNut: 'Tree Nut-Free',
  soy: 'Soy-Free',
  sesame: 'Sesame Seed-Free',
  beef: 'Beef-Free',
  pork: 'Pork-Free',
  poultry: 'Poultry-Free',
};

export const DIET_TAG_LABEL: Record<RecipeTag | 'glutenFree', string> = {
  glutenFree: 'Gluten-Free',
  highProtein: 'High-Protein',
  lowCarb: 'Low-Carb',
  highFiber: 'High-Fiber',
  lowCalorie: 'Low-Calorie',
  vegetarian: 'Vegetarian',
  quick: 'Quick',
  heartHealthy: 'Heart-Healthy',
};

export function recipeLabels(r: Recipe): { contains: string[]; free: string[]; diet: (RecipeTag | 'glutenFree')[] } {
  const ids = new Set(r.ingredients.map((i) => i.food));
  const contains: string[] = [];
  const free: string[] = [];
  for (const [g, list] of Object.entries(GROUPS)) {
    if (list.some((x) => ids.has(x))) contains.push(g);
    else free.push(g);
  }
  const diet: (RecipeTag | 'glutenFree')[] = [];
  if (!contains.includes('wheat')) diet.push('glutenFree');
  diet.push(...recipeTags(r));
  return { contains, free, diet };
}
