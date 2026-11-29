import type { IconName } from '../ui/Touch';

export interface DayEventDef {
  id: string;
  icon: IconName;
  color: string;
  label: string;
}

// Things that happened on a day that explain the numbers (MyNetDiary "Day Events").
export const DAY_EVENTS: DayEventDef[] = [
  { id: 'ateOut', icon: 'silverware-variant', color: '#F7863A', label: 'Ate out' },
  { id: 'party', icon: 'party-popper', color: '#E8467C', label: 'Party' },
  { id: 'travel', icon: 'airplane', color: '#6BB6DB', label: 'Travel' },
  { id: 'holiday', icon: 'pine-tree', color: '#3FCF5B', label: 'Holiday' },
  { id: 'cheat', icon: 'cake-variant', color: '#F5C242', label: 'Cheat day' },
  { id: 'alcohol', icon: 'glass-wine', color: '#A06CF5', label: 'Alcohol' },
  { id: 'sick', icon: 'emoticon-sick-outline', color: '#2ED3A0', label: 'Sick' },
  { id: 'stress', icon: 'head-flash-outline', color: '#E44251', label: 'Stress' },
  { id: 'poorSleep', icon: 'sleep-off', color: '#9A9AA0', label: 'Poor sleep' },
  { id: 'goodSleep', icon: 'sleep', color: '#6BB6DB', label: 'Great sleep' },
  { id: 'period', icon: 'water-outline', color: '#E8467C', label: 'Period' },
  { id: 'fasting', icon: 'timer-sand', color: '#F5C242', label: 'Fasting day' },
  { id: 'training', icon: 'weight-lifter', color: '#2ED3A0', label: 'Hard workout' },
  { id: 'restDay', icon: 'sofa-outline', color: '#9A9AA0', label: 'Rest day' },
  { id: 'medication', icon: 'pill', color: '#6BB6DB', label: 'New medication' },
  { id: 'cravings', icon: 'candy-outline', color: '#F7863A', label: 'Cravings' },
  { id: 'hungry', icon: 'food-drumstick-outline', color: '#F5C242', label: 'Very hungry' },
  { id: 'energetic', icon: 'lightning-bolt-outline', color: '#3FCF5B', label: 'Energetic' },
  { id: 'tired', icon: 'battery-low', color: '#E44251', label: 'Tired' },
  { id: 'bloated', icon: 'emoticon-confused-outline', color: '#9A9AA0', label: 'Bloated' },
];

export function eventById(id: string): DayEventDef | undefined {
  return DAY_EVENTS.find((e) => e.id === id);
}
