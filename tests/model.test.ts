import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog, matches } from '../src/catalog.ts';
import {
  backupSchema,
  compute,
  empty,
  estimate,
  merge,
  startSession,
  volume,
  type Series,
} from '../src/model.ts';

function entry(id: string, kg = 12, reps = 10, exercise = 'press'): Series {
  return {
    id,
    kg,
    reps,
    exercise,
    at: 100 + Number(id),
    updated: 100 + Number(id),
    rir: null,
    deleted: false,
  };
}
function backup(...sets: Series[]) {
  const s = { ...startSession('Prueba', ['press'], 100), sets, id: 'session' };
  return { ...empty(), sessions: [s] };
}

test('Catálogo e imágenes únicas y buscador sin tildes', () => {
  assert.equal(new Set(catalog.map((e) => e.id)).size, 48);
  assert.equal(new Set(catalog.map((e) => e.image)).size, 48);
  for (const e of catalog) assert.equal(readFileSync('public/' + e.image).toString('ascii', 8, 12), 'WEBP');
  for (const term of [
    'pajaros',
    'trapecio',
    'pistol',
    'pull-over',
    'press militar neutro',
    'supinacion',
    'bulgara',
    'curl nordico',
    'gemelos sentado',
  ]) {
    assert.ok(
      catalog.some((e) => matches(e, term)),
      term,
    );
  }
  backupSchema.parse(empty());
});

test('El volumen pondera implementos y lados, sin duplicar la carga del curl alterno', () => {
  for (const [ex, n] of Object.entries({
    press: 240,
    remo1: 240,
    giro: 240,
    bulgara: 480,
    copa: 120,
    flexion: 120,
  })) {
    assert.equal(volume(entry('1', 12, 10, ex)), n);
  }
  assert.equal(volume(entry('1', 0, 20, 'flexion')), 0);
});
test('1RM por mancuerna y límites', () => {
  assert.equal(estimate(entry('1', 12, 10)), 16);
  assert.equal(estimate(entry('1', 12, 1)), 12);
  assert.equal(estimate(entry('1', 12, 11)), 0);
  assert.equal(estimate(entry('1', 12, 4, 'dominada')), 0);
});
test('Récords independientes por sesión, peso y ejercicio, incluso tras correcciones', () => {
  const a = backup(entry('1'), entry('2'), entry('3', 7, 8, 'remo1')).sessions[0];
  const b = { ...backup(entry('4', 13, 9), entry('5', 12, 12)).sessions[0], id: 'b' };
  const { records, medals } = compute([b, a]);
  const r = records.get('press')!;
  assert.equal(r.kg?.value, 13);
  assert.equal(r.max?.value, 16.9);
  assert.equal(r.reps.get(12)?.value, 12);
  assert.equal(r.reps.get(13)?.value, 9);
  assert.equal(r.volume?.value, 522);
  assert.ok(!medals.has('2'));
  assert.deepEqual(medals.get('5'), ['repetitions', 'volume']);
  b.sets[1].deleted = true;
  assert.equal(compute([a, b]).records.get('press')?.volume?.value, 480);
  assert.equal(compute([a]).records.get('remo1')?.volume?.value, 112);
});
test('La fusión conserva series simultáneas y las eliminaciones sobreviven a copias antiguas', () => {
  const a = backup(entry('1'), entry('2'));
  const b = backup(entry('1'), entry('3', 15, 12, 'remo1'));
  b.sessions[0].sets[0].deleted = true;
  b.sessions[0].sets[0].updated++;
  const result = merge(a, b);
  assert.deepEqual(merge(b, a), result);
  assert.deepEqual(merge(result, a), result);
  assert.deepEqual(merge(result, b), result);
  assert.deepEqual(result.sessions[0].exercises, ['press', 'remo1']);
  assert.equal(result.sessions[0].sets.length, 3);
  assert.equal(result.sessions[0].sets[0].deleted, true);
  assert.equal(compute(result.sessions).records.get('press')?.volume?.value, 240);
});
test('Importar rechaza estructuras inválidas sin descartar los RIR de cero', () => {
  const data = backup({ ...entry('1'), rir: 0 });
  assert.equal(backupSchema.parse(data).sessions[0].sets[0].rir, 0);
  for (const invalid of [{ rir: -1 }, { kg: -2 }, { reps: 0 }, { exercise: '__proto__' }, { at: 1 }]) {
    assert.equal(backupSchema.safeParse(backup({ ...entry('1'), ...invalid })).success, false);
  }
});

test('All 48 exercises have bilingual names and cues, with searchable names in either language', () => {
  for (const exercise of catalog) {
    for (const language of ['en', 'es'] as const) {
      assert.ok(exercise.name[language].trim());
      assert.ok(exercise.cue[language].trim());
      assert.ok(matches(exercise, exercise.name[language]));
    }
  }
  for (const term of ['rear delt', 'calves', 'pull ups', 'bodyweight', 'hamstrings', 'biceps', 'pecho']) {
    assert.ok(
      catalog.some((e) => matches(e, term)),
      term,
    );
  }
});
