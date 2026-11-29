import type { IconName } from '../ui/Touch';

export type ActivityGroup = 'walking' | 'running' | 'cycling' | 'swimming' | 'gym' | 'sports' | 'dance' | 'home';

export interface Activity {
  id: string;
  name: string;
  group: ActivityGroup;
  met: number;
  icon: IconName;
  distance?: boolean; // offer a distance field
}

export const ACTIVITY_GROUPS: { id: ActivityGroup; label: string }[] = [
  { id: 'walking', label: 'Walking' },
  { id: 'running', label: 'Running' },
  { id: 'cycling', label: 'Cycling' },
  { id: 'swimming', label: 'Swimming' },
  { id: 'gym', label: 'Gym & Fitness' },
  { id: 'sports', label: 'Sports' },
  { id: 'dance', label: 'Dance' },
  { id: 'home', label: 'Home & Daily Life' },
];

// MET values from the Compendium of Physical Activities (rounded).
export const ACTIVITIES: Activity[] = [
  { id: 'walking-slow', name: 'Walking, slow (3 km/h)', group: 'walking', met: 2.8, icon: 'walk', distance: true },
  { id: 'walking', name: 'Walking, moderate (5 km/h)', group: 'walking', met: 3.5, icon: 'walk', distance: true },
  { id: 'walking-brisk', name: 'Walking, brisk (6 km/h)', group: 'walking', met: 4.3, icon: 'walk', distance: true },
  { id: 'walking-uphill', name: 'Walking uphill', group: 'walking', met: 6, icon: 'walk', distance: true },
  { id: 'nordic-walking', name: 'Nordic walking', group: 'walking', met: 4.8, icon: 'walk', distance: true },
  { id: 'hiking', name: 'Hiking', group: 'walking', met: 6, icon: 'hiking', distance: true },
  { id: 'walking-dog', name: 'Walking the dog', group: 'walking', met: 3, icon: 'dog-side', distance: true },
  { id: 'climbing-stairs', name: 'Climbing stairs', group: 'walking', met: 8, icon: 'stairs' },

  { id: 'jogging', name: 'Jogging', group: 'running', met: 7, icon: 'run', distance: true },
  { id: 'running-8', name: 'Running, 8 km/h', group: 'running', met: 8.3, icon: 'run', distance: true },
  { id: 'running-10', name: 'Running, 10 km/h', group: 'running', met: 9.8, icon: 'run-fast', distance: true },
  { id: 'running-12', name: 'Running, 12 km/h', group: 'running', met: 11.8, icon: 'run-fast', distance: true },
  { id: 'running-14', name: 'Running, 14 km/h', group: 'running', met: 12.8, icon: 'run-fast', distance: true },
  { id: 'treadmill-running', name: 'Treadmill running', group: 'running', met: 9, icon: 'run', distance: true },
  { id: 'trail-running', name: 'Trail running', group: 'running', met: 9, icon: 'run', distance: true },

  { id: 'cycling-leisure', name: 'Cycling, leisure (<16 km/h)', group: 'cycling', met: 4, icon: 'bike', distance: true },
  { id: 'cycling-moderate', name: 'Cycling, moderate (16–19 km/h)', group: 'cycling', met: 6.8, icon: 'bike', distance: true },
  { id: 'cycling-fast', name: 'Cycling, fast (20–23 km/h)', group: 'cycling', met: 8, icon: 'bike-fast', distance: true },
  { id: 'cycling-racing', name: 'Cycling, racing (25+ km/h)', group: 'cycling', met: 10, icon: 'bike-fast', distance: true },
  { id: 'mountain-biking', name: 'Mountain biking', group: 'cycling', met: 8.5, icon: 'bike', distance: true },
  { id: 'stationary-bike', name: 'Stationary bike, moderate', group: 'cycling', met: 6.8, icon: 'bike' },
  { id: 'stationary-bike-hard', name: 'Stationary bike, vigorous', group: 'cycling', met: 8.8, icon: 'bike' },
  { id: 'spinning', name: 'Spinning class', group: 'cycling', met: 8.5, icon: 'bike' },

  { id: 'swimming-leisure', name: 'Swimming, leisurely', group: 'swimming', met: 6, icon: 'swim', distance: true },
  { id: 'swimming-laps', name: 'Swimming laps, moderate', group: 'swimming', met: 5.8, icon: 'swim', distance: true },
  { id: 'swimming-laps-hard', name: 'Swimming laps, vigorous', group: 'swimming', met: 9.8, icon: 'swim', distance: true },
  { id: 'water-aerobics', name: 'Water aerobics', group: 'swimming', met: 5.5, icon: 'pool' },
  { id: 'water-polo', name: 'Water polo', group: 'swimming', met: 10, icon: 'water-polo' },

  { id: 'elliptical', name: 'Elliptical trainer', group: 'gym', met: 5, icon: 'run' },
  { id: 'rowing-machine', name: 'Rowing machine', group: 'gym', met: 7, icon: 'rowing' },
  { id: 'stair-climber', name: 'Stair climber machine', group: 'gym', met: 9, icon: 'stairs' },
  { id: 'weight-training', name: 'Weight training, general', group: 'gym', met: 3.5, icon: 'weight-lifter' },
  { id: 'weight-training-hard', name: 'Weight training, vigorous', group: 'gym', met: 6, icon: 'weight-lifter' },
  { id: 'circuit-training', name: 'Circuit training', group: 'gym', met: 8, icon: 'timer-outline' },
  { id: 'hiit', name: 'HIIT', group: 'gym', met: 8, icon: 'lightning-bolt' },
  { id: 'crossfit', name: 'CrossFit', group: 'gym', met: 8, icon: 'kettlebell' },
  { id: 'aerobics', name: 'Aerobics', group: 'gym', met: 6.5, icon: 'human-handsup' },
  { id: 'step-aerobics', name: 'Step aerobics', group: 'gym', met: 8.5, icon: 'stairs' },
  { id: 'jump-rope', name: 'Jumping rope', group: 'gym', met: 10, icon: 'jump-rope' },
  { id: 'calisthenics', name: 'Calisthenics (push-ups, sit-ups)', group: 'gym', met: 5, icon: 'human' },
  { id: 'yoga', name: 'Yoga', group: 'gym', met: 2.5, icon: 'yoga' },
  { id: 'power-yoga', name: 'Power yoga', group: 'gym', met: 4, icon: 'yoga' },
  { id: 'pilates', name: 'Pilates', group: 'gym', met: 3, icon: 'human' },
  { id: 'stretching', name: 'Stretching', group: 'gym', met: 2.3, icon: 'human-handsup' },
  { id: 'boxing-bag', name: 'Boxing, punching bag', group: 'gym', met: 5.5, icon: 'boxing-glove' },
  { id: 'kickboxing', name: 'Kickboxing', group: 'gym', met: 7.3, icon: 'boxing-glove' },
  { id: 'martial-arts', name: 'Martial arts', group: 'gym', met: 7.5, icon: 'karate' },

  { id: 'basketball', name: 'Basketball', group: 'sports', met: 8, icon: 'basketball' },
  { id: 'soccer', name: 'Soccer (football)', group: 'sports', met: 7, icon: 'soccer' },
  { id: 'handball', name: 'Handball', group: 'sports', met: 8, icon: 'handball' },
  { id: 'tennis', name: 'Tennis, singles', group: 'sports', met: 8, icon: 'tennis' },
  { id: 'volleyball', name: 'Volleyball', group: 'sports', met: 4, icon: 'volleyball' },
  { id: 'table-tennis', name: 'Table tennis', group: 'sports', met: 4, icon: 'table-tennis' },
  { id: 'badminton', name: 'Badminton', group: 'sports', met: 5.5, icon: 'badminton' },
  { id: 'padel', name: 'Padel', group: 'sports', met: 6, icon: 'tennis' },
  { id: 'golf', name: 'Golf, walking', group: 'sports', met: 4.8, icon: 'golf' },
  { id: 'skiing', name: 'Skiing, downhill', group: 'sports', met: 5.3, icon: 'ski' },
  { id: 'cross-country-skiing', name: 'Cross-country skiing', group: 'sports', met: 9, icon: 'ski-cross-country' },
  { id: 'ice-skating', name: 'Ice skating', group: 'sports', met: 7, icon: 'skate' },
  { id: 'rock-climbing', name: 'Rock climbing', group: 'sports', met: 8, icon: 'image-filter-hdr' },

  { id: 'dancing', name: 'Dancing', group: 'dance', met: 4.8, icon: 'dance-ballroom' },
  { id: 'zumba', name: 'Zumba', group: 'dance', met: 6.5, icon: 'music' },
  { id: 'folk-dance', name: 'Folk dancing (kolo)', group: 'dance', met: 4.5, icon: 'dance-ballroom' },

  { id: 'gardening', name: 'Gardening', group: 'home', met: 3.8, icon: 'flower' },
  { id: 'house-cleaning', name: 'House cleaning', group: 'home', met: 3.3, icon: 'broom' },
  { id: 'mowing-lawn', name: 'Mowing the lawn', group: 'home', met: 5.5, icon: 'mower' },
  { id: 'shoveling-snow', name: 'Shoveling snow', group: 'home', met: 6, icon: 'snowflake' },
  { id: 'playing-with-kids', name: 'Playing with kids', group: 'home', met: 4, icon: 'human-male-child' },
  { id: 'moving-furniture', name: 'Moving furniture', group: 'home', met: 5.8, icon: 'sofa' },
  { id: 'cooking', name: 'Cooking', group: 'home', met: 2.5, icon: 'pot-steam' },
];

const BY_ID = new Map(ACTIVITIES.map((a) => [a.id, a]));

export function activityById(id: string): Activity | undefined {
  return BY_ID.get(id);
}

export function activityCalories(met: number, weightKg: number, minutes: number): number {
  return Math.round(met * weightKg * (minutes / 60));
}

export const QUICK_ACTIVITIES = ['walking', 'jogging', 'cycling-moderate'];
