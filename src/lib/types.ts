export type Sex = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'veryActive';

export type GoalDirection = 'lose' | 'maintain' | 'gain';

export type UnitSystem = 'metric' | 'imperial';

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goalWeightKg: number;
  activityLevel: ActivityLevel;
  units: UnitSystem;
  createdAt: string;
  name?: string;
  // When set, age is derived from it instead of the stored `age`.
  dateOfBirth?: string;
}

export interface Targets {
  bmr: number;
  tdee: number;
  calorieTarget: number;
  goalDirection: GoalDirection;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

// All optional: an absent key means "no data / not overridden" — meaningfully
// different from 0 — used for per-food micros, RDA defaults, and manual goal
// overrides alike.
export interface MicronutrientValues {
  saturatedFatG?: number;
  transFatG?: number;
  polyunsaturatedFatG?: number;
  monounsaturatedFatG?: number;
  fiberG?: number;
  sugarG?: number;
  cholesterolMg?: number;
  sodiumMg?: number;
  potassiumMg?: number;
  calciumMg?: number;
  ironMg?: number;
  magnesiumMg?: number;
  zincMg?: number;
  phosphorusMg?: number;
  vitaminAMcg?: number;
  vitaminCMg?: number;
  vitaminDMcg?: number;
  vitaminEMg?: number;
  vitaminKMcg?: number;
  vitaminB1Mg?: number;
  vitaminB2Mg?: number;
  vitaminB3Mg?: number;
  vitaminB6Mg?: number;
  vitaminB9Mcg?: number;
  vitaminB12Mcg?: number;
}

export type MicroKey = keyof MicronutrientValues;

export interface CustomGoals {
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  micros?: MicronutrientValues;
}

export type MealSource =
  | 'text'
  | 'photo'
  | 'manual'
  | 'barcode'
  | 'search'
  | 'recipe'
  | 'quick'
  | 'voice'
  | 'label'
  | 'menu'
  | 'custom'
  | 'meal'
  | 'planner';

// One logged food entry. Nutrition is stored already multiplied by `servings`
// so day totals are a plain sum.
export interface Meal {
  id: string;
  dateISO: string; // yyyy-mm-dd
  createdAt: string;
  source: MealSource;
  description: string;
  brand?: string;
  foodId?: string;
  servings?: number;
  servingLabel?: string;
  // Weight of one `servingLabel`, so an entry can be re-edited in grams.
  servingGrams?: number;
  emoji?: string;
  photoUri?: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  items?: string[];
  mealType?: MealType;
  micros?: MicronutrientValues;
}

export interface FoodServing {
  label: string;
  grams?: number;
}

// A catalog food: generic database entry, Open Food Facts product, custom
// food, or a recipe flattened to "one serving". Nutrition is per `serving`.
export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  emoji?: string;
  barcode?: string;
  serving: FoodServing;
  // Other ways to measure it (each with grams, so nutrition can be scaled).
  servings?: FoodServing[];
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  micros?: MicronutrientValues;
}

export interface CustomFood extends FoodItem {
  createdAt: string;
}

export interface SavedMealItem {
  foodId?: string;
  name: string;
  brand?: string;
  servings: number;
  servingLabel?: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  micros?: MicronutrientValues;
}

// "My Meals": a reusable group of foods logged together.
export interface SavedMeal {
  id: string;
  name: string;
  items: SavedMealItem[];
  createdAt: string;
}

export interface UserRecipe {
  id: string;
  name: string;
  servings: number;
  ingredients: SavedMealItem[];
  instructions?: string;
  sourceUrl?: string;
  emoji?: string;
  createdAt: string;
}

export interface WeightEntry {
  id: string;
  dateISO: string;
  weightKg: number;
}

export interface WaterEntry {
  dateISO: string;
  ml: number;
}

