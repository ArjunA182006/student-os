import { addDays, monthKey } from '../dates';
import type { Database, ISODate } from '../types';
import { dayProgress } from './habits';

export const MAX_FREEZES = 4;
export const FREEZES_PER_MONTH = 2;

/**
 * Consecutive kept days ending on `end`. A day is kept if all basics were done or a freeze was
 * used. Days on which no habit was active neither count nor break the run.
 */
function runEndingOn(db: Database, end: ISODate, frozen: ReadonlySet<ISODate>): number {
  if (!db.habits.length) return 0;
  const first = db.habits.reduce((d, h) => (h.createdOn < d ? h.createdOn : d), end);
  let run = 0;
  for (let date = end; date >= first; date = addDays(date, -1)) {
    const p = dayProgress(db, date);
    if (p.complete || frozen.has(date)) run++;
    else if (p.total > 0) break;
  }
  return run;
}

export interface StreakInfo {
  days: number;
  todayComplete: boolean;
}

/** An unfinished today never breaks the streak; it just is not counted yet. */
export function computeStreak(db: Database, today: ISODate): StreakInfo {
  const frozen = new Set(db.freezes.usedOn);
  const todayComplete = dayProgress(db, today).complete;
  return {
    days: runEndingOn(db, addDays(today, -1), frozen) + (todayComplete ? 1 : 0),
    todayComplete,
  };
}

/**
 * Settles every day since the last visit: grants the monthly freezes, then spends one on each
 * missed day that would break a live streak. Returns the same object if nothing changed.
 * The store runs it on load and whenever the date changes.
 */
export function rolloverFreezes(db: Database, today: ISODate): Database {
  const f = db.freezes;
  const newMonth = monthKey(today) > f.lastGrantMonth;
  if (!newMonth && f.lastRolloverOn >= today) return db;

  let balance = newMonth ? Math.max(f.balance, Math.min(MAX_FREEZES, f.balance + FREEZES_PER_MONTH)) : f.balance;
  const usedOn = [...f.usedOn];

  if (f.lastRolloverOn < today) {
    const frozen = new Set(usedOn);
    let live = runEndingOn(db, addDays(f.lastRolloverOn, -1), frozen) > 0;
    for (let date = f.lastRolloverOn; date < today; date = addDays(date, 1)) {
      const p = dayProgress(db, date);
      if (p.complete || frozen.has(date)) live = true;
      else if (p.total > 0 && live) {
        if (balance > 0) {
          balance--;
          usedOn.push(date);
          frozen.add(date);
        } else live = false;
      }
    }
  }
  return {
    ...db,
    freezes: {
      balance,
      lastGrantMonth: newMonth ? monthKey(today) : f.lastGrantMonth,
      usedOn,
      lastRolloverOn: f.lastRolloverOn > today ? f.lastRolloverOn : today,
    },
  };
}
