import { z } from 'zod';
import { en } from './i18n/en.ts';
import { es } from './i18n/es.ts';
import { exercises } from './catalog.ts';

const time = z.int().min(0).max(8640000000000000);
const identifier = z.string().regex(/^[a-zA-Z0-9-]{1,100}$/);
const code = z.string().refine((id) => Object.hasOwn(exercises, id));
const order = z.array(code).refine((ids) => new Set(ids).size === ids.length);
const meta = { id: identifier, updated: time, deleted: z.boolean() };
const setSchema = z.object({
  ...meta,
  exercise: code,
  at: time,
  kg: z.number().min(0).max(9999),
  // The v1 journal and watch share this count. The exercise fixes its unit for all sets.
  reps: z.int().min(1).max(9999),
  rir: z.int().min(0).max(10).nullable(),
});
export const bodyAreas = [
  'head',
  'neck',
  'shoulder',
  'chest',
  'upperBack',
  'lowerBack',
  'abs',
  'arm',
  'elbow',
  'forearm',
  'wrist',
  'hand',
  'hip',
  'glutes',
  'groin',
  'thigh',
  'knee',
  'shin',
  'calf',
  'ankle',
  'foot',
  'other',
] as const;
export const sides = ['leftSide', 'rightSide', 'both'] as const;
const notes = z.string().trim().max(300);
const painSchema = z.object({
  ...meta,
  at: time,
  session: identifier.nullable(),
  area: z.enum(bodyAreas),
  side: z.enum(sides).nullable(),
  score: z.int().min(0).max(10),
  injury: z.boolean(),
  notes,
});
export type PainEntry = z.infer<typeof painSchema>;
export const nutrients = ['kcal', 'protein', 'carbs', 'fat'] as const;
export type Nutrient = (typeof nutrients)[number];
export function validBarcode(value: string) {
  if (!/^(?:\d{8}|\d{12,13})$/.test(value) || /^0+$/.test(value)) return false;
  const sum = Array.from(value)
    .reverse()
    .reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0;
}

// Keep the label with each entry so catalogue changes never alter a past day.
const macro = z.number().min(0).max(10000).nullable();
export const foodSchema = z
  .object({
    ...meta,
    date: z.iso.date(),
    name: z.string().trim().min(1).max(160),
    barcode: z.string().refine((value) => !value || validBarcode(value)),
    unit: z.enum(['g', 'ml', 'portion']),
    amount: z.number().positive().max(100000),
    serving: z.number().positive().max(5000).nullable(),
    estimated: z.boolean(),
    kcal: z.number().min(0).max(100000).nullable(),
    protein: macro,
    carbs: macro,
    fat: macro,
  })
  .refine((food) => nutrients.some((key) => food[key] !== null))
  .refine(
    (food) =>
      food.unit === 'portion' ||
      ((food.kcal ?? 0) <= 1000 && [food.protein, food.carbs, food.fat].every((v) => (v ?? 0) <= 100)),
  );
export type FoodEntry = z.infer<typeof foodSchema>;

// One measurement per local calendar day, including after a folder merge.
export const weightSchema = z.object({
  ...meta,
  id: z.iso.date(),
  kg: z.number().positive().max(1000),
  estimated: z.boolean(),
});
export type WeightEntry = z.infer<typeof weightSchema>;
const template = {
  ...meta,
  name: z.string().trim().min(1).max(80),
  nameKey: z.enum(['freeWorkout', 'push', 'pull', 'legDay']).optional(),
  exercises: order,
};
export const sessionSchema = z
  .object({
    ...template,
    start: time,
    end: time.nullable(),
    effort: z.int().min(1).max(10).nullable().optional(),
    feeling: notes.optional(),
    sets: z.array(setSchema),
  })
  .refine(
    (s) =>
      (s.end === null || s.end >= s.start) &&
      s.sets.every((t) => t.at >= s.start && (s.end === null || s.end >= t.at)),
  );
