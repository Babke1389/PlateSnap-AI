export type FastingLevel = 'beginner' | 'intermediate' | 'advanced';

export interface FastingProtocol {
  id: string;
  fastH: number;
  eatH: number;
  level: FastingLevel;
}

// Daily time-restricted eating schedules, gentlest first.
export const FASTING_PROTOCOLS: FastingProtocol[] = [
  { id: '12:12', fastH: 12, eatH: 12, level: 'beginner' },
  { id: '13:11', fastH: 13, eatH: 11, level: 'beginner' },
  { id: '14:10', fastH: 14, eatH: 10, level: 'beginner' },
  { id: '16:8', fastH: 16, eatH: 8, level: 'intermediate' },
  { id: '18:6', fastH: 18, eatH: 6, level: 'intermediate' },
  { id: '20:4', fastH: 20, eatH: 4, level: 'advanced' },
  { id: '23:1', fastH: 23, eatH: 1, level: 'advanced' },
];

export const LEVEL_COLOR: Record<FastingLevel, string> = {
  beginner: '#3FCF5B',
  intermediate: '#F5C242',
  advanced: '#F7863A',
};

export interface FastingStage {
  fromH: number;
  key: string;
  emoji: string;
  title: string;
  text: string;
}

// What typically happens as a fast goes on (simplified; varies per person).
export const FASTING_STAGES: FastingStage[] = [
  { fromH: 0, key: 'digesting', emoji: '🍽️', title: 'Digesting', text: 'Your body is digesting and using energy from your last meal.' },
  { fromH: 4, key: 'settling', emoji: '📉', title: 'Blood sugar settles', text: 'Insulin and blood sugar drift back toward baseline.' },
  { fromH: 8, key: 'switching', emoji: '🔄', title: 'Switching fuel', text: 'Stored glycogen is used and the body starts relying more on fat.' },
  { fromH: 12, key: 'fatBurning', emoji: '🔥', title: 'Fat burning ramps up', text: 'A larger share of your energy now comes from stored fat.' },
  { fromH: 16, key: 'deep', emoji: '✨', title: 'Deep fast', text: 'Long fasts are not for everyone. Drink water and stop if you feel unwell.' },
];

export function protocolById(id: string): FastingProtocol {
  return FASTING_PROTOCOLS.find((p) => p.id === id) ?? FASTING_PROTOCOLS[3];
}
