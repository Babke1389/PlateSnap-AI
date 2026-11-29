import i18n from '../i18n';
import { FoodItem, MicronutrientValues } from './types';

// Open Food Facts: free, keyless database of packaged foods.
const OFF = 'https://world.openfoodfacts.org';
const TIMEOUT_MS = 15000;
const FIELDS = 'code,product_name,product_name_en,brands,nutriments,serving_size,serving_quantity,quantity';

export class ProductNotFoundError extends Error {
  constructor() {
    super(i18n.t('scan.notFound', "We couldn't find this product. You can add it from its nutrition label instead."));
    this.name = 'ProductNotFoundError';
  }
}

async function getJson(url: string): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'PlateSnapAI/1.0 (mobile app)' } });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(i18n.t('off.error', 'The product database is not responding ({{status}}).', { status: res.status }));
    return await res.json();
  } catch (err: any) {
    if (err?.name === 'AbortError') throw new Error(i18n.t('off.timeout', 'The product database took too long to answer. Try again.'));
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const r1 = (n: number) => Math.round(n * 10) / 10;

// Maps OFF per-100 g nutriments (grams, salt/sodium in g) to app micros.
function microsPer100(n: Record<string, number>): MicronutrientValues {
  const g = (k: string) => (typeof n[`${k}_100g`] === 'number' ? n[`${k}_100g`] : undefined);
  const out: MicronutrientValues = {};
  const set = (key: keyof MicronutrientValues, v: number | undefined, mult = 1) => {
    if (typeof v === 'number' && Number.isFinite(v)) out[key] = r1(v * mult);
  };
  set('saturatedFatG', g('saturated-fat'));
  set('transFatG', g('trans-fat'));
  set('fiberG', g('fiber'));
  set('sugarG', g('sugars'));
  set('cholesterolMg', g('cholesterol'), 1000);
  const sodium = g('sodium') ?? (g('salt') !== undefined ? g('salt')! / 2.5 : undefined);
  set('sodiumMg', sodium, 1000);
  set('potassiumMg', g('potassium'), 1000);
  set('calciumMg', g('calcium'), 1000);
  set('ironMg', g('iron'), 1000);
  set('magnesiumMg', g('magnesium'), 1000);
  set('zincMg', g('zinc'), 1000);
  set('vitaminCMg', g('vitamin-c'), 1000);
  set('vitaminDMcg', g('vitamin-d'), 1_000_000);
  set('vitaminAMcg', g('vitamin-a'), 1_000_000);
  return out;
}

function productToFood(p: any): FoodItem | null {
  const n = p?.nutriments ?? {};
  const kcal100: number | undefined =
    typeof n['energy-kcal_100g'] === 'number'
      ? n['energy-kcal_100g']
      : typeof n['energy_100g'] === 'number'
        ? n['energy_100g'] / 4.184
        : undefined;
  if (kcal100 === undefined) return null;
  const name = String(p.product_name || p.product_name_en || '').trim();
  if (!name) return null;
  const servingG = Number(p.serving_quantity) > 0 ? Number(p.serving_quantity) : undefined;
  const servingLabel = servingG ? String(p.serving_size || `${servingG} g`) : '100 g';
  const grams = servingG ?? 100;
  const f = grams / 100;
  const micros100 = microsPer100(n);
  const micros: MicronutrientValues = {};
  for (const [k, v] of Object.entries(micros100)) (micros as Record<string, number>)[k] = r1((v as number) * f);
  return {
    id: `off:${p.code}`,
    name,
    brand: p.brands ? String(p.brands).split(',')[0].trim() : undefined,
    barcode: p.code,
    emoji: '🛒',
    serving: { label: servingLabel, grams },
    servings: [{ label: servingLabel, grams }, ...(servingG ? [{ label: '100 g', grams: 100 }] : [])],
    calories: Math.round(kcal100 * f),
    proteinG: r1((n.proteins_100g ?? 0) * f),
    carbsG: r1((n.carbohydrates_100g ?? 0) * f),
    fatG: r1((n.fat_100g ?? 0) * f),
    micros,
  };
}

export async function lookupBarcodeFood(code: string): Promise<FoodItem> {
  const data = await getJson(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  if (!data || data.status !== 1 || !data.product) throw new ProductNotFoundError();
  const food = productToFood({ ...data.product, code });
  if (!food) throw new Error(i18n.t('scan.noFacts', "This product doesn't list nutrition facts. Scan its label instead."));
  return food;
}

// Full-text search of branded products.
export async function searchProducts(query: string, page = 1): Promise<FoodItem[]> {
  const q = encodeURIComponent(query.trim());
  if (!q) return [];
  const data = await getJson(
    `${OFF}/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=25&page=${page}&fields=${FIELDS}`
  );
  const products: any[] = data?.products ?? [];
  const out: FoodItem[] = [];
  const seen = new Set<string>();
  for (const p of products) {
    const f = productToFood(p);
    if (!f) continue;
    const key = `${f.name}|${f.brand ?? ''}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}