const routineSchema = z.object({ ...template, cover: z.int().min(0).max(2) });
export const backupSchema = z.object({
  version: z.literal(1),
  sessions: z.array(sessionSchema),
  routines: z.array(routineSchema),
  pain: z.array(painSchema).default([]),
  foods: z.array(foodSchema).default([]),
  weights: z.array(weightSchema).default([]),
});
export type Backup = z.infer<typeof backupSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Series = z.infer<typeof setSchema>;
export type Routine = z.infer<typeof routineSchema>;

// Only label built-in routines from older backups when they have never been edited.
export function nameKey(item: Routine | Session) {
  if (item.nameKey || 'sets' in item || item.updated !== 0) return item.nameKey;
  if (item.id === 'push' && item.name === es.push) return 'push';
  if (item.id === 'pull' && item.name === es.pull) return 'pull';
  if (item.id === 'legs' && item.name === es.legDay) return 'legDay';
  return undefined;
}

export function empty(): Backup {
  return {
    version: 1,
    sessions: [],
    pain: [],
    foods: [],
    weights: [],
    routines: [
      {
        id: 'push',
        name: en.push,
        nameKey: 'push' as const,
        cover: 0,
        exercises: ['press', 'inclinado', 'prono', 'laterales', 'frances'],
      },
      {
        id: 'pull',
        name: en.pull,
        nameKey: 'pull' as const,
        cover: 1,
        exercises: ['remo1', 'remo2', 'pullover', 'pajaros', 'martillo', 'giro'],
      },
      {
        id: 'legs',
        name: en.legDay,
        nameKey: 'legDay' as const,
        cover: 2,
        exercises: ['copa', 'bulgara', 'rumano', 'zancada', 'gemelos', 'puente'],
      },
    ].map((r) => ({ ...r, updated: 0, deleted: false })),
  };
}

export function startSession(name = en.freeWorkout, ids: string[] = [], start = Date.now()): Session {
  return {
    id: uuid(),
    name,
    exercises: [...ids],
    sets: [],
    start,
    end: null,
    updated: start,
    deleted: false,
  };
}

// Updates to distinct sets must survive edits made offline on different devices.
type Versioned = { id: string; updated: number; deleted: boolean };
function latest<T extends Versioned>(a: T, b: T): T {
  if (a.updated !== b.updated) return a.updated > b.updated ? a : b;
  if (a.deleted !== b.deleted) return a.deleted ? a : b;
  return JSON.stringify(a) > JSON.stringify(b) ? a : b;
}
function union<T extends Versioned>(a: T[], b: T[], resolve = latest<T>): T[] {
  const values = new Map<string, T>();
  for (const value of [...a, ...b]) {
    const previous = values.get(value.id);
    values.set(value.id, previous ? resolve(previous, value) : value);
  }
  return [...values.values()];
}
export function merge(a: Backup, b: Backup): Backup {
  const sessions = union(a.sessions, b.sessions, (left, right) => {
    const sets = union(left.sets, right.sets).sort(byTime);
    const header = latest({ ...left, sets }, { ...right, sets });
    const ids = new Set(header.exercises);
    for (const set of sets) if (!set.deleted) ids.add(set.exercise);
    const last = sets.at(-1)?.at ?? header.start;
    // A disconnected device may log another set after the other device has finished.
    const end = left.end ?? right.end;
    return {
      ...header,
      deleted: left.deleted || right.deleted,
      exercises: [...ids],
      end: end === null ? null : Math.max(left.end ?? 0, right.end ?? 0, last),
    };
  });
  // IndexedDB can still contain older version 1 snapshots during an update.
  return {
    version: 1,
    sessions,
    routines: union(a.routines, b.routines),
    pain: union(a.pain ?? [], b.pain ?? []),
    foods: union(a.foods ?? [], b.foods ?? []),
    weights: union(a.weights ?? [], b.weights ?? []),
  };
}

