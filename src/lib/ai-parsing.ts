import { NUTRIENT_KEYS } from './nutrients';
import { MicronutrientValues } from './types';

/**
 * Parses the model's "micros" sub-object defensively: a missing/malformed
 * value is simply left out (never defaulted to 0 the way macros are —
 * an absent micronutrient means "no estimate", not "none present"), and
 * this can never throw regardless of how malformed the input is, so it
 * can't be the thing that breaks an otherwise-valid analysis response.
 */
export function parseMicros(raw: unknown): MicronutrientValues {
  const result: MicronutrientValues = {};
  if (!raw || typeof raw !== 'object') return result;

  const source = raw as Record<string, unknown>;
  for (const key of NUTRIENT_KEYS) {
    const value = source[key];
    if (value == null) continue;
    const num = Number(value);
    if (Number.isFinite(num) && num >= 0) {
      result[key] = Math.round(num * 10) / 10;
    }
  }
  return result;
}
