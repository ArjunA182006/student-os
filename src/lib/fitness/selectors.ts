import { addDays } from '../dates';
import type { Database, ISODate, SetEntry, WorkoutSession } from '../types';

const key = (name: string) => name.trim().toLowerCase();
const newestFirst = (a: WorkoutSession, b: WorkoutSession) => b.date.localeCompare(a.date);

/** Newest first; sessions logged later on the same day come first. */
export const recentSessions = (db: Database, limit = Infinity): WorkoutSession[] =>
  [...db.workoutSessions].reverse().sort(newestFirst).slice(0, limit);

export const sessionsOn = (db: Database, date: ISODate) => db.workoutSessions.filter((s) => s.date === date);

export interface LastSets {
  sessionId: string;
  date: ISODate;
  sets: SetEntry[];
}

/**
 * The most recent sets for an exercise (name match ignores case), for progressive overload.
 * While editing a saved session pass its id as `excludeSessionId` and its date as `before`.
 */
export function lastSetsFor(
  db: Database,
  exercise: string,
  options: { excludeSessionId?: string; before?: ISODate } = {},
): LastSets | null {
  const wanted = key(exercise);
  if (!wanted) return null;
  for (const s of recentSessions(db)) {
    if (s.id === options.excludeSessionId || (options.before && s.date > options.before)) continue;
    const sets = s.exercises.filter((e) => key(e.name) === wanted).flatMap((e) => e.sets);
    if (sets.length) return { sessionId: s.id, date: s.date, sets };
  }
  return null;
}

const kg = (n: number) => `${Number(n.toFixed(2))}kg`;

/** '60kg × 8, 8, 7', or '60kg × 8 · 62.5kg × 6' when the weight changed. */
export function formatSets(sets: readonly SetEntry[]): string {
  const groups: { weightKg: number; reps: number[] }[] = [];
  for (const s of sets) {
    const last = groups.at(-1);
    if (last?.weightKg === s.weightKg) last.reps.push(s.reps);
    else groups.push({ weightKg: s.weightKg, reps: [s.reps] });
  }
  return groups
    .map((g) => `${g.weightKg > 0 ? kg(g.weightKg) : 'Bodyweight'} × ${g.reps.join(', ')}`)
    .join(' · ');
}

export interface ExercisePoint {
  date: ISODate;
  topWeightKg: number;
  /** Σ reps × weight */
  volumeKg: number;
  totalReps: number;
  /** Best estimated one-rep max (Epley). */
  e1rmKg: number;
}

/** One point per day the exercise was trained, oldest first. */
export function exerciseHistory(db: Database, exercise: string): ExercisePoint[] {
  const wanted = key(exercise);
  const byDate = new Map<ISODate, SetEntry[]>();
  for (const s of db.workoutSessions)
    for (const e of s.exercises)
      if (key(e.name) === wanted) byDate.set(s.date, [...(byDate.get(s.date) ?? []), ...e.sets]);
  return [...byDate]
    .filter(([, sets]) => sets.length)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, sets]) => ({
      date,
      topWeightKg: Math.max(...sets.map((s) => s.weightKg)),
      volumeKg: sets.reduce((n, s) => n + s.reps * s.weightKg, 0),
      totalReps: sets.reduce((n, s) => n + s.reps, 0),
      e1rmKg: Math.round(Math.max(...sets.map((s) => (s.reps === 1 ? s.weightKg : s.weightKg * (1 + s.reps / 30)))) * 10) / 10,
    }));
}

/** Every strength exercise that has been logged, alphabetical. */
export function exerciseNames(db: Database): string[] {
  const names = new Map<string, string>();
  for (const s of recentSessions(db))
    for (const e of s.exercises) if (!names.has(key(e.name))) names.set(key(e.name), e.name.trim());
  return [...names.values()].sort((a, b) => a.localeCompare(b));
}

export interface WeightPoint {
  date: ISODate;
  kg: number;
  /** Mean of the entries in the 7 days ending here. */
  avg7: number;
}

/** Body weight, oldest first; `days` limits it to a window ending today. */
export function weightTrend(db: Database, today: ISODate, days?: number): WeightPoint[] {
  const sorted = [...db.bodyWeights].sort((a, b) => a.date.localeCompare(b.date));
  const from = days ? addDays(today, 1 - days) : '';
  return sorted
    .filter((w) => w.date >= from)
    .map((w) => {
      const start = addDays(w.date, -6);
      const week = sorted.filter((x) => x.date >= start && x.date <= w.date);
      const avg = week.reduce((n, x) => n + x.kg, 0) / week.length;
      return { date: w.date, kg: w.kg, avg7: Math.round(avg * 100) / 100 };
    });
}

export const isNutritionCheckDone = (db: Database, checkId: string, date: ISODate) =>
  db.nutritionLogs[date]?.includes(checkId) ?? false;
