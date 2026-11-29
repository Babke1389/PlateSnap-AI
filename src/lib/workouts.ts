import { Workout, WorkoutSet } from './types';

export function topSetWeightKg(sets?: WorkoutSet[]): number | undefined {
  if (!sets || sets.length === 0) return undefined;
  let max: number | undefined;
  for (const s of sets) {
    if (s.weightKg != null && (max == null || s.weightKg > max)) max = s.weightKg;
  }
  return max;
}

export function loggedExerciseIds(workouts: Workout[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const w of workouts) {
    if (w.exerciseId && !seen.has(w.exerciseId)) {
      seen.add(w.exerciseId);
      ids.push(w.exerciseId);
    }
  }
  return ids;
}

export function exerciseProgressSeries(
  workouts: Workout[],
  exerciseId: string
): { dateISO: string; value: number }[] {
  return workouts
    .filter((w) => w.exerciseId === exerciseId)
    .map((w) => ({ dateISO: w.dateISO, value: topSetWeightKg(w.sets) }))
    .filter((e): e is { dateISO: string; value: number } => e.value != null)
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
}
