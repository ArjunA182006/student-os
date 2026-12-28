import { lastNDays } from '../dates';
import type { Database, Habit, HabitSlot, ISODate } from '../types';

/** Active from the day it was created until the day before it was archived. */
export const isHabitActive = (habit: Habit, date: ISODate) =>
  habit.createdOn <= date && (!habit.archivedOn || habit.archivedOn > date);

/** Active habits on a date in display order (AM before PM), optionally for one slot. */
export function activeHabits(db: Database, date: ISODate, slot?: HabitSlot): Habit[] {
  return db.habits
    .filter((h) => isHabitActive(h, date) && (!slot || h.slot === slot))
    .sort((a, b) => a.slot.localeCompare(b.slot) || a.order - b.order);
}

export const isHabitDone = (db: Database, habitId: string, date: ISODate) =>
  db.habitLogs[date]?.includes(habitId) ?? false;

export interface DayProgress {
  done: number;
  total: number;
  /** All active habits ticked; false when there are none. */
  complete: boolean;
}

export function dayProgress(db: Database, date: ISODate): DayProgress {
  const log = db.habitLogs[date] ?? [];
  let done = 0;
  let total = 0;
  for (const h of db.habits) {
    if (!isHabitActive(h, date)) continue;
    total++;
    if (log.includes(h.id)) done++;
  }
  return { done, total, complete: total > 0 && done === total };
}

export interface HabitDay {
  date: ISODate;
  done: boolean;
  /** False before the habit existed or after it was archived. */
  active: boolean;
}

/** One habit's last `days` days, oldest first. */
export function habitStrip(db: Database, habit: Habit, today: ISODate, days = 7): HabitDay[] {
  return lastNDays(today, days).map((date) => ({
    date,
    done: isHabitDone(db, habit.id, date),
    active: isHabitActive(habit, date),
  }));
}

/** Archived habits that can be restored, newest first. */
export const restorableHabits = (db: Database): Habit[] =>
  db.habits
    .filter((h) => h.archivedOn && !h.restored)
    .sort((a, b) => (b.archivedOn ?? '').localeCompare(a.archivedOn ?? ''));
