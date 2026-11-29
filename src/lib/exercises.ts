export type ExerciseCategory = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core';

export const CATEGORY_LABEL: Record<ExerciseCategory, string> = {
  chest: 'Chest',
  back: 'Back',
  legs: 'Legs',
  shoulders: 'Shoulders',
  arms: 'Arms',
  core: 'Core',
};

export const CATEGORIES: ExerciseCategory[] = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core'];

export interface ExerciseDef {
  id: string; // stable slug — never renamed or reused once shipped, since
  // Workout.exerciseId references it; display name changes happen via
  // `name` instead, and a past workout keeps its own exerciseName snapshot.
  name: string;
  category: ExerciseCategory;
  logsWeight: boolean; // false hides the weight field for pure-bodyweight moves
}

export const OTHER_EXERCISE_ID = 'other';

export const EXERCISES: ExerciseDef[] = [
  // Chest
  { id: 'barbell-bench-press', name: 'Barbell Bench Press', category: 'chest', logsWeight: true },
  { id: 'incline-barbell-bench-press', name: 'Incline Barbell Bench Press', category: 'chest', logsWeight: true },
  { id: 'decline-bench-press', name: 'Decline Bench Press', category: 'chest', logsWeight: true },
  { id: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', category: 'chest', logsWeight: true },
  { id: 'incline-dumbbell-press', name: 'Incline Dumbbell Press', category: 'chest', logsWeight: true },
  { id: 'dumbbell-fly', name: 'Dumbbell Fly', category: 'chest', logsWeight: true },
  { id: 'cable-fly', name: 'Cable Fly', category: 'chest', logsWeight: true },
  { id: 'cable-crossover', name: 'Cable Crossover', category: 'chest', logsWeight: true },
  { id: 'landmine-press', name: 'Landmine Press', category: 'chest', logsWeight: true },
  { id: 'machine-chest-press', name: 'Machine Chest Press', category: 'chest', logsWeight: true },
  { id: 'chest-dip', name: 'Chest Dip', category: 'chest', logsWeight: true },
  { id: 'push-up', name: 'Push-Up', category: 'chest', logsWeight: false },
  { id: 'pec-deck-machine', name: 'Pec Deck Machine', category: 'chest', logsWeight: true },

  // Back
  { id: 'deadlift', name: 'Deadlift', category: 'back', logsWeight: true },
  { id: 'sumo-deadlift', name: 'Sumo Deadlift', category: 'back', logsWeight: true },
  { id: 'rack-pull', name: 'Rack Pull', category: 'back', logsWeight: true },
  { id: 'barbell-row', name: 'Barbell Row', category: 'back', logsWeight: true },
  { id: 'pendlay-row', name: 'Pendlay Row', category: 'back', logsWeight: true },
  { id: 't-bar-row', name: 'T-Bar Row', category: 'back', logsWeight: true },
  { id: 'one-arm-dumbbell-row', name: 'One-Arm Dumbbell Row', category: 'back', logsWeight: true },
  { id: 'meadows-row', name: 'Meadows Row', category: 'back', logsWeight: true },
  { id: 'seated-cable-row', name: 'Seated Cable Row', category: 'back', logsWeight: true },
  { id: 'lat-pulldown', name: 'Lat Pulldown', category: 'back', logsWeight: true },
  { id: 'reverse-grip-lat-pulldown', name: 'Reverse Grip Lat Pulldown', category: 'back', logsWeight: true },
  { id: 'straight-arm-pulldown', name: 'Straight-Arm Pulldown', category: 'back', logsWeight: true },
  { id: 'pull-up', name: 'Pull-Up', category: 'back', logsWeight: false },
  { id: 'chin-up', name: 'Chin-Up', category: 'back', logsWeight: false },
  { id: 'hyperextension', name: 'Hyperextension', category: 'back', logsWeight: false },

  // Legs
  { id: 'back-squat', name: 'Back Squat', category: 'legs', logsWeight: true },
  { id: 'front-squat', name: 'Front Squat', category: 'legs', logsWeight: true },
  { id: 'box-squat', name: 'Box Squat', category: 'legs', logsWeight: true },
  { id: 'goblet-squat', name: 'Goblet Squat', category: 'legs', logsWeight: true },
  { id: 'hack-squat', name: 'Hack Squat', category: 'legs', logsWeight: true },
  { id: 'leg-press', name: 'Leg Press', category: 'legs', logsWeight: true },
  { id: 'romanian-deadlift', name: 'Romanian Deadlift', category: 'legs', logsWeight: true },
  { id: 'leg-curl', name: 'Leg Curl', category: 'legs', logsWeight: true },
  { id: 'leg-extension', name: 'Leg Extension', category: 'legs', logsWeight: true },
  { id: 'walking-lunge', name: 'Walking Lunge', category: 'legs', logsWeight: true },
  { id: 'bulgarian-split-squat', name: 'Bulgarian Split Squat', category: 'legs', logsWeight: true },
  { id: 'step-up', name: 'Step-Up', category: 'legs', logsWeight: true },
  { id: 'hip-thrust', name: 'Hip Thrust', category: 'legs', logsWeight: true },
  { id: 'glute-bridge', name: 'Glute Bridge', category: 'legs', logsWeight: false },
  { id: 'calf-raise', name: 'Calf Raise', category: 'legs', logsWeight: true },
  { id: 'seated-calf-raise', name: 'Seated Calf Raise', category: 'legs', logsWeight: true },

  // Shoulders
  { id: 'overhead-press', name: 'Overhead Press', category: 'shoulders', logsWeight: true },
  { id: 'dumbbell-shoulder-press', name: 'Dumbbell Shoulder Press', category: 'shoulders', logsWeight: true },
  { id: 'arnold-press', name: 'Arnold Press', category: 'shoulders', logsWeight: true },
  { id: 'machine-shoulder-press', name: 'Machine Shoulder Press', category: 'shoulders', logsWeight: true },
  { id: 'lateral-raise', name: 'Lateral Raise', category: 'shoulders', logsWeight: true },
  { id: 'cable-lateral-raise', name: 'Cable Lateral Raise', category: 'shoulders', logsWeight: true },
  { id: 'front-raise', name: 'Front Raise', category: 'shoulders', logsWeight: true },
  { id: 'rear-delt-fly', name: 'Rear Delt Fly', category: 'shoulders', logsWeight: true },
  { id: 'upright-row', name: 'Upright Row', category: 'shoulders', logsWeight: true },
  { id: 'shrug', name: 'Shrug', category: 'shoulders', logsWeight: true },
  { id: 'pike-push-up', name: 'Pike Push-Up', category: 'shoulders', logsWeight: false },

  // Arms
  { id: 'barbell-curl', name: 'Barbell Curl', category: 'arms', logsWeight: true },
  { id: 'ez-bar-curl', name: 'EZ-Bar Curl', category: 'arms', logsWeight: true },
  { id: 'dumbbell-curl', name: 'Dumbbell Curl', category: 'arms', logsWeight: true },
  { id: 'hammer-curl', name: 'Hammer Curl', category: 'arms', logsWeight: true },
  { id: 'preacher-curl', name: 'Preacher Curl', category: 'arms', logsWeight: true },
  { id: 'concentration-curl', name: 'Concentration Curl', category: 'arms', logsWeight: true },
  { id: 'cable-curl', name: 'Cable Curl', category: 'arms', logsWeight: true },
  { id: 'reverse-curl', name: 'Reverse Curl', category: 'arms', logsWeight: true },
  { id: 'zottman-curl', name: 'Zottman Curl', category: 'arms', logsWeight: true },
  { id: 'close-grip-bench-press', name: 'Close-Grip Bench Press', category: 'arms', logsWeight: true },
  { id: 'skull-crusher', name: 'Skull Crusher', category: 'arms', logsWeight: true },
  { id: 'overhead-tricep-extension', name: 'Overhead Tricep Extension', category: 'arms', logsWeight: true },
  { id: 'tricep-pushdown', name: 'Tricep Pushdown', category: 'arms', logsWeight: true },
  { id: 'cable-tricep-kickback', name: 'Cable Tricep Kickback', category: 'arms', logsWeight: true },
  { id: 'tricep-dip', name: 'Tricep Dip', category: 'arms', logsWeight: true },

  // Core
  { id: 'plank', name: 'Plank', category: 'core', logsWeight: false },
  { id: 'side-plank', name: 'Side Plank', category: 'core', logsWeight: false },
  { id: 'crunch', name: 'Crunch', category: 'core', logsWeight: false },
  { id: 'sit-up', name: 'Sit-Up', category: 'core', logsWeight: false },
  { id: 'cable-crunch', name: 'Cable Crunch', category: 'core', logsWeight: true },
  { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', category: 'core', logsWeight: false },
  { id: 'ab-wheel-rollout', name: 'Ab Wheel Rollout', category: 'core', logsWeight: false },
  { id: 'russian-twist', name: 'Russian Twist', category: 'core', logsWeight: true },
  { id: 'woodchopper', name: 'Woodchopper', category: 'core', logsWeight: true },
  { id: 'mountain-climber', name: 'Mountain Climber', category: 'core', logsWeight: false },
  { id: 'flutter-kicks', name: 'Flutter Kicks', category: 'core', logsWeight: false },
  { id: 'v-up', name: 'V-Up', category: 'core', logsWeight: false },
  { id: 'dragon-flag', name: 'Dragon Flag', category: 'core', logsWeight: false },

  { id: OTHER_EXERCISE_ID, name: 'Other', category: 'core', logsWeight: true },
];

export function exercisesByCategory(category: ExerciseCategory): ExerciseDef[] {
  return EXERCISES.filter((e) => e.category === category && e.id !== OTHER_EXERCISE_ID);
}

export function findExercise(id: string): ExerciseDef | undefined {
  return EXERCISES.find((e) => e.id === id);
}
