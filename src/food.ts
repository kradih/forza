import { gunzipSync } from 'fflate';
import { nutrients, type FoodEntry, type Nutrient, type WeightEntry } from './model.ts';

export type Food = Pick<FoodEntry, 'name' | 'unit' | 'barcode' | 'serving' | Nutrient>;
export type Portion = Pick<FoodEntry, 'amount' | 'unit' | Nutrient>;

// A blank label field is unknown. A declared zero must count towards completeness.
export function readNumber(raw: string) {
  const value = raw.trim().replace(',', '.');
  if (!value) return null;
  return /^(?:\d+|\d*\.\d{1,2})$/.test(value) ? Number(value) : NaN;
}

export function portionValue(food: Portion, key: Nutrient) {
  const value = food[key];
  return value === null ? null : (value * food.amount) / (food.unit === 'portion' ? 1 : 100);
}

export function dayTotals(entries: FoodEntry[]) {
  return nutrients.map((key) => {
    let count = 0;
    let sum = 0;
    for (const entry of entries) {
      const value = portionValue(entry, key);
      if (value !== null) {
        count++;
        sum += value;
      }
    }
    return {
      key,
      value: !count && entries.length ? null : sum,
      partial: count !== entries.length,
    };
  });
}

// Dates here are calendar keys, so elapsed days do not depend on DST transitions.
export function weightChart(weights: WeightEntry[]) {
  const points = weights.slice(0, 30).reverse();
  if (points.length < 2) return null;
  const first = points[0];
  const last = points[points.length - 1];
  const start = Date.parse(first.id);
  const duration = Date.parse(last.id) - start;
  const values = points.map((w) => w.kg);
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const plot = points.map((item) => ({
    item,
    x: 5 + (290 * (Date.parse(item.id) - start)) / duration,
    y: range ? 67 - (60 * (item.kg - low)) / range : 37,
  }));
  return { first, last, plot, delta: last.kg - first.kg, line: plot.map((p) => p.x + ',' + p.y).join(' ') };
}

export function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function parseRow(row: string): Food {
  const [barcode, name, unit, serving, kcal, protein, carbs, fat] = row.split('\t');
  return {
    barcode,
    name,
    unit: unit === 'ml' ? 'ml' : 'g',
    serving: Number(serving) || null,
    kcal: Number(kcal),
    protein: Number(protein),
    carbs: Number(carbs),
    fat: Number(fat),
  };
}

// The bundled file is sorted by 13-digit GTIN. Only materialize matching products.
export class FoodCatalog {
  private readonly rows: string[];

  constructor(bytes: Uint8Array) {
    this.rows = new TextDecoder().decode(gunzipSync(bytes)).trimEnd().split('\n');
  }

  lookup(code: string): Food | undefined {
    const key = code.padStart(13, '0');
    let lo = 0;
    let hi = this.rows.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const barcode = this.rows[mid].slice(0, 13);
      if (barcode === key) return { ...parseRow(this.rows[mid]), barcode: code };
      if (barcode < key) lo = mid + 1;
      else hi = mid;
    }
    return undefined;
  }

  search(query: string) {
    const terms = fold(query).split(/\s+/);
    const results: Food[] = [];
    for (const row of this.rows) {
      const title = fold(row.slice(14, row.indexOf('\t', 14)));
      if (terms.every((term) => title.includes(term))) results.push(parseRow(row));
      if (results.length === 30) break;
    }
    return results;
  }
}
