import { activityById } from '../data/activities';
import i18n from '../i18n';
import type { IconName } from '../ui/Touch';
import { EXERCISES } from './exercises';
import { Workout } from './types';

export function workoutIcon(w: Workout): IconName {
  if (w.type === 'strength') return 'dumbbell';
  return (w.activityId && activityById(w.activityId)?.icon) || 'run';
}

export function workoutName(w: Workout): string {
  const t = (k: string, d: string) => i18n.t(k, d);
  if (w.activityId) {
    const a = activityById(w.activityId);
    if (a) return t(`activities.${a.id}`, a.name);
  }
  if (w.exerciseId) {
    const e = EXERCISES.find((x) => x.id === w.exerciseId);
    if (e) return t(`exerciseNames.${e.id}`, e.name);
  }
  return w.exerciseName ?? (w.type === 'strength' ? t('exercise.strength', 'Strength training') : t('exercise.cardio', 'Cardio'));
}

