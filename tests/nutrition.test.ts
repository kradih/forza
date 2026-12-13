import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayTotals, FoodCatalog, portionValue, readNumber, weightChart } from '../src/food.ts';
import {
  backupSchema,
  empty,
  foodSchema,
  merge,
  validBarcode,
  weightSchema,
  type FoodEntry,
} from '../src/model.ts';

const food: FoodEntry = {
  id: 'one',
  date: '2026-03-29',
  deleted: false,
  updated: 1,
  estimated: false,
  barcode: '8480000209085',
  name: 'Yogur',
  unit: 'g',
  amount: 120,
  serving: 120,
  kcal: 51.67,
  protein: 10,
  carbs: 3.1,
  fat: 0.5,
};
const weight = { id: food.date, deleted: false, updated: 1, estimated: false, kg: 73.55 };

test('Bundled catalogue looks up GTINs and portion sizes without a network', () => {
  const catalog = new FoodCatalog(readFileSync('public/foods-es.bin'));
  const yogurt = catalog.lookup(food.barcode)!;
  assert.equal(yogurt.serving, 120);
  assert.equal(yogurt.unit, 'g');
  assert.equal(portionValue({ ...yogurt, amount: 120 }, 'protein'), 12);
  assert.equal(catalog.lookup('8410128010119')?.unit, 'ml');
  assert.equal(catalog.lookup('9999999999994'), undefined);
  assert.ok(catalog.search('iogurte proteina').some((item) => item.barcode === food.barcode));
  for (const code of ['96385074', '036000291452', food.barcode]) assert.ok(validBarcode(code));
  for (const code of ['', '00000000', '8480000209086', '1234', '9999x99999994'])
    assert.ok(!validBarcode(code));
});

test('Sum unrounded portions and distinguish incomplete totals from a known zero', () => {
  const quick: FoodEntry = {
    ...food,
    id: 'two',
    barcode: '',
    unit: 'portion',
    estimated: true,
    amount: 1.5,
    serving: null,
    kcal: 200,
    protein: null,
    carbs: 0,
    fat: null,
  };
  const totals = dayTotals([food, quick]);
  assert.equal(totals[0].value, 362.004);
  assert.deepEqual(totals[1], { key: 'protein', value: 12, partial: true });
  assert.equal(totals[2].partial, false);
  assert.equal(dayTotals([quick])[3].value, null);
  assert.equal(dayTotals([])[0].value, 0);
  assert.equal(readNumber('1,25'), 1.25);
  assert.ok(Number.isNaN(readNumber('-1')));
});

test('Invalid dates, negative macros, missing values and nonpositive weights are rejected', () => {
  assert.ok(foodSchema.safeParse(food).success);
  for (const change of [
    { date: '2026-02-30' },
    { amount: 0 },
    { protein: -2 },
    { fat: 101 },
    { barcode: '999' },
    { kcal: null, protein: null, carbs: null, fat: null },
  ]) {
    assert.equal(foodSchema.safeParse({ ...food, ...change }).success, false);
  }
  assert.equal(weightSchema.safeParse({ ...weight, kg: 0 }).success, false);
});

test('Old backups, independent food logs and one weight per day merge without resurrecting deletions', () => {
  const legacy = backupSchema.parse({ version: 1, routines: [], sessions: [] });
  assert.deepEqual(legacy.weights, []);
  assert.deepEqual(legacy.foods, []);
  const a = { ...empty(), foods: [food], weights: [weight] };
  const b = { ...empty(), foods: [{ ...food, id: 'other' }], weights: [{ ...weight, kg: 76, updated: 2 }] };
  const merged = merge(a, b);
  assert.equal(merged.foods.length, 2);
  assert.deepEqual(merged.weights, b.weights);
  const updated = merge(merged, {
    ...a,
    foods: [{ ...food, deleted: true, updated: 3 }],
    weights: [{ ...weight, deleted: true, updated: 3 }],
  });
  assert.deepEqual(merge(updated, a), updated);
  assert.equal(updated.weights[0].deleted, true);
  assert.equal(updated.foods[0].deleted, true);
});

test('Weight graph uses calendar days, including gaps and a flat trend', () => {
  assert.equal(weightChart([weight]), null);
  const trend = weightChart([{ ...weight, id: '2026-04-02' }, { ...weight, id: '2026-03-30' }, weight])!;
  assert.equal(trend.delta, 0);
  assert.equal(trend.plot[1].x, 77.5);
  assert.ok(trend.plot.every((p) => p.y === 37));
});
