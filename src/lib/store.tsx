import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { calcTargets, DEFAULT_WEEKLY_RATE_KG, inferMealType, toLocalISODate, todayISO } from './calories';
import { EffectiveTargets, getEffectiveTargets } from './nutrients';
import { addProStatusListener, getProStatus, isPurchasesConfigured } from './purchases';
import { loadState, saveState } from './storage';
import {
  AppSettings,
  AppState,
  BodyMeasurement,
  CoachMessage,
  CustomFood,
  CustomGoals,
  DashboardCardPref,
  FavoriteMeal,
  FoodItem,
  HealthEntry,
  Meal,
  MealType,
  MicronutrientValues,
  PlannedMeal,
  PlanSettings,
  Profile,
  ProgressPhoto,
  Reminder,
  SavedMeal,
  SavedMealItem,
  UserRecipe,
  WaterEntry,
  WeightEntry,
  Workout,
} from './types';

export const FREE_DAILY_AI_TRIES = 3;
export const FREE_DAILY_COACH_QUESTIONS = 3;

export const DEFAULT_SETTINGS: AppSettings = {
  energyUnit: 'kcal',
  waterUnit: 'ml',
  glassMl: 250,
  weekStartsOn: 1,
  autoMealType: true,
  showMicrosOnLog: true,
  confirmBeforeDelete: true,
  completenessStreakEnabled: true,
  weighInStreakEnabled: true,
  weighInFrequency: 'weekly',
  adviceEnabled: true,
  aiCoachEnabled: true,
  aiCoachTone: 'friendly',
  aiAutoAnalyzeDescribe: true,
  glucoseUnit: 'mg/dL',
  diabetesMode: false,
  textScale: 'normal',
  haptics: true,
  fastingNotifications: true,
  dailyLogReminder: false,
  weighInReminder: false,
};

export const DEFAULT_PLAN: PlanSettings = {
  weeklyRateKg: DEFAULT_WEEKLY_RATE_KG,
  exerciseBudgetPct: 50,
  macroSplit: null,
  dietId: null,
  autopilot: false,
  cyclingEnabled: false,
  cyclingWeights: [1, 1, 1, 1, 1, 1, 1],
  trackedNutrients: ['fiberG', 'sodiumMg', 'potassiumMg', 'calciumMg', 'ironMg', 'vitaminCMg'],
  weeklyExerciseGoalMin: 150,
  stepsGoal: 8000,
  waterGoalMl: 2500,
  startDateISO: null,
  startWeightKg: null,
};

export const DEFAULT_DASHBOARD_CARDS: DashboardCardPref[] = [
  { id: 'advice', visible: true },
  { id: 'coach', visible: true },
  { id: 'weight', visible: true },
  { id: 'plan', visible: true },
  { id: 'fasting', visible: false },
  { id: 'events', visible: true },
  { id: 'streaks', visible: true },
  { id: 'invite', visible: true },
];

const EMPTY_STATE: AppState = {
  profile: null,
  targets: null,
  meals: [],
  weightLog: [],
  water: [],
  workouts: [],
  reminders: [],
  favorites: [],
  photoScanDates: [],
  beforePhoto: null,
  afterPhoto: null,
  bodyMeasurements: [],
  isPro: false,
  trialEndsAt: null,
  onboardingComplete: false,
  customGoals: null,
  customFoods: [],
  favoriteFoods: [],
  savedMeals: [],
  recipes: [],
  completedDays: [],
  dayNotes: {},
  dayEvents: {},
  steps: {},
  plan: DEFAULT_PLAN,
  planHistory: [],
  targetWeightHistory: [],
  adviceViews: [],
  adviceFavorites: [],
  fasting: { protocolId: '16:8', activeStart: null, sessions: [] },
  shoppingList: [],
  plannedMeals: [],
  customTimelines: [],
  healthEntries: [],
  enabledTrackers: ['heartRate', 'restingHeartRate', 'bloodPressure', 'bloodGlucose', 'sleep'],
  coachMessages: [],
  aiUsage: {},
  dashboardCards: DEFAULT_DASHBOARD_CARDS,
  inviteDismissed: false,
  progressPhotos: [],
  settings: DEFAULT_SETTINGS,
  lastBackupAt: null,
};

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

