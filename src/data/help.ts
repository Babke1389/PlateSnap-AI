// Help & FAQ articles. Screens link here with /help?topic=<id>.
export interface HelpTopic {
  id: string;
  icon: string;
  title: string;
  body: string[];
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'start',
    icon: 'rocket-launch-outline',
    title: 'Getting started',
    body: [
      'Log what you eat during the day from the Dashboard: tap + for search, barcode, Meal Scan, voice or Describe, or tap a meal on the plate to add to it.',
      'Your calorie budget and macro targets come from your profile and goal. You can change them any time in My Weight Goal & Plan.',
      'Weigh in once a week (or daily if you prefer) so your progress and the Advanced Autopilot can use your real trend.',
    ],
  },
  {
    id: 'budget',
    icon: 'chart-donut',
    title: 'How your calorie budget works',
    body: [
      'First we estimate the calories you burn at rest (BMR) with the Mifflin-St Jeor equation, then multiply it by your activity level to get your maintenance calories.',
      'To lose weight we subtract a daily deficit that matches your weekly goal. About 7,700 kcal equals 1 kg of body fat, so losing 0.5 kg per week needs a deficit of roughly 550 kcal per day. To gain, we add a surplus instead.',
      'Your budget never goes below a safe minimum (1,200 kcal for women, 1,500 kcal for men). Part of the calories you burn with logged exercise is added back to the day: you choose the share in My Plan → Exercise.',
      'The number on the plate is what is left for the selected day: budget + exercise credit − food eaten.',
    ],
  },
  {
    id: 'bmr',
    icon: 'fire',
    title: 'BMR: Basal Metabolic Rate',
    body: [
      'BMR is the energy your body uses at complete rest to keep you alive: breathing, circulation, temperature and cell repair. It is usually 60–70% of the calories you burn in a day.',
      'We use the Mifflin-St Jeor equation: 10 × weight (kg) + 6.25 × height (cm) − 5 × age, then +5 for men or −161 for women.',
      'BMR goes down as you lose weight, which is why your budget is recalculated after weigh-ins.',
    ],
  },
  {
    id: 'bmi',
    icon: 'human',
    title: 'BMI: Body Mass Index',
    body: [
      'BMI is weight in kilograms divided by height in meters squared. For adults: under 18.5 is underweight, 18.5–24.9 is a healthy weight, 25–29.9 is overweight and 30 or more is obesity.',
      'BMI is a quick screening number. It does not know how much of your weight is muscle, so very muscular people can have a high BMI while being healthy. Waist size and how you feel matter too.',
    ],
  },
  {
    id: 'meals',
    icon: 'silverware-fork-knife',
    title: 'Logging meals',
    body: [
      'Each food is logged to a meal: breakfast, lunch, dinner or snacks. The meal is picked from the time of day, and you can change it before logging.',
      'In All Meals you can edit or delete an entry, copy a meal or a whole day to another date, and mark the day as complete when you have logged everything.',
      'Use the date arrows at the top to log for past or future days.',
    ],
  },
  {
    id: 'myFoods',
    icon: 'food-apple-outline',
    title: 'Manage My Foods',
    body: [
      'My Favorites are foods you starred. Frequent Foods and Recent Meals fill in automatically as you log.',
      'Custom Foods are foods you created yourself, for example from a nutrition label. My Meals are groups of foods you eat together, and My Recipes are dishes you cook from ingredients.',
      'Check one or more items and tap Log to add them to the selected day in one go. Swipe left or right to switch lists, and use ⇅ to sort.',
    ],
  },
  {
    id: 'scan',
    icon: 'camera-outline',
    title: 'Meal Scan tips',
    body: [
      'Take the photo from above, in good light, with the whole plate in the picture. Use "Photo & Hint" to add details the camera cannot see, like "cooked in butter" or "half portion".',
      'Always check the recognized foods and portions before logging: AI estimates can be off, especially for sauces, oils and mixed dishes.',
      'Barcode mode looks products up in the Open Food Facts database. Label mode reads a nutrition facts panel into a custom food. Menu mode suggests the best choices from a restaurant menu.',
    ],
  },
  {
    id: 'analysis',
    icon: 'microscope',
    title: 'Daily Analysis',
    body: [
      'Daily Analysis compares the selected day with your calorie budget and macro targets and checks whether your food log is complete.',
      'Health Factors (electrolytes, bone health, energy support, blood health and immune support) score how well the vitamins and minerals in your logged foods cover your daily targets. They only include nutrients we know for the foods you logged.',
    ],
  },
  {
    id: 'exercise',
    icon: 'run',
    title: 'Exercise',
    body: [
      'Cardio calories are estimated with MET values from the Compendium of Physical Activities: calories = MET × body weight (kg) × hours.',
      'Strength workouts are logged as sets of reps and weight so you can follow your progress for every exercise.',
      'A share of exercise calories is added back to your food budget for that day (50% by default). Many trackers overestimate exercise burn, so adding back only part of it keeps your progress on track.',
    ],
  },
  {
    id: 'weight',
    icon: 'scale-bathroom',
    title: 'Weight tracking',
    body: [
      'Weigh yourself at the same time of day, ideally in the morning after the bathroom and before eating. Day-to-day changes of 0.5–1 kg are normal water shifts.',
      'Look at the trend over weeks, not single weigh-ins. Your weekly weigh-in streak counts how many weeks in a row you have weighed in.',
    ],
  },
  {
    id: 'plan',
    icon: 'target',
    title: 'My Weight Goal & Plan',
    body: [
      'Set your goal weight and how fast you want to get there. A rate of 0.25–0.75 kg per week is sustainable for most people.',
      'Advanced Autopilot checks your weight trend once a week and adjusts your budget by up to 150 kcal when your progress is slower or faster than planned.',
      'Calorie cycling lets you eat more on some days of the week and less on others while keeping the same weekly total.',
    ],
  },
  {
    id: 'coach',
    icon: 'creation',
    title: 'AI Coach',
    body: [
      'AI Coach answers nutrition and habit questions using your own data: today\'s food log, your budget, macros, exercise and weight trend.',
      'Free accounts get 3 questions per day; Premium is unlimited. When you ask a question, the question and a short summary of your data are sent to our AI provider to create the answer.',
      'AI Coach can make mistakes and is not a replacement for medical advice. Talk to a doctor or registered dietitian about medical conditions, medications, pregnancy or eating disorders.',
    ],
  },
  {
    id: 'fasting',
    icon: 'timer-sand',
    title: 'Intermittent Fasting',
    body: [
      'Pick a daily schedule such as 16:8 (16 hours fasting, 8 hours eating), start the timer when you finish your last meal and end it when you eat again.',
      'If you forgot to start it, use "Started earlier?" to set the real start time. With fasting notifications on, you get a message when your goal is reached.',
      'Fasting is a way to structure meals, not a requirement. What matters most for weight is your total calories over time.',
    ],
  },
  {
    id: 'community',
    icon: 'account-group-outline',
    title: 'Community guidelines',
    body: [
      'Be kind and supportive. Everyone is at a different point in their journey.',
      'Do not share medical advice as fact, promote products, post spam or share other people\'s private information.',
      'If someone breaks these rules, do not engage. You can remove people from your friends and leave any group at any time.',
    ],
  },
  {
    id: 'sources',
    icon: 'book-open-variant',
    title: 'Sources of information',
    body: [
      'Energy needs: Mifflin MD, St Jeor ST et al. A new predictive equation for resting energy expenditure in healthy individuals. Am J Clin Nutr. 1990.',
      'Nutrient targets: U.S. FDA Daily Values (2020 Nutrition Facts label) and the Dietary Guidelines for Americans 2020–2025.',
      'Food data: USDA FoodData Central for generic foods and Open Food Facts for packaged products.',
      'Exercise: Ainsworth BE et al. Compendium of Physical Activities. BMI categories: World Health Organization.',
    ],
  },
  {
    id: 'privacy',
    icon: 'shield-lock-outline',
    title: 'Your data',
    body: [
      'Your food log, weight and settings are stored on your phone. If you create an account, you can back them up to your account and restore them on another phone.',
      'Photos and text you send to Meal Scan, Describe, voice logging or AI Coach are sent to our AI providers to be analyzed.',
      'You can export your data or delete everything from App Settings → Account & Privacy.',
    ],
  },
];

export function helpTopic(id: string): HelpTopic | undefined {
  return HELP_TOPICS.find((h) => h.id === id);
}
