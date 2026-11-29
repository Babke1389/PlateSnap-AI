import { NUTRIENT_KEYS, NUTRIENT_META } from './nutrients';

const MICRO_SCHEMA = NUTRIENT_KEYS.map((k) => `"${k}": number`).join(', ');
const MICRO_GUIDE = NUTRIENT_KEYS.map(
  (k) => `${k} (${NUTRIENT_META[k].label}, ${NUTRIENT_META[k].unit})`
).join(', ');

/**
 * Shared system prompt for both the photo (Gemini) and text (Groq) analysis
 * paths — kept in one place so the JSON schema and micronutrient field list
 * can't drift between the two the way the old per-file copies could.
 */
export function buildSystemPrompt(kind: 'text' | 'photo'): string {
  const subject =
    kind === 'photo'
      ? 'You will be given a photo of food (or possibly not food at all).'
      : 'You will be given either a text description of a meal, or a photo of food (or possibly not food at all).';

  const noFoodCondition =
    kind === 'photo'
      ? "the photo does NOT show any food or drink"
      : "given a photo and it does NOT show any food or drink";

  const portionBasis =
    kind === 'photo'
      ? 'Base portion size estimates on what’s visually plausible in the photo (e.g. plate size, typical serving).'
      : 'Base portion size estimates on what’s visually plausible in the photo (e.g. plate size, typical serving), or on what’s stated in the text.';

  return `You are a nutrition estimation assistant inside a calorie tracking app.
${subject}

Respond with ONLY a single JSON object, no markdown fences, no extra commentary, matching exactly this shape:
{"foodDetected": boolean, "items": string[], "calories": number, "proteinG": number, "carbsG": number, "fatG": number, "micros": {${MICRO_SCHEMA}}}

Rules:
- If ${noFoodCondition} (e.g. it's a person, an object, a landscape, blank, unclear, etc.), set "foodDetected" to false, all numbers to 0, "items" to [], and "micros" to {}.
- If food is present, set "foodDetected" to true, list the distinct food items you can identify in "items" (short names), and give your best-effort estimate of total calories and macros (in grams) for the whole portion shown${kind === 'text' ? ' or described' : ''}.
- In "micros", include your best estimate for any of these nutrients you can reasonably estimate: ${MICRO_GUIDE}. Omit a key entirely rather than guessing a number you have no real basis for — a sparse "micros" object is expected and fine.
- ${portionBasis}
- Numbers must be plain numbers (no units, no ranges, no text).
- Always return valid JSON and nothing else.`;
}
