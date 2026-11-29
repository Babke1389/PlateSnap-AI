import i18n from '../i18n';
import { AiImage, appLanguageName, geminiJSON, groqJSON, hasGemini, hasGroq } from './aiClient';
import { parseMicros } from './ai-parsing';
import { NUTRIENT_KEYS, NUTRIENT_META } from './nutrients';
import { FoodItem, MicronutrientValues } from './types';

export class NothingRecognizedError extends Error {
  constructor() {
    super(i18n.t('ai.noFood', "We couldn't find any food here. Try a clearer photo or describe it in words."));
    this.name = 'NothingRecognizedError';
  }
}

export interface RecognizedItem {
  name: string;
  emoji?: string;
  portion: string;
  grams?: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  micros: MicronutrientValues;
}

export interface Recognition {
  mealName?: string;
  items: RecognizedItem[];
}

const MICRO_GUIDE = NUTRIENT_KEYS.map((k) => `${k} (${NUTRIENT_META[k].unit})`).join(', ');

function itemsPrompt(source: string, hint?: string): string {
  return `You are the food recognition engine of a calorie-counting app.
${source}
Split the meal into its separate foods and drinks (e.g. "chicken breast", "rice", "salad dressing"), each with a realistic portion.
Respond with ONLY one JSON object of this exact shape:
{"foodDetected": boolean, "mealName": string, "items": [{"name": string, "emoji": string, "portion": string, "grams": number, "calories": number, "proteinG": number, "carbsG": number, "fatG": number, "micros": {}}]}
Rules:
- Write "name", "portion" and "mealName" in ${appLanguageName()}. Names are short and generic (no brand unless clearly visible or stated).
- "portion" is a household measure with grams, e.g. "1 cup (158 g)" or "2 slices (50 g)". "grams" is the edible weight.
- "emoji" is one food emoji that fits the item.
- Numbers are plain numbers for the whole portion of that item. Macros in grams.
- "micros" holds your best estimate for these nutrients when you have a real basis: ${MICRO_GUIDE}. Leave out keys you can't estimate.
- Count cooking oil, butter, sauces and dressings as their own items when they are visible or mentioned.
- If there is no food or drink at all, return {"foodDetected": false, "mealName": "", "items": []}.${hint ? `\nThe user adds this hint about the meal: "${hint}". Use it to refine items and portions.` : ''}`;
}

function cleanItems(raw: any): Recognition {
  if (!raw || raw.foodDetected === false) throw new NothingRecognizedError();
  const items: RecognizedItem[] = (Array.isArray(raw.items) ? raw.items : [])
    .map((it: any) => ({
      name: String(it?.name ?? '').trim(),
      emoji: typeof it?.emoji === 'string' ? it.emoji.slice(0, 4) : undefined,
      portion: String(it?.portion ?? '').trim() || '1 serving',
      grams: Number(it?.grams) > 0 ? Math.round(Number(it.grams)) : undefined,
      calories: Math.max(Math.round(Number(it?.calories) || 0), 0),
      proteinG: Math.max(Math.round((Number(it?.proteinG) || 0) * 10) / 10, 0),
      carbsG: Math.max(Math.round((Number(it?.carbsG) || 0) * 10) / 10, 0),
      fatG: Math.max(Math.round((Number(it?.fatG) || 0) * 10) / 10, 0),
      micros: parseMicros(it?.micros),
    }))
    .filter((it: RecognizedItem) => it.name);
  if (!items.length) throw new NothingRecognizedError();
  return { mealName: typeof raw.mealName === 'string' ? raw.mealName : undefined, items };
}

export async function recognizeText(description: string): Promise<Recognition> {
  const prompt = itemsPrompt(`The user describes what they ate in words (any language): "${description.replace(/"/g, "'")}"`);
  if (hasGroq()) return cleanItems(await groqJSON<any>(prompt, 'Return the JSON now.'));
  return cleanItems(await geminiJSON<any>(prompt));
}

export async function recognizePhoto(base64: string, mime: string, hint?: string): Promise<Recognition> {
  if (!hasGemini()) throw new Error(i18n.t('ai.noVision', 'Photo recognition is not set up in this build.'));
  return cleanItems(await geminiJSON<any>(itemsPrompt('You get a photo of a meal (or possibly not food at all).', hint), { base64, mime }));
}

export function itemToFood(it: RecognizedItem, idx: number): FoodItem {
  return {
    id: `ai:${Date.now()}:${idx}`,
    name: it.name,
    emoji: it.emoji,
    serving: { label: it.portion, grams: it.grams },
    servings: it.grams ? [{ label: it.portion, grams: it.grams }, { label: '100 g', grams: 100 }] : undefined,
    calories: it.calories,
    proteinG: it.proteinG,
    carbsG: it.carbsG,
    fatG: it.fatG,
    micros: it.micros,
  };
}

// ---- Nutrition label --------------------------------------------------------

