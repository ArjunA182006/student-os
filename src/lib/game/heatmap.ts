import { lastNDays } from '../dates';
import type { Database, ISODate } from '../types';
import { dayProgress } from './habits';

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatmapCell {
  date: ISODate;
  /** 0–1 */
  score: number;
  level: HeatLevel;
  habitsDone: number;
  habitsTotal: number;
  /** Sessions, problems, revisions, topics and milestones that day. */
  activities: number;
  /** A streak freeze was spent on this day. */
  frozen: boolean;
}

export function heatLevel(score: number): HeatLevel {
  if (score <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil(score * 4 - 1e-9))) as HeatLevel;
}

/** One cell per day, oldest first, ending today. */
export function computeHeatmap(db: Database, today: ISODate, days = 90): HeatmapCell[] {
  const activity = new Map<ISODate, number>();
  const count = (date: ISODate | undefined) => {
    if (date) activity.set(date, (activity.get(date) ?? 0) + 1);
  };
  for (const s of db.workoutSessions) count(s.date);
  for (const p of db.problems) {
    count(p.solvedOn);
    for (const r of p.reviews) count(r.doneOn);
  }
  for (const s of db.semesters)
    for (const c of s.courses) for (const b of c.bosses) for (const t of b.topics) count(t.doneOn);
  for (const t of db.tracks) for (const m of t.milestones) count(m.doneOn);

  const frozen = new Set(db.freezes.usedOn);
  return lastNDays(today, days).map((date) => {
    const { done, total } = dayProgress(db, date);
    const activities = activity.get(date) ?? 0;
    const score = 0.6 * (total ? done / total : 0) + 0.4 * Math.min(1, activities / 3);
    return {
      date,
      score,
      level: heatLevel(score),
      habitsDone: done,
      habitsTotal: total,
      activities,
      frozen: frozen.has(date),
    };
  });
}
