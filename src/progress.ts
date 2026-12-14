import { estimate, setsOf, total, type PainEntry, type Series, type Session } from './model.ts';

export const periods = ['days7', 'weeks8', 'months6'] as const;
export type Period = (typeof periods)[number];

function average(values: number[]) {
  return values.length ? Math.round((values.reduce((sum, n) => sum + n, 0) * 10) / values.length) / 10 : null;
}

type Measurements = (session: Session) => { kcal?: number; average?: number };
type Workout = { session: Session; sets: Series[] };

export function progress(
  sessions: Session[],
  entries: PainEntry[],
  period: Period,
  now: number,
  page = 0,
  measurements?: Measurements,
  exercise?: string,
) {
  const count = { days7: 7, weeks8: 8, months6: 6 }[period];
  // Local calendar boundaries keep midnight correct when the clocks change.
  function boundary(offset: number) {
    offset += page * count;
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    if (period === 'months6') d.setMonth(d.getMonth() + offset, 1);
    else if (period === 'weeks8') d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
    else d.setDate(d.getDate() + offset);
    return d.getTime();
  }
  const start = boundary(1 - count);
  const end = boundary(1);
  const workouts = sessions
    .filter((s) => !s.deleted && s.end !== null && s.start >= start && s.start < end)
    .map((session) => ({ session, sets: setsOf(session, exercise) }))
    .filter((w) => !exercise || w.sets.length > 0);
  // Pain, effort and sensor readings refer to whole sessions or standalone entries.
  const pain = exercise ? [] : entries.filter((p) => !p.deleted && p.at >= start && p.at < end);
  function summarize(rows: Workout[], logs: PainEntry[]) {
    const sets = rows.flatMap((w) => w.sets);
    const values = !exercise && measurements ? rows.map(({ session }) => measurements(session)) : [];
    const energy = values.flatMap((v) => v.kcal ?? []);
    const max = (value: (s: Series) => number) =>
      exercise && sets.length ? sets.reduce((best, s) => Math.max(best, value(s)), 0) : null;
    return {
      sessions: rows.length,
      sets: sets.length,
      volume: total(sets),
      activeEnergy: energy.length ? energy.reduce((a, b) => a + b, 0) : null,
      averagePulse: average(values.flatMap((v) => v.average ?? [])),
      averageEffort: exercise ? null : average(rows.flatMap(({ session }) => session.effort ?? [])),
      averagePain: average(logs.map((p) => p.score)),
      maxWeight: max((s) => s.kg),
      estimated: max(estimate) || null,
      // Only a single exercise has a consistent unit and convention for sides.
      bestCount: max((s) => s.reps),
      totalCount: exercise ? sets.reduce((sum, s) => sum + s.reps, 0) : null,
    };
  }
  const buckets = Array.from({ length: count }, (_, i) => {
    const from = boundary(i + 1 - count);
    const until = boundary(i + 2 - count);
    return {
      from,
      until,
      ...summarize(
        workouts.filter(({ session }) => session.start >= from && session.start < until),
        pain.filter((p) => p.at >= from && p.at < until),
      ),
    };
  });
  return { ...summarize(workouts, pain), buckets, pain, workouts, start, end };
}