export interface LabelData {
  name: string;
  brand: string;
  servingLabel: string;
  servingGrams?: number;
  calories: number;
  fatG: number;
  saturatedFatG?: number;
  transFatG?: number;
  cholesterolMg?: number;
  sodiumMg?: number;
  carbsG: number;
  fiberG?: number;
  sugarG?: number;
  proteinG: number;
  vitaminDMcg?: number;
  calciumMg?: number;
  ironMg?: number;
  potassiumMg?: number;
}

export async function readLabel(base64: string, mime: string): Promise<LabelData> {
  const prompt = `Read the nutrition facts label in this photo (any country's format).
Return ONLY JSON: {"isLabel": boolean, "name": string, "brand": string, "servingLabel": string, "servingGrams": number, "calories": number, "fatG": number, "saturatedFatG": number, "transFatG": number, "cholesterolMg": number, "sodiumMg": number, "carbsG": number, "fiberG": number, "sugarG": number, "proteinG": number, "vitaminDMcg": number, "calciumMg": number, "ironMg": number, "potassiumMg": number}
- Values are for ONE serving as printed. If the label only shows per 100 g/ml, use servingLabel "100 g" and servingGrams 100.
- If energy is only in kJ, convert to kcal (divide by 4.184). If only salt is given, sodiumMg = salt g × 400.
- Use 0 for values not on the label; name/brand may be "" if not visible. Write servingLabel in ${appLanguageName()}.
- If the photo is not a nutrition label, return {"isLabel": false}.`;
  const raw = await geminiJSON<any>(prompt, { base64, mime });
  if (!raw || raw.isLabel === false) throw new Error(i18n.t('ai.noLabel', "We couldn't read a nutrition label. Hold the camera closer and avoid glare."));
  const n = (v: unknown) => Math.max(Math.round((Number(v) || 0) * 10) / 10, 0);
  return {
    name: String(raw.name ?? ''),
    brand: String(raw.brand ?? ''),
    servingLabel: String(raw.servingLabel || '1 serving'),
    servingGrams: Number(raw.servingGrams) > 0 ? Number(raw.servingGrams) : undefined,
    calories: Math.round(n(raw.calories)),
    fatG: n(raw.fatG),
    saturatedFatG: n(raw.saturatedFatG),
    transFatG: n(raw.transFatG),
    cholesterolMg: n(raw.cholesterolMg),
    sodiumMg: n(raw.sodiumMg),
    carbsG: n(raw.carbsG),
    fiberG: n(raw.fiberG),
    sugarG: n(raw.sugarG),
    proteinG: n(raw.proteinG),
    vitaminDMcg: n(raw.vitaminDMcg),
    calciumMg: n(raw.calciumMg),
    ironMg: n(raw.ironMg),
    potassiumMg: n(raw.potassiumMg),
  };
}

// ---- Restaurant menu --------------------------------------------------------

export interface MenuDish {
  name: string;
  description?: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fit: 'best' | 'good' | 'limit';
  tip?: string;
}

export interface MenuResult {
  restaurant?: string;
  summary: string;
  dishes: MenuDish[];
}

function menuPrompt(caloriesLeft: number, goal: string): string {
  return `You are a dietitian helping a user order at a restaurant.
They have about ${Math.max(Math.round(caloriesLeft), 0)} calories left today and their goal is: ${goal}.
Estimate calories and macros for the dishes on this menu (typical restaurant portions) and rate each one: "best" (fits the budget and goal well), "good" (okay with small changes), or "limit" (heavy; eat rarely or share).
Return ONLY JSON: {"isMenu": boolean, "restaurant": string, "summary": string, "dishes": [{"name": string, "description": string, "calories": number, "proteinG": number, "carbsG": number, "fatG": number, "fit": "best"|"good"|"limit", "tip": string}]}
- Write summary, descriptions and tips in ${appLanguageName()}; keep dish names as printed.
- "summary" is 2-3 sentences recommending what to order. "tip" is one short ordering tip per dish (e.g. "ask for dressing on the side").
- List up to 15 dishes, best fits first. If this is not a menu, return {"isMenu": false}.`;
}

function cleanMenu(raw: any): MenuResult {
  if (!raw || raw.isMenu === false) throw new Error(i18n.t('ai.noMenu', "We couldn't read a menu here. Try a sharper photo of the menu page."));
  const dishes: MenuDish[] = (Array.isArray(raw.dishes) ? raw.dishes : [])
    .map((d: any) => ({
      name: String(d?.name ?? '').trim(),
      description: d?.description ? String(d.description) : undefined,
      calories: Math.max(Math.round(Number(d?.calories) || 0), 0),
      proteinG: Math.max(Math.round(Number(d?.proteinG) || 0), 0),
      carbsG: Math.max(Math.round(Number(d?.carbsG) || 0), 0),
      fatG: Math.max(Math.round(Number(d?.fatG) || 0), 0),
      fit: d?.fit === 'best' || d?.fit === 'limit' ? d.fit : 'good',
      tip: d?.tip ? String(d.tip) : undefined,
    }))
    .filter((d: MenuDish) => d.name);
  if (!dishes.length) throw new Error(i18n.t('ai.noMenu', "We couldn't read a menu here. Try a sharper photo of the menu page."));
  return { restaurant: raw.restaurant ? String(raw.restaurant) : undefined, summary: String(raw.summary ?? ''), dishes };
}

