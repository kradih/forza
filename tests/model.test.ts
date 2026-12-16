import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog, exercises, matches } from '../src/catalog.ts';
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
  assert.equal(catalog.length, 60);
  assert.equal(new Set(catalog.map((e) => e.id)).size, catalog.length);
  assert.equal(new Set(catalog.map((e) => e.image)).size, catalog.length);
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

test('Core reúne las variantes y conserva el crunch y los giros rusos del diario', () => {
  const core = catalog.filter((e) => e.group === 'core');
  assert.equal(core.length, 14);
  for (const term of ['core', 'abs', 'abdomen', 'abdominales']) {
    assert.deepEqual(
      catalog.filter((e) => matches(e, term)),
      core,
    );
  }
  for (const [term, id] of Object.entries({
    'planchas normales': 'plancha',
    'planchas laterales': 'plancha-lateral',
    'side plank': 'plancha-lateral',
    'crunches normales': 'crunch',
    'encogimiento abdominal': 'crunch',
    'crunches laterales': 'crunch-lateral',
    'elevaciones de piernas': 'elevacion-piernas',
    'boat pose': 'barco',
    'giros rusos': 'ruso',
  })) {
    assert.ok(matches(exercises[id], term), term);
  }
  assert.deepEqual(
    core.filter((e) => e.unit === 'seconds').map((e) => e.id),
    ['plancha', 'plancha-lateral', 'plancha-alta', 'plancha-inversa', 'barco', 'hollow'],
  );
  assert.ok(exercises['plancha-lateral'].perSide);
  assert.equal(volume(entry('1', 5, 8, 'crunch-lateral')), 80);
});

test('Los segundos se conservan al importar y dan récords por lastre sin sumar volumen ni 1RM', () => {
  const hold = (id: string, kg: number, seconds: number) => entry(id, kg, seconds, 'plancha-lateral');
  const data = backup(hold('1', 0, 60), hold('2', 5, 8), hold('3', 5, 6), hold('4', 5, 12));
  data.sessions[0].exercises = ['plancha-lateral'];
  const { sessions } = backupSchema.parse(JSON.parse(JSON.stringify(data)));
  const { records, medals } = compute(sessions);
  const record = records.get('plancha-lateral')!;
  assert.equal(record.bestByWeight.get(0)?.value, 60);
  assert.equal(record.bestByWeight.get(5)?.value, 12);
  assert.equal(record.mostReps.id, '1');
  assert.equal(record.heaviest.id, '4');
  assert.equal(record.volume, undefined);
  assert.equal(record.max, undefined);
  assert.deepEqual(medals.get('1'), ['duration']);
  assert.deepEqual(medals.get('2'), ['weight', 'duration']);
  assert.ok(!medals.has('3'));
  assert.deepEqual(medals.get('4'), ['duration']);
});

test('El volumen cuenta las mancuernas movidas y solo duplica las repeticiones anotadas por lado', () => {
  for (const [ex, n] of Object.entries({
    pullover: 120,
    extension: 120,
    copa: 120,
    hip: 120,
    ruso: 120,
    press: 240,
    remo1: 240,
    giro: 240,
    patada: 240,
    concentrado: 240,
    bulgara: 480,
    zancada: 480,
    rumano1: 480,
    subida: 480,
    flexion: 120,
  })) {
    assert.equal(volume(entry('1', 12, 10, ex)), n, ex);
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
  assert.equal(r.bestByWeight.get(12)?.value, 12);
  assert.equal(r.bestByWeight.get(13)?.value, 9);
  assert.equal(r.volume?.value, 522);
  assert.ok(!medals.has('2'));
  assert.deepEqual(medals.get('5'), ['repetitions', 'volume']);
  b.sets[1].deleted = true;
  assert.equal(compute([a, b]).records.get('press')?.volume?.value, 480);
  assert.equal(compute([a]).records.get('remo1')?.volume?.value, 112);
});
test('Cada récord conserva su serie y desempata por el otro valor', () => {
  const a = backup(entry('1', 18, 5), entry('2', 10, 15), entry('3', 40, 20, 'remo1')).sessions[0];
  const b = { ...backup(entry('4', 12.5, 15), entry('5', 18, 8)).sessions[0], id: 'b' };
  const press = () => compute([b, a]).records.get('press')!;
  assert.equal(press().mostReps.id, '4');
  assert.equal(press().heaviest.id, '5');
  b.sets[0].reps = 12;
  b.sets[1].deleted = true;
  assert.equal(press().mostReps.id, '2');
  assert.equal(press().heaviest.id, '1');
  a.deleted = true;
  assert.equal(press().mostReps.id, '4');
  assert.equal(press().heaviest.id, '4');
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

test('All exercises have bilingual names and cues, with searchable names in either language', () => {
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