// Plain AppState (no actions) — what gets saved, backed up and restored.
export function snapshotState(s: AppState): AppState {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(EMPTY_STATE)) out[k] = (s as unknown as Record<string, unknown>)[k];
  return out as unknown as AppState;
}

// Persisted state is merged one level deep so installs saved by an older
// version pick up defaults for every field added since.
export function hydrate(loaded: Partial<AppState> | null): AppState {
  if (!loaded) return EMPTY_STATE;
  const merged: AppState = {
    ...EMPTY_STATE,
    ...loaded,
    plan: { ...DEFAULT_PLAN, ...(loaded.plan ?? {}) },
    settings: { ...DEFAULT_SETTINGS, ...(loaded.settings ?? {}) },
    fasting: { ...EMPTY_STATE.fasting, ...(loaded.fasting ?? {}) },
    // Restored or older backups may not keep the log in date order.
    weightLog: [...(loaded.weightLog ?? [])].sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
  };
  const knownCards = new Set(merged.dashboardCards.map((c) => c.id));
  merged.dashboardCards = [
    ...merged.dashboardCards,
    ...DEFAULT_DASHBOARD_CARDS.filter((c) => !knownCards.has(c.id)),
  ];
  // Fold the old two-slot before/after photos into the gallery once.
  if (merged.progressPhotos.length === 0) {
    const legacy = [merged.beforePhoto, merged.afterPhoto].filter(Boolean) as ProgressPhoto[];
    merged.progressPhotos = legacy.map((p) => ({ ...p, id: p.id ?? uid() }));
  }
  if (merged.profile) {
    merged.targets = calcTargets(merged.profile, merged.plan);
    if (!merged.plan.startDateISO) {
      merged.plan = {
        ...merged.plan,
        startDateISO: merged.weightLog[0]?.dateISO ?? merged.profile.createdAt.slice(0, 10),
        startWeightKg: merged.weightLog[0]?.weightKg ?? merged.profile.weightKg,
      };
    }
  }
  return merged;
}

type NewMeal = Omit<Meal, 'id' | 'createdAt' | 'dateISO'> & { dateISO?: string };