export const byTime = (a: Series, b: Series) => a.at - b.at || a.id.localeCompare(b.id);
export const setsOf = (s: Session, id?: string) =>
  s.sets.filter((t) => !t.deleted && (!id || id === t.exercise)).sort(byTime);
export const decimal = (n: number) => Math.round(n * 100) / 100;
export function volume(t: Series) {
  const e = exercises[t.exercise];
  if (e.unit === 'seconds') return 0;
  return decimal(t.kg * t.reps * (e.weights || 1) * (e.perSide ? 2 : 1));
}
export function total(sets: Series[]) {
  return decimal(sets.reduce((sum, t) => sum + volume(t), 0));
}
// Epley estimates are per dumbbell. Lastre alone cannot estimate bodyweight 1RM.
export function estimate(t: Series) {
  const e = exercises[t.exercise];
  if (e.unit === 'seconds' || !e.weights || !t.kg || t.reps > 10) return 0;
  return t.reps === 1 ? t.kg : Math.round(t.kg * (1 + t.reps / 30) * 10) / 10;
}
export interface Mark {
  value: number;
  at: number;
  session: string;
}
export interface Records {
  kg?: Mark;
  max?: Mark;
  volume?: Mark;
  bestByWeight: Map<number, Mark>;
  mostReps: Series;
  heaviest: Series;
  last: Series;
}
export type Medal = 'weight' | 'oneRepMax' | 'repetitions' | 'duration' | 'volume';
export function compute(sessions: Session[]) {
  const records = new Map<string, Records>();
  const medals = new Map<string, Medal[]>();
  const totals = new Map<string, number>();
  const timeline = sessions
    .filter((s) => !s.deleted)
    .flatMap((s) => setsOf(s).map((set) => ({ session: s.id, set })))
    .sort((a, b) => byTime(a.set, b.set));
  for (const { session, set } of timeline) {
    const { at, kg, exercise, reps, id } = set;
    const r: Records = records.get(exercise) ?? {
      bestByWeight: new Map(),
      mostReps: set,
      heaviest: set,
      last: set,
    };
    // Keep each record paired with the other value from the same set.
    if (reps > r.mostReps.reps || (reps === r.mostReps.reps && kg > r.mostReps.kg)) r.mostReps = set;
    if (kg > r.heaviest.kg || (kg === r.heaviest.kg && reps > r.heaviest.reps)) r.heaviest = set;
    const pr: Medal[] = [];
    function beat(name: Medal, value: number, prev?: Mark) {
      if (value <= (prev?.value ?? 0)) return prev;
      pr.push(name);
      return { value, at, session };
    }
    r.kg = beat('weight', kg, r.kg);
    r.max = beat('oneRepMax', estimate(set), r.max);
    const metric = exercises[exercise].unit === 'seconds' ? 'duration' : 'repetitions';
    r.bestByWeight.set(kg, beat(metric, reps, r.bestByWeight.get(kg))!);
    const key = session + '/' + exercise;
    const sum = decimal((totals.get(key) ?? 0) + volume(set));
    totals.set(key, sum);
    // Mark crossing the prior session best once, not every successive set.
    if (r.volume?.session === session) r.volume = { ...r.volume, value: sum, at };
    else r.volume = beat('volume', sum, r.volume);
    if (pr.length) medals.set(id, pr);
    r.last = set;
    records.set(exercise, r);
  }
  return { records, medals };
}

export const day = (at: number) => new Date(at).toLocaleDateString('sv-SE');
export function timer(seconds: number) {
  const n = Math.floor(Math.max(0, seconds));
  const pad = (x: number) => String(x).padStart(2, '0');
  return (
    (n >= 3600 ? pad(Math.floor(n / 3600)) + ':' : '') + pad(Math.floor(n / 60) % 60) + ':' + pad(n % 60)
  );
}

// Some embedded WebViews expose random bytes but no randomUUID().
export function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = 0x40 | (bytes[6] & 15);
  bytes[8] = 0x80 | (bytes[8] & 63);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}