export interface FavoriteMeal {
  id: string;
  description: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface ProgressPhoto {
  id?: string;
  uri: string;
  dateISO: string;
  weightKg: number;
  note?: string;
}

export type WorkoutType = 'cardio' | 'strength';

export interface WorkoutSet {
  reps: number;
  weightKg?: number;
}

export interface Workout {
  id: string;
  dateISO: string;
  createdAt: string;
  type: WorkoutType;
  durationMin: number;
  // exerciseName is a denormalized snapshot of the display name at log time,
  // so a later rename in the curated list never rewrites a past entry.
  exerciseId?: string;
  exerciseName?: string;
  sets?: WorkoutSet[];
  activityId?: string;
  caloriesBurned?: number;
  distanceKm?: number;
}

export interface Reminder {
  id: string;
  label: string;
  hour: number; // 0-23, local time
  minute: number; // 0-59
  enabled: boolean;
  notificationId: string | null;
}

export type MeasurementType = 'waist' | 'chest' | 'hips' | 'arms' | 'thighs';

export interface BodyMeasurement {
  id: string;
  dateISO: string;
  waistCm?: number;
  chestCm?: number;
  hipsCm?: number;
  armsCm?: number;
  thighsCm?: number;
}

export interface MacroSplit {
  carbsPct: number;
  proteinPct: number;
  fatPct: number;
}

export interface PlanSettings {
  // kg per week toward the goal weight (direction comes from the goal).
  weeklyRateKg: number;
  // Share of logged exercise calories credited back to the food budget.
  exerciseBudgetPct: number;
  // null = the calculated split.
  macroSplit: MacroSplit | null;
  dietId: string | null;
  autopilot: boolean;
  cyclingEnabled: boolean;
  // Monday..Sunday multipliers averaging 1.
  cyclingWeights: number[];
  trackedNutrients: MicroKey[];
  weeklyExerciseGoalMin: number;
  stepsGoal: number;
  waterGoalMl: number;
  startDateISO: string | null;
  startWeightKg: number | null;
  // Last time Advanced Autopilot adjusted the budget.
  autopilotLastISO?: string | null;
}

export interface PlanHistoryEntry {
  id: string;
  dateISO: string;
  calorieTarget: number;
  goalWeightKg: number;
  weeklyRateKg: number;
  note?: string;
}

export interface TargetWeightHistoryEntry {
  dateISO: string;
  goalWeightKg: number;
}

export interface AdviceView {
  id: string;
  viewedAt: string;
}

export interface FastingSession {
  id: string;
  startedAt: string;
  endedAt: string;
  targetHours: number;
}

export interface FastingState {
  protocolId: string;
  activeStart: string | null;
  sessions: FastingSession[];
  // Scheduled "fast complete" notification for the running fast.
  notificationId?: string | null;
}

export interface ShoppingItem {
  id: string;
  text: string;
  checked: boolean;
  createdAt: string;
}

export interface PlannedMeal {
  id: string;
  dateISO: string;
  mealType: MealType;
  name: string;
  recipeId?: string;
  foodId?: string;
  servings: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface CustomTimeline {
  id: string;
  name: string;
  metrics: string[];
}

export interface HealthEntry {
  id: string;
  trackerId: string;
  dateISO: string;
  time: string; // HH:mm
  value: number;
  value2?: number;
  note?: string;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export type DashboardCardId =
  | 'advice'
  | 'coach'
  | 'weight'
  | 'plan'
  | 'events'
  | 'streaks'
  | 'invite'
  | 'fasting';

export interface DashboardCardPref {
  id: DashboardCardId;
  visible: boolean;
}

export interface AppSettings {
  energyUnit: 'kcal' | 'kJ';
  waterUnit: 'ml' | 'oz';
  glassMl: number;
  weekStartsOn: 0 | 1;
  autoMealType: boolean;
  showMicrosOnLog: boolean;
  confirmBeforeDelete: boolean;
  completenessStreakEnabled: boolean;
  weighInStreakEnabled: boolean;
  weighInFrequency: 'daily' | 'weekly';
  adviceEnabled: boolean;
  aiCoachEnabled: boolean;
  aiCoachTone: 'friendly' | 'direct';
  coachDisclaimerDismissed?: boolean;
  aiAutoAnalyzeDescribe: boolean;
  glucoseUnit: 'mg/dL' | 'mmol/L';
  diabetesMode: boolean;
  textScale: 'normal' | 'large';
  haptics: boolean;
  fastingNotifications: boolean;
  dailyLogReminder: boolean;
  weighInReminder: boolean;
  dailyLogReminderId?: string | null;
  weighInReminderId?: string | null;
}

export interface AppState {
  profile: Profile | null;
  targets: Targets | null;
  meals: Meal[];
  weightLog: WeightEntry[];
  water: WaterEntry[];
  workouts: Workout[];
  reminders: Reminder[];
  favorites: FavoriteMeal[];
  photoScanDates: string[];
  beforePhoto: ProgressPhoto | null;
  afterPhoto: ProgressPhoto | null;
  bodyMeasurements: BodyMeasurement[];
  isPro: boolean;
  trialEndsAt: string | null;
  onboardingComplete: boolean;
  customGoals: CustomGoals | null;

  customFoods: CustomFood[];
  favoriteFoods: FoodItem[];
  savedMeals: SavedMeal[];
  recipes: UserRecipe[];
  completedDays: string[];
  dayNotes: Record<string, string>;
  dayEvents: Record<string, string[]>;
  steps: Record<string, number>;
  plan: PlanSettings;
  planHistory: PlanHistoryEntry[];
  targetWeightHistory: TargetWeightHistoryEntry[];
  adviceViews: AdviceView[];
  adviceFavorites: string[];
  fasting: FastingState;
  shoppingList: ShoppingItem[];
  plannedMeals: PlannedMeal[];
  customTimelines: CustomTimeline[];
  healthEntries: HealthEntry[];
  enabledTrackers: string[];
  coachMessages: CoachMessage[];
  aiUsage: Record<string, number>;
  dashboardCards: DashboardCardPref[];
  inviteDismissed: boolean;
  progressPhotos: ProgressPhoto[];
  settings: AppSettings;
  lastBackupAt: string | null;
}
