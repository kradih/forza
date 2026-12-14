import { z } from 'zod';
import { day, sessionSchema, type Session, type WeightEntry } from './model.ts';

// Swift's synthesized Codable omits nil keys. The journal requires explicit nulls.
const watchSession = z
  .looseObject({
    end: z.number().nullable().default(null),
    sets: z.array(z.looseObject({ rir: z.number().nullable().default(null) })),
  })
  .pipe(sessionSchema)
  .and(
    z.object({
      rest: z
        .object({ setID: z.string(), until: z.int().nonnegative(), updated: z.int().nonnegative() })
        .optional(),
    }),
  );

export const readingsSchema = z.object({
  bpm: z.int().positive().optional(),
  pulseAt: z.int().nonnegative().optional(),
  average: z.int().positive().optional(),
  peak: z.int().positive().optional(),
  kcal: z.int().nonnegative().optional(),
});

const reportSchema = z.object({
  state: z.enum(['phone', 'watch', 'waiting', 'saved', 'failed', 'discarded']),
  readings: readingsSchema,
});
export type Report = z.infer<typeof reportSchema>;
export const snapshotSchema = z.object({
  reports: z.record(z.string(), reportSchema),
  inbox: z.record(z.string(), z.object({ token: z.string(), workout: watchSession })),
});

export function estimateEnergy(session: Session, weights: WeightEntry[], now: number) {
  const date = day(session.start);
  let latest: WeightEntry | undefined;
  for (const entry of weights) {
    if (!entry.deleted && entry.id <= date && (!latest || entry.id > latest.id)) latest = entry;
  }
  if (!latest) return undefined;
  // Compendium 02054 and 02050. Subtract 1 MET to exclude resting expenditure.
  const met = (session.effort ?? 0) >= 8 ? 6 : 3.5;
  const minutes = Math.max(0, (session.end ?? now) - session.start) / 60000;
  return Math.round((((met - 1) * 3.5 * latest.kg) / 200) * minutes);
}

export function trainingMetrics(session: Session, weights: WeightEntry[], now: number, report?: Report) {
  const values = report?.readings;
  const recent = values?.pulseAt && now - values.pulseAt < 30000;
  return {
    pulse: !session.end && recent ? values.bpm : undefined,
    average: values?.average,
    peak: values?.peak,
    kcal: values?.kcal ?? estimateEnergy(session, weights, now),
    estimated: values?.kcal === undefined,
    state: report?.state,
  };
}
