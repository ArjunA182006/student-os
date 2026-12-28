import { activeHabits, dayProgress, habitStrip, lastNDays } from '@/lib/store';
import type { Database, Habit, ISODate } from '@/lib/types';

export interface HistoryDay {
  date: ISODate;
  done: number;
  total: number;
  /** Completion %; one of the two is always 0, so stacked bars get a colour each. */
  full: number;
  partial: number;
}

export function completionHistory(db: Database, today: ISODate, days: number): HistoryDay[] {
  return lastNDays(today, days).map((date) => {
    const { done, total, complete } = dayProgress(db, date);
    const percent = total ? Math.round((done / total) * 100) : 0;
    return { date, done, total, full: complete ? 100 : 0, partial: complete ? 0 : percent };
  });
}

export interface HabitRate {
  habit: Habit;
  done: number;
  days: number;
  /** null when there is no day to count yet. */
  percent: number | null;
}

/** Per habit, over the days it was active. Today only counts once it is ticked. */
export function habitRates(db: Database, today: ISODate, days: number): HabitRate[] {
  return activeHabits(db, today).map((habit) => {
    const counted = habitStrip(db, habit, today, days).filter((d) => d.active && (d.done || d.date !== today));
    const done = counted.filter((d) => d.done).length;
    return { habit, done, days: counted.length, percent: counted.length ? Math.round((done / counted.length) * 100) : null };
  });
}