export interface Store extends AppState {
  isLoading: boolean;
  update: (fn: (s: AppState) => AppState) => void;
  completeOnboarding: (profile: Profile) => void;
  updateProfile: (profile: Profile) => void;
  updatePlan: (patch: Partial<PlanSettings>) => void;
  setGoalWeight: (kg: number) => void;
  addMeal: (meal: NewMeal) => void;
  addMeals: (meals: NewMeal[]) => void;
  updateMeal: (id: string, patch: Partial<Meal>) => void;
  removeMeal: (id: string) => void;
  addWater: (ml: number, dateISO?: string) => void;
  addWeightEntry: (weightKg: number, dateISO?: string) => void;
  removeWeightEntry: (id: string) => void;
  setPro: (value: boolean) => void;
  startTrial: () => void;
  resetAll: () => void;
  mealsForDate: (dateISO: string) => Meal[];
  totalsForDate: (dateISO: string) => { calories: number; proteinG: number; carbsG: number; fatG: number };
  waterForDate: (dateISO: string) => number;
  streakDays: () => number;
  photoScansToday: () => number;
  recordPhotoScan: () => void;
  aiTriesLeft: (feature?: 'scan' | 'coach') => number;
  recordAiUse: (feature?: 'scan' | 'coach') => void;
  addFavorite: (favorite: Omit<FavoriteMeal, 'id'>) => void;
  removeFavorite: (id: string) => void;
  logFavorite: (favorite: FavoriteMeal, dateISO?: string, mealType?: MealType) => void;
  toggleFavoriteFood: (food: FoodItem) => void;
  isFavoriteFood: (id: string) => boolean;
  addCustomFood: (food: Omit<CustomFood, 'id' | 'createdAt'>) => CustomFood;
  updateCustomFood: (id: string, patch: Partial<CustomFood>) => void;
  removeCustomFood: (id: string) => void;
  addSavedMeal: (name: string, items: SavedMealItem[]) => SavedMeal;
  removeSavedMeal: (id: string) => void;
  addRecipe: (recipe: Omit<UserRecipe, 'id' | 'createdAt'>) => UserRecipe;
  updateRecipe: (id: string, patch: Partial<UserRecipe>) => void;
  removeRecipe: (id: string) => void;
  setProgressPhoto: (which: 'before' | 'after', uri: string) => void;
  clearProgressPhoto: (which: 'before' | 'after') => void;
  addProgressPhoto: (uri: string, dateISO?: string, note?: string) => void;
  removeProgressPhoto: (id: string) => void;
  addWorkout: (workout: Omit<Workout, 'id' | 'createdAt' | 'dateISO'> & { dateISO?: string }) => void;
  removeWorkout: (id: string) => void;
  updateWorkout: (id: string, patch: Partial<Workout>) => void;
  workoutsForDate: (dateISO: string) => Workout[];
  addReminder: (reminder: Omit<Reminder, 'id'>) => Reminder;
  removeReminder: (id: string) => void;
  updateReminder: (id: string, patch: Partial<Reminder>) => void;
  addBodyMeasurement: (entry: Omit<BodyMeasurement, 'id' | 'dateISO'> & { dateISO?: string }) => void;
  removeBodyMeasurement: (id: string) => void;
  updateCustomGoals: (patch: Partial<Pick<CustomGoals, 'calories' | 'proteinG' | 'carbsG' | 'fatG'>>) => void;
  updateCustomMicro: (key: keyof MicronutrientValues, value: number | undefined) => void;
  resetCustomGoals: () => void;
  effectiveTargets: () => EffectiveTargets;
  setDayComplete: (dateISO: string, complete: boolean) => void;
  setDayNote: (dateISO: string, text: string) => void;
  toggleDayEvent: (dateISO: string, eventId: string) => void;
  setSteps: (dateISO: string, steps: number) => void;
  recordAdviceView: (id: string) => void;
  toggleAdviceFavorite: (id: string) => void;
  startFast: () => void;
  endFast: () => void;
  addShoppingItems: (texts: string[]) => void;
  toggleShoppingItem: (id: string) => void;
  removeShoppingItem: (id: string) => void;
  addPlannedMeal: (item: Omit<PlannedMeal, 'id'>) => void;
  removePlannedMeal: (id: string) => void;
  addHealthEntry: (entry: Omit<HealthEntry, 'id'>) => void;
  removeHealthEntry: (id: string) => void;
  addCoachMessage: (role: CoachMessage['role'], text: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setDashboardCards: (cards: DashboardCardPref[]) => void;
}

const StoreContext = createContext<Store | null>(null);

function recalc(s: AppState): AppState {
  return s.profile ? { ...s, targets: calcTargets(s.profile, s.plan) } : s;
}

function makeMeal(meal: NewMeal): Meal {
  return {
    ...meal,
    id: uid(),
    createdAt: new Date().toISOString(),
    dateISO: meal.dateISO ?? todayISO(),
    mealType: meal.mealType ?? inferMealType(),
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [isLoading, setIsLoading] = useState(true);
  const hydrated = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      const loaded = await loadState();
      setState(hydrate(loaded));
      hydrated.current = true;
      setIsLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveState(state), 350);
  }, [state]);

  useEffect(() => {
    if (!isPurchasesConfigured()) return;
    // Real subscription state (RevenueCat) overrides the local demo Pro flag
    // once configured — it's the source of truth for isPro/trialEndsAt then.
    getProStatus()
      .then(({ isPro, trialEndsAt }) => setState((s) => ({ ...s, isPro, trialEndsAt })))
      .catch(() => {});
    addProStatusListener(({ isPro, trialEndsAt }) => setState((s) => ({ ...s, isPro, trialEndsAt })));
  }, []);

  const value = useMemo<Store>(() => {
    const update = (fn: (s: AppState) => AppState) => setState(fn);
    const today = todayISO();
    const aiKey = (feature: 'scan' | 'coach') => `${feature}:${today}`;

    const addMeal = (meal: NewMeal) => setState((s) => ({ ...s, meals: [makeMeal(meal), ...s.meals] }));

    return {
      ...state,
      isLoading,
      update,

      completeOnboarding: (profile) =>
        setState((s) =>
          recalc({
            ...s,
            profile,
            onboardingComplete: true,
            weightLog: [{ id: uid(), dateISO: todayISO(), weightKg: profile.weightKg }],
            plan: { ...s.plan, startDateISO: todayISO(), startWeightKg: profile.weightKg },
            targetWeightHistory: [{ dateISO: todayISO(), goalWeightKg: profile.goalWeightKg }],
          })
        ),

      updateProfile: (profile) => setState((s) => recalc({ ...s, profile })),

      updatePlan: (patch) =>
        setState((s) => {
          const next = recalc({ ...s, plan: { ...s.plan, ...patch } });
          if (!next.profile || !next.targets) return next;
          // Only budget-changing edits go into Plan History.
          const changed =
            next.targets.calorieTarget !== s.targets?.calorieTarget || next.plan.weeklyRateKg !== s.plan.weeklyRateKg;
          if (!changed) return next;
          const entry = {
            id: uid(),
            dateISO: todayISO(),
            calorieTarget: next.targets.calorieTarget,
            goalWeightKg: next.profile.goalWeightKg,
            weeklyRateKg: next.plan.weeklyRateKg,
          };
          return { ...next, planHistory: [entry, ...next.planHistory].slice(0, 100) };
        }),

      setGoalWeight: (kg) =>
        setState((s) => {
          if (!s.profile) return s;
          const next = recalc({ ...s, profile: { ...s.profile, goalWeightKg: kg } });
          return {
            ...next,
            targetWeightHistory: [{ dateISO: todayISO(), goalWeightKg: kg }, ...s.targetWeightHistory].slice(0, 100),
          };
        }),

      addMeal,
      addMeals: (meals) => setState((s) => ({ ...s, meals: [...meals.map(makeMeal), ...s.meals] })),
      updateMeal: (id, patch) =>
        setState((s) => ({ ...s, meals: s.meals.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
      removeMeal: (id) => setState((s) => ({ ...s, meals: s.meals.filter((m) => m.id !== id) })),

      addWater: (ml, dateISO = todayISO()) =>
        setState((s) => {
          const existing = s.water.find((w) => w.dateISO === dateISO);
          const water: WaterEntry[] = existing
            ? s.water.map((w) => (w.dateISO === dateISO ? { ...w, ml: Math.max(w.ml + ml, 0) } : w))
            : [...s.water, { dateISO, ml: Math.max(ml, 0) }];
          return { ...s, water };
        }),

      addWeightEntry: (weightKg, dateISO = todayISO()) =>
        setState((s) => {
          const entry: WeightEntry = { id: uid(), dateISO, weightKg };
          const weightLog = [...s.weightLog.filter((w) => w.dateISO !== dateISO), entry].sort((a, b) =>
            a.dateISO.localeCompare(b.dateISO)
          );
          const latest = weightLog[weightLog.length - 1];
          const profile = s.profile ? { ...s.profile, weightKg: latest.weightKg } : s.profile;
          return recalc({ ...s, weightLog, profile });
        }),

      removeWeightEntry: (id) =>
        setState((s) => {
          const weightLog = s.weightLog.filter((w) => w.id !== id);
          const latest = weightLog[weightLog.length - 1];
          const profile = s.profile && latest ? { ...s.profile, weightKg: latest.weightKg } : s.profile;
          return recalc({ ...s, weightLog, profile });
        }),

      setPro: (value) => setState((s) => ({ ...s, isPro: value, trialEndsAt: value ? s.trialEndsAt : null })),
      startTrial: () => {
        const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        setState((s) => ({ ...s, isPro: true, trialEndsAt }));
      },
      resetAll: () => setState(EMPTY_STATE),

      mealsForDate: (dateISO) => state.meals.filter((m) => m.dateISO === dateISO),
      totalsForDate: (dateISO) =>
        state.meals
          .filter((m) => m.dateISO === dateISO)
          .reduce(
            (acc, m) => ({
              calories: acc.calories + m.calories,
              proteinG: acc.proteinG + m.proteinG,
              carbsG: acc.carbsG + m.carbsG,
              fatG: acc.fatG + m.fatG,
            }),
            { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
          ),
      waterForDate: (dateISO) => state.water.find((w) => w.dateISO === dateISO)?.ml ?? 0,

      streakDays: () => {
        const daysWithMeals = new Set(state.meals.map((m) => m.dateISO));
        let streak = 0;
        const cursor = new Date();
        while (daysWithMeals.has(toLocalISODate(cursor))) {
          streak += 1;
          cursor.setDate(cursor.getDate() - 1);
        }
        return streak;
      },

      photoScansToday: () => state.aiUsage[aiKey('scan')] ?? 0,
      recordPhotoScan: () =>
        setState((s) => ({ ...s, aiUsage: { ...s.aiUsage, [aiKey('scan')]: (s.aiUsage[aiKey('scan')] ?? 0) + 1 } })),
      aiTriesLeft: (feature = 'scan') => {
        if (state.isPro) return Infinity;
        const limit = feature === 'coach' ? FREE_DAILY_COACH_QUESTIONS : FREE_DAILY_AI_TRIES;
        return Math.max(limit - (state.aiUsage[aiKey(feature)] ?? 0), 0);
      },
      recordAiUse: (feature = 'scan') =>
        setState((s) => ({ ...s, aiUsage: { ...s.aiUsage, [aiKey(feature)]: (s.aiUsage[aiKey(feature)] ?? 0) + 1 } })),

      addFavorite: (favorite) => setState((s) => ({ ...s, favorites: [{ ...favorite, id: uid() }, ...s.favorites] })),
      removeFavorite: (id) => setState((s) => ({ ...s, favorites: s.favorites.filter((f) => f.id !== id) })),
      logFavorite: (favorite, dateISO, mealType) =>
        addMeal({
          source: 'manual',
          description: favorite.description,
          calories: favorite.calories,
          proteinG: favorite.proteinG,
          carbsG: favorite.carbsG,
          fatG: favorite.fatG,
          dateISO,
          mealType,
        }),

      toggleFavoriteFood: (food) =>
        setState((s) => ({
          ...s,
          favoriteFoods: s.favoriteFoods.some((f) => f.id === food.id)
            ? s.favoriteFoods.filter((f) => f.id !== food.id)
            : [food, ...s.favoriteFoods],
        })),
      isFavoriteFood: (id) => state.favoriteFoods.some((f) => f.id === id),

      addCustomFood: (food) => {
        const created: CustomFood = { ...food, id: `c:${uid()}`, createdAt: new Date().toISOString() };
        setState((s) => ({ ...s, customFoods: [created, ...s.customFoods] }));
        return created;
      },
      updateCustomFood: (id, patch) =>
        setState((s) => ({ ...s, customFoods: s.customFoods.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
      removeCustomFood: (id) => setState((s) => ({ ...s, customFoods: s.customFoods.filter((f) => f.id !== id) })),

      addSavedMeal: (name, items) => {
        const created: SavedMeal = { id: uid(), name, items, createdAt: new Date().toISOString() };
        setState((s) => ({ ...s, savedMeals: [created, ...s.savedMeals] }));
        return created;
      },
      removeSavedMeal: (id) => setState((s) => ({ ...s, savedMeals: s.savedMeals.filter((m) => m.id !== id) })),

      addRecipe: (recipe) => {
        const created: UserRecipe = { ...recipe, id: uid(), createdAt: new Date().toISOString() };
        setState((s) => ({ ...s, recipes: [created, ...s.recipes] }));
        return created;
      },
      updateRecipe: (id, patch) =>
        setState((s) => ({ ...s, recipes: s.recipes.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      removeRecipe: (id) => setState((s) => ({ ...s, recipes: s.recipes.filter((r) => r.id !== id) })),

      setProgressPhoto: (which, uri) =>
        setState((s) => {
          const photo: ProgressPhoto = { id: uid(), uri, dateISO: todayISO(), weightKg: s.profile?.weightKg ?? 0 };
          return which === 'before' ? { ...s, beforePhoto: photo } : { ...s, afterPhoto: photo };
        }),
      clearProgressPhoto: (which) =>
        setState((s) => (which === 'before' ? { ...s, beforePhoto: null } : { ...s, afterPhoto: null })),
      addProgressPhoto: (uri, dateISO = todayISO(), note) =>
        setState((s) => ({
          ...s,
          progressPhotos: [
            { id: uid(), uri, dateISO, weightKg: s.profile?.weightKg ?? 0, note },
            ...s.progressPhotos,
          ].sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
        })),
      removeProgressPhoto: (id) =>
        setState((s) => ({ ...s, progressPhotos: s.progressPhotos.filter((p) => p.id !== id) })),

      addWorkout: (workout) =>
        setState((s) => ({
          ...s,
          workouts: [
            { ...workout, id: uid(), createdAt: new Date().toISOString(), dateISO: workout.dateISO ?? todayISO() },
            ...s.workouts,
          ],
        })),
      updateWorkout: (id, patch) =>
        setState((s) => ({ ...s, workouts: s.workouts.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
      removeWorkout: (id) => setState((s) => ({ ...s, workouts: s.workouts.filter((w) => w.id !== id) })),
      workoutsForDate: (dateISO) => state.workouts.filter((w) => w.dateISO === dateISO),

      addReminder: (reminder) => {
        const withId: Reminder = { ...reminder, id: uid() };
        setState((s) => ({ ...s, reminders: [...s.reminders, withId] }));
        return withId;
      },
      removeReminder: (id) => setState((s) => ({ ...s, reminders: s.reminders.filter((r) => r.id !== id) })),
      updateReminder: (id, patch) =>
        setState((s) => ({ ...s, reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),

      addBodyMeasurement: ({ dateISO = todayISO(), ...fields }) =>
        setState((s) => {
          const existing = s.bodyMeasurements.find((m) => m.dateISO === dateISO);
          if (existing) {
            return {
              ...s,
              bodyMeasurements: s.bodyMeasurements.map((m) => (m.id === existing.id ? { ...existing, ...fields } : m)),
            };
          }
          const entry: BodyMeasurement = { id: uid(), dateISO, ...fields };
          return {
            ...s,
            bodyMeasurements: [...s.bodyMeasurements, entry].sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
          };
        }),
      removeBodyMeasurement: (id) =>
        setState((s) => ({ ...s, bodyMeasurements: s.bodyMeasurements.filter((m) => m.id !== id) })),

      updateCustomGoals: (patch) => setState((s) => ({ ...s, customGoals: { ...(s.customGoals ?? {}), ...patch } })),
      updateCustomMicro: (key, val) =>
        setState((s) => {
          const current = s.customGoals ?? {};
          const micros: MicronutrientValues = { ...current.micros };
          if (val == null) delete micros[key];
          else micros[key] = val;
          return { ...s, customGoals: { ...current, micros } };
        }),
      resetCustomGoals: () => setState((s) => ({ ...s, customGoals: null })),
      effectiveTargets: () => getEffectiveTargets(state.targets, state.customGoals),

      setDayComplete: (dateISO, complete) =>
        setState((s) => ({
          ...s,
          completedDays: complete
            ? Array.from(new Set([...s.completedDays, dateISO]))
            : s.completedDays.filter((d) => d !== dateISO),
        })),
      setDayNote: (dateISO, text) =>
        setState((s) => {
          const dayNotes = { ...s.dayNotes };
          if (text.trim()) dayNotes[dateISO] = text;
          else delete dayNotes[dateISO];
          return { ...s, dayNotes };
        }),
      toggleDayEvent: (dateISO, eventId) =>
        setState((s) => {
          const current = s.dayEvents[dateISO] ?? [];
          const next = current.includes(eventId) ? current.filter((e) => e !== eventId) : [...current, eventId];
          return { ...s, dayEvents: { ...s.dayEvents, [dateISO]: next } };
        }),
      setSteps: (dateISO, steps) => setState((s) => ({ ...s, steps: { ...s.steps, [dateISO]: Math.max(steps, 0) } })),

      recordAdviceView: (id) =>
        setState((s) => ({
          ...s,
          adviceViews: [{ id, viewedAt: new Date().toISOString() }, ...s.adviceViews.filter((v) => v.id !== id)],
        })),
      toggleAdviceFavorite: (id) =>
        setState((s) => ({
          ...s,
          adviceFavorites: s.adviceFavorites.includes(id)
            ? s.adviceFavorites.filter((f) => f !== id)
            : [id, ...s.adviceFavorites],
        })),

      startFast: () => setState((s) => ({ ...s, fasting: { ...s.fasting, activeStart: new Date().toISOString() } })),
      endFast: () =>
        setState((s) => {
          if (!s.fasting.activeStart) return s;
          const targetHours = Number(s.fasting.protocolId.split(':')[0]) || 16;
          const session = { id: uid(), startedAt: s.fasting.activeStart, endedAt: new Date().toISOString(), targetHours };
          return { ...s, fasting: { ...s.fasting, activeStart: null, sessions: [session, ...s.fasting.sessions] } };
        }),

      addShoppingItems: (texts) =>
        setState((s) => {
          const existing = new Set(s.shoppingList.map((i) => i.text.toLowerCase()));
          const fresh = texts
            .map((t) => t.trim())
            .filter((t) => t && !existing.has(t.toLowerCase()))
            .map((text) => ({ id: uid(), text, checked: false, createdAt: new Date().toISOString() }));
          return { ...s, shoppingList: [...fresh, ...s.shoppingList] };
        }),
      toggleShoppingItem: (id) =>
        setState((s) => ({
          ...s,
          shoppingList: s.shoppingList.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)),
        })),
      removeShoppingItem: (id) => setState((s) => ({ ...s, shoppingList: s.shoppingList.filter((i) => i.id !== id) })),

      addPlannedMeal: (item) => setState((s) => ({ ...s, plannedMeals: [...s.plannedMeals, { ...item, id: uid() }] })),
      removePlannedMeal: (id) => setState((s) => ({ ...s, plannedMeals: s.plannedMeals.filter((p) => p.id !== id) })),

      addHealthEntry: (entry) =>
        setState((s) => ({
          ...s,
          healthEntries: [{ ...entry, id: uid() }, ...s.healthEntries].sort((a, b) =>
            `${b.dateISO} ${b.time}`.localeCompare(`${a.dateISO} ${a.time}`)
          ),
        })),
      removeHealthEntry: (id) => setState((s) => ({ ...s, healthEntries: s.healthEntries.filter((h) => h.id !== id) })),

      addCoachMessage: (role, text) =>
        setState((s) => ({
          ...s,
          coachMessages: [...s.coachMessages, { id: uid(), role, text, createdAt: new Date().toISOString() }].slice(-200),
        })),

      updateSettings: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      setDashboardCards: (cards) => setState((s) => ({ ...s, dashboardCards: cards })),
    };
  }, [state, isLoading]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
