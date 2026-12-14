import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog } from '../src/catalog.ts';
import { en } from '../src/i18n/en.ts';
import { es } from '../src/i18n/es.ts';
import { day, empty, merge, startSession } from '../src/model.ts';
import { progress } from '../src/progress.ts';
import { estimateEnergy, snapshotSchema, trainingMetrics } from '../src/training.ts';

const now = new Date(2026, 9, 15, 15).getTime();
const hour = 3600000;
const session = startSession('Strength', ['press'], now - hour);
const weights = [
  { id: day(now), kg: 80, estimated: false, deleted: false, updated: now },
  { id: day(now + 24 * hour), kg: 50, estimated: false, deleted: false, updated: now },
  { id: day(now - 24 * hour), kg: 65, estimated: false, deleted: false, updated: now },
];

test('The watch catalogue matches both languages, equipment, units and side multipliers', () => {
  const watch = JSON.parse(readFileSync('ios/App/Watch/Exercises.json', 'utf8'));
  assert.deepEqual(
    watch,
    catalog.map(({ id, name, group, weights, perSide, unit }) => ({
      id,
      name,
      group: { en: en[group], es: es[group] },
      weights,
      perSide,
      unit,
    })),
  );
});

test('Energy is net active energy at the last known weight, excluding missing, deleted and future weights', () => {
  assert.equal(estimateEnergy(session, weights, now), 210);
  assert.equal(estimateEnergy({ ...session, effort: 8, end: now }, weights, now + hour), 420);
  assert.equal(estimateEnergy(session, [{ ...weights[0], deleted: true }, weights[1]], now), undefined);
  assert.equal(estimateEnergy(session, weights, now - 2 * hour), 0);
});

test('Watch energy takes precedence even at zero. Live heart rate expires, averages remain', () => {
  const report = { state: 'watch' as const, readings: { kcal: 0, bpm: 105, average: 95, pulseAt: now } };
  const live = trainingMetrics(session, weights, now, report);
  assert.equal(live.estimated, false);
  assert.equal(live.kcal, 0);
  assert.equal(live.pulse, 105);
  assert.equal(trainingMetrics(session, weights, now + 31000, report).pulse, undefined);
  const completed = { ...session, end: now };
  assert.equal(trainingMetrics(completed, weights, now, report).pulse, undefined);
  const summary = progress([completed, { ...completed, id: 'plain' }, session], [], 'days7', now, 0, (s) =>
    trainingMetrics(s, weights, now, s.id === 'plain' ? undefined : report),
  );
  assert.equal(summary.activeEnergy, 210);
  assert.equal(summary.averagePulse, 95);
  assert.equal(summary.buckets.at(-1)?.averagePulse, 95);
});

test('Decode missing Swift optionals and never reopen, duplicate or resurrect a finished watch session', () => {
  const set = { id: 'w', exercise: 'press', at: now - 500, updated: now, kg: 10, reps: 12, deleted: false };
  const json = (exercise: string) => ({
    reports: {},
    inbox: {
      [session.id]: {
        token: 'a',
        workout: {
          ...session,
          end: undefined,
          sets: [{ ...set, exercise }],
          updated: now + 300,
        },
      },
    },
  });
  assert.equal(snapshotSchema.safeParse(json('unknown')).success, false);
  const active = snapshotSchema.parse(json('press')).inbox[session.id].workout;
  assert.equal(active.end, null);
  assert.equal(active.sets[0].rir, null);
  const other = { ...empty(), sessions: [active] };
  const done = { ...empty(), sessions: [{ ...session, end: now, updated: now }] };
  const merged = merge(done, other);
  assert.deepEqual(merge(merged, other), merged);
  assert.equal(merged.sessions[0].end, now);
  assert.equal(merged.sessions[0].sets.length, 1);
  assert.equal(
    merge(other, { ...done, sessions: [{ ...session, deleted: true }] }).sessions[0].deleted,
    true,
  );
});
