import { setsOf, total, type PainEntry, type Session } from './model.ts';

export const periods = ['days7', 'weeks8', 'months6'] as const;
export type Period = (typeof periods)[number];

function average(values: number[]) {
  return values.length ? Math.round((values.reduce((sum, n) => sum + n, 0) * 10) / values.length) / 10 : null;
}

type Measurements = (session: Session) => { kcal?: number; average?: number };

function summary(sessions: Session[], entries: PainEntry[], measurements?: Measurements) {
  const values = measurements ? sessions.map(measurements) : [];
  const energy = values.flatMap((v) => v.kcal ?? []);
  const sets = sessions.flatMap((s) => setsOf(s));
  return {
    sessions: sessions.length,
    sets: sets.length,
    volume: total(sets),
    activeEnergy: energy.length ? energy.reduce((a, b) => a + b, 0) : null,
    averagePulse: average(values.flatMap((v) => v.average ?? [])),
    averageEffort: average(sessions.flatMap((s) => (s.effort == null ? [] : [s.effort]))),
    averagePain: average(entries.map((p) => p.score)),
  };
}

export function progress(
  sessions: Session[],
  entries: PainEntry[],
  period: Period,
  now: number,
  page = 0,
  measurements?: Measurements,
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
  const workouts = sessions.filter((s) => !s.deleted && s.end !== null && s.start >= start && s.start < end);
  const pain = entries.filter((p) => !p.deleted && p.at >= start && p.at < end);
  const buckets = Array.from({ length: count }, (_, i) => {
    const from = boundary(i + 1 - count);
    const until = boundary(i + 2 - count);
    return {
      from,
      until,
      ...summary(
        workouts.filter((s) => s.start >= from && s.start < until),
        pain.filter((p) => p.at >= from && p.at < until),
        measurements,
      ),
    };
  });
  return { ...summary(workouts, pain, measurements), buckets, pain, start, end };
}
