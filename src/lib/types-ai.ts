import { MicronutrientValues } from './types';

export interface MealAnalysis {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  items: string[];
  // Always an object (possibly empty) — never undefined — so every
  // consumer can read it without an extra null-check.
  micros: MicronutrientValues;
  /**
   * 'ai' = real vision/language model call. 'matched' = looked up from a known-food
   * table (no AI configured). 'guessed' = no known food recognized, pure fallback guess.
   * 'barcode' = looked up from a real product database (Open Food Facts).
   */
  confidence: 'ai' | 'matched' | 'guessed' | 'barcode';
}