export async function analyzeMenuPhotos(images: AiImage[], caloriesLeft: number, goal: string): Promise<MenuResult> {
  if (!hasGemini()) throw new Error(i18n.t('ai.noVision', 'Photo recognition is not set up in this build.'));
  return cleanMenu(await geminiJSON<any>(menuPrompt(caloriesLeft, goal), images));
}

export async function analyzeMenuText(text: string, caloriesLeft: number, goal: string): Promise<MenuResult> {
  const prompt = `${menuPrompt(caloriesLeft, goal)}\n\nMenu text:\n${text.slice(0, 12000)}`;
  if (hasGroq()) return cleanMenu(await groqJSON<any>(prompt, 'Return the JSON now.'));
  return cleanMenu(await geminiJSON<any>(prompt));
}

// Pulls readable text out of a restaurant web page for the menu analyzer.
export async function fetchPageText(url: string): Promise<string> {
  const full = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  const res = await fetch(full);
  if (!res.ok) throw new Error(i18n.t('ai.pageFailed', "Couldn't open that page ({{status}}).", { status: res.status }));
  const html = await res.text();
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---- Exercise ----------------------------------------------------------------

export interface RecognizedExercise {
  activityId?: string;
  name: string;
  minutes: number;
  calories: number;
  distanceKm?: number;
}

export async function recognizeExercise(text: string, weightKg: number, catalog: { id: string; name: string; met: number }[]): Promise<RecognizedExercise[]> {
  const list = catalog.map((a) => `${a.id} = ${a.name} (MET ${a.met})`).join('\n');
  const prompt = `The user describes exercise they did (any language): "${text.replace(/"/g, "'")}".
Their body weight is ${Math.round(weightKg)} kg.
Match each activity to the closest id from this catalog when one fits:
${list}
Return ONLY JSON: {"items": [{"activityId": string | null, "name": string, "minutes": number, "calories": number, "distanceKm": number | null}]}
- "name" in ${appLanguageName()}. If the duration isn't stated, assume a typical session.
- calories = MET × weight kg × hours, using the matched activity's MET (or your best MET estimate).
- If nothing describes physical activity, return {"items": []}.`;
  const raw = hasGroq() ? await groqJSON<any>(prompt, 'Return the JSON now.') : await geminiJSON<any>(prompt);
  const items: RecognizedExercise[] = (Array.isArray(raw?.items) ? raw.items : [])
    .map((x: any) => ({
      activityId: typeof x?.activityId === 'string' && catalog.some((a) => a.id === x.activityId) ? x.activityId : undefined,
      name: String(x?.name ?? '').trim(),
      minutes: Math.max(Math.round(Number(x?.minutes) || 0), 0),
      calories: Math.max(Math.round(Number(x?.calories) || 0), 0),
      distanceKm: Number(x?.distanceKm) > 0 ? Math.round(Number(x.distanceKm) * 10) / 10 : undefined,
    }))
    .filter((x: RecognizedExercise) => x.name && x.minutes > 0);
  if (!items.length) throw new Error(i18n.t('ai.noExercise', "We couldn't recognize any exercise. Try something like \"40 min brisk walk\"."));
  return items;
}

// ---- Recipe import -------------------------------------------------------------

export interface ImportedRecipe {
  name: string;
  servings: number;
  emoji?: string;
  ingredients: RecognizedItem[];
  steps: string[];
}

export async function importRecipe(pageText: string): Promise<ImportedRecipe> {
  const prompt = `Extract the recipe from this web page text and estimate nutrition for each ingredient (for the whole recipe amount).
Return ONLY JSON: {"isRecipe": boolean, "name": string, "servings": number, "emoji": string, "ingredients": [{"name": string, "portion": string, "grams": number, "calories": number, "proteinG": number, "carbsG": number, "fatG": number, "micros": {}}], "steps": string[]}
- Keep the recipe's own ingredient amounts in "portion". Write name, portions and steps in ${appLanguageName()}.
- "micros" may include: ${MICRO_GUIDE}; leave out keys you can't estimate.
- If the page has no recipe, return {"isRecipe": false}.

Page text:
${pageText.slice(0, 14000)}`;
  const raw = hasGroq() ? await groqJSON<any>(prompt, 'Return the JSON now.') : await geminiJSON<any>(prompt);
  if (!raw || raw.isRecipe === false) throw new Error(i18n.t('ai.noRecipe', "We couldn't find a recipe on that page."));
  const items = cleanItems({ foodDetected: true, items: raw.ingredients }).items;
  return {
    name: String(raw.name ?? '').trim() || i18n.t('recipeEdit.imported', 'Imported recipe'),
    servings: Math.max(1, Math.round(Number(raw.servings) || 1)),
    emoji: typeof raw.emoji === 'string' ? raw.emoji.slice(0, 4) : undefined,
    ingredients: items,
    steps: (Array.isArray(raw.steps) ? raw.steps : []).map((s: unknown) => String(s)).filter(Boolean),
  };
}
