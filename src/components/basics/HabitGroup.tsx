import { Moon, Sun } from 'lucide-react';
import { CheckRow, cx } from '@/components/ui';
import { activeHabits, formatDate, habitStrip, isHabitDone, XP, type Actions, type HabitDay } from '@/lib/store';
import type { Database, HabitSlot, ISODate } from '@/lib/types';

export const SLOTS: readonly { slot: HabitSlot; name: string }[] = [
  { slot: 'AM', name: 'Morning' },
  { slot: 'PM', name: 'Night' },
];

export function SlotHeading({ slot, count }: { slot: HabitSlot; count?: string }) {
  const Icon = slot === 'AM' ? Sun : Moon;
  return (
    <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted">
      <Icon size={16} aria-hidden className={slot === 'AM' ? 'text-amber' : 'text-craft'} />
      {SLOTS.find((s) => s.slot === slot)?.name}
      {count && <span className="tabular ml-auto text-xs">{count}</span>}
    </h3>
  );
}

/** Rendered inside the row's button, so it only uses spans. */
function WeekStrip({ days }: { days: HabitDay[] }) {
  const active = days.filter((d) => d.active);
  return (
    <span className="mt-1.5 flex gap-1.5">
      <span className="sr-only">
        Done on {active.filter((d) => d.done).length} of the last {active.length} {active.length === 1 ? 'day' : 'days'}
      </span>
      {days.map((d) => (
        <span key={d.date} aria-hidden className="flex w-4 flex-col items-center gap-0.5">
          <span
            className={cx(
              'size-3 rounded-sm border',
              !d.active ? 'border-dashed border-line-strong' : d.done ? 'border-vit bg-vit' : 'border-line-strong bg-raised',
            )}
          />
          <span className="text-[10px] leading-3 text-faint">{formatDate(d.date, { weekday: 'narrow' })}</span>
        </span>
      ))}
    </span>
  );
}

export interface HabitGroupProps {
  db: Database;
  today: ISODate;
  slot: HabitSlot;
  onToggle: Actions['toggleHabit'];
  /** Show each habit's last 7 days. */
  showWeek?: boolean;
}

/** One slot's habits for today, one tap each. Renders nothing when the slot is empty. */
export function HabitGroup({ db, today, slot, onToggle, showWeek }: HabitGroupProps) {
  const habits = activeHabits(db, today, slot);
  if (!habits.length) return null;
  const done = habits.filter((h) => isHabitDone(db, h.id, today)).length;
  return (
    <div className="min-w-0">
      <SlotHeading slot={slot} count={`${done}/${habits.length}`} />
      <ul className="space-y-2">
        {habits.map((h) => (
          <li key={h.id}>
            <CheckRow
              checked={isHabitDone(db, h.id, today)}
              onCheckedChange={(next) => onToggle({ habitId: h.id, date: today, done: next })}
              label={h.name}
              leading={h.icon}
              trailing={`+${XP.habit} XP`}
              description={showWeek ? <WeekStrip days={habitStrip(db, h, today)} /> : undefined}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
