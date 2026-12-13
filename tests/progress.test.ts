import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupSchema, empty, merge, nameKey, startSession, type PainEntry } from '../src/model.ts';
import { progress } from '../src/progress.ts';

const today = new Date(2026, 2, 31, 14).getTime();
const pain: PainEntry = {
  id: 'outside',
  at: today,
  updated: today,
  deleted: false,
  area: 'ankle',
  session: null,
  side: 'leftSide',
  score: 0,
  notes: '',
  injury: false,
};

test('Legacy backups load with no pain entries and preserve custom routine names', () => {
  const { pain: _, ...old } = empty();
  old.routines[0].name = 'Empuje';
  delete old.routines[0].nameKey;
  const parsed = backupSchema.parse(old);
  assert.deepEqual(parsed.pain, []);
  assert.equal(nameKey(parsed.routines[0]), 'push');
  assert.equal(nameKey({ ...parsed.routines[0], updated: 2 }), undefined);
  assert.equal(nameKey({ ...parsed.routines[0], name: 'Upper body' }), undefined);
});

test('Ratings have bounds, a real zero is valid for pain and unknown areas are rejected', () => {
  const s = startSession();
  const valid = { ...empty(), sessions: [{ ...s, effort: 10, feeling: 'All done' }], pain: [pain] };
  assert.deepEqual(backupSchema.parse(valid).pain, [pain]);
  for (const effort of [0, -1, 11, 0.1]) {
    assert.equal(backupSchema.safeParse({ ...valid, sessions: [{ ...s, effort }] }).success, false);
  }
  for (const invalid of [
    { score: 11 },
    { score: -1 },
    { score: 1.5 },
    { area: 'unknown' },
    { side: 'x' },
    { notes: 'a'.repeat(301) },
  ]) {
    assert.equal(backupSchema.safeParse({ ...valid, pain: [{ ...pain, ...invalid }] }).success, false);
  }
});

test('Pain entries merge independently across devices and deletions survive imports', () => {
  const a = { ...empty(), pain: [pain] };
  const b = { ...empty(), pain: [{ ...pain, id: 'other', score: 5 }] };
  const merged = merge(a, b);
  assert.equal(merged.pain.length, 2);
  const updated = merge(merged, { ...a, pain: [{ ...pain, score: 6, updated: today + 1 }] });
  assert.equal(updated.pain[0].score, 6);
  const deleted = merge(updated, { ...a, pain: [{ ...pain, deleted: true, updated: today + 2 }] });
  assert.deepEqual(merge(deleted, merged), deleted);
});

test('Progress groups local days, weeks and months, excluding missing ratings and unfinished workouts', () => {
  const workout = {
    ...startSession('Morning', ['press'], today),
    end: today,
    effort: 7,
    sets: [
      {
        id: 'one',
        exercise: 'press',
        at: today,
        updated: today,
        kg: 10,
        reps: 12,
        rir: null,
        deleted: false,
      },
    ],
  };
  const earlier = new Date(2026, 2, 29, 1).getTime();
  const sessions = [
    workout,
    { ...workout, id: 'older', start: earlier, effort: null, sets: [] },
    { ...workout, deleted: true },
    { ...workout, end: null },
    { ...workout, start: new Date(2025, 6, 30).getTime() },
  ];
  const entries = [pain, { ...pain, score: 7, at: earlier }, { ...pain, score: 10, deleted: true }];
  const week = progress(sessions, entries, 'days7', today);
  assert.equal(week.sessions, 2);
  assert.equal(week.volume, 240);
  assert.equal(week.sets, 1);
  assert.equal(week.averageEffort, 7);
  assert.equal(week.averagePain, 3.5);
  assert.equal(week.buckets.at(-1)?.averagePain, 0);
  assert.equal(week.buckets.at(-2)?.averagePain, null);
  assert.equal(week.buckets.at(-3)?.averagePain, 7);
  const weeks = progress(sessions, entries, 'weeks8', today);
  assert.equal(weeks.buckets.at(-2)?.sessions, 1);
  assert.equal(weeks.buckets.at(-1)?.sessions, 1);
  assert.equal(new Date(weeks.start).getDay(), 1);
  const months = progress(sessions, entries, 'months6', today);
  assert.equal(months.buckets.at(-1)?.sessions, 2);
  assert.equal(new Date(months.start).getDate(), 1);
  assert.equal(progress(sessions, entries, 'months6', today, -1).sessions, 1);
});
