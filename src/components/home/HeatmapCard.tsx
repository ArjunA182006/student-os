'use client';

import { CalendarDays, Snowflake } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Card, cx, SectionHeader } from '@/components/ui';
import { formatDate, weekdayIndex, type HeatLevel, type HeatmapCell } from '@/lib/store';

const LEVEL: Record<HeatLevel, string> = {
  0: 'bg-raised', 1: 'bg-vit/25', 2: 'bg-vit/45', 3: 'bg-vit/70', 4: 'bg-vit',
};
const LEVELS: readonly HeatLevel[] = [0, 1, 2, 3, 4];
const CELL = 'grid size-4 shrink-0 place-items-center rounded xl:size-5';
const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];

interface Week {
  key: string;
  /** Seven slots, Monday first; null outside the range. */
  days: (HeatmapCell | null)[];
  month?: string;
}

function toWeeks(cells: readonly HeatmapCell[]): Week[] {
  if (!cells.length) return [];
  const lead = (weekdayIndex(cells[0].date) + 6) % 7;
  const slots: (HeatmapCell | null)[] = [...Array<null>(lead).fill(null), ...cells];
  while (slots.length % 7) slots.push(null);

  const weeks: Week[] = [];
  for (let i = 0; i < slots.length; i += 7) {
    const days = slots.slice(i, i + 7);
    const first = days.find((d) => d !== null);
    const starts = days.find((d) => d?.date.endsWith('-01')) ?? (i === 0 ? first : undefined);
    weeks.push({ key: first?.date ?? String(i), days, month: starts ? formatDate(starts.date, { month: 'short' }) : undefined });
  }
  // The opening month's label would run into the next one when only a week or so of it shows.
  if (weeks.slice(1, 3).some((w) => w.month)) weeks[0].month = undefined;
  return weeks;
}

function describe(c: HeatmapCell): string {
  const parts = [c.habitsTotal ? `${c.habitsDone} of ${c.habitsTotal} basics` : 'no basics tracked'];
  if (c.activities) parts.push(`${c.activities} other ${c.activities === 1 ? 'activity' : 'activities'}`);
  if (c.frozen) parts.push('streak freeze used');
  return `${formatDate(c.date, { weekday: 'short', day: 'numeric', month: 'short' })}: ${parts.join(', ')}`;
}

function Cell({ cell }: { cell: HeatmapCell }) {
  return (
    <div
      role="img"
      aria-label={describe(cell)}
      title={describe(cell)}
      className={cx(CELL, LEVEL[cell.level], cell.frozen && 'border border-int')}
    >
      {cell.frozen && <Snowflake size={11} strokeWidth={1} aria-hidden className={cell.level >= 3 ? 'text-bg' : 'text-int'} />}
    </div>
  );
}

export function HeatmapCard({ cells }: { cells: readonly HeatmapCell[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const activeDays = cells.filter((c) => c.level > 0).length;
  return (
    <Card>
      <SectionHeader icon={CalendarDays} tone="VIT" title="Consistency" subtitle={`Active on ${activeDays} of the last ${cells.length} days`} />
      <div ref={scroller} role="group" aria-label="Activity per day" tabIndex={0} className="overflow-x-auto overscroll-x-contain rounded-lg pb-1">
        <div className="flex w-max gap-1">
          <div aria-hidden className="flex w-6 flex-col gap-1 pt-5 text-[10px] text-faint">
            {DAY_LABELS.map((d, i) => <span key={i} className="flex h-4 items-center xl:h-5">{d}</span>)}
          </div>
          {toWeeks(cells).map((w) => (
            <div key={w.key} className="flex w-4 flex-col gap-1 xl:w-5">
              <span aria-hidden className="h-4 whitespace-nowrap text-[11px] leading-4 text-muted">{w.month}</span>
              {w.days.map((d, i) => (d ? <Cell key={d.date} cell={d} /> : <div key={i} className={CELL} />))}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="mr-1">Less</span>
          {LEVELS.map((l) => <span key={l} className={cx('size-3 rounded-sm', LEVEL[l])} />)}
          <span className="ml-1">More</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="grid size-4 place-items-center rounded bg-raised border border-int"><Snowflake size={11} strokeWidth={1} className="text-int" /></span>
          Streak freeze
        </span>
      </div>
    </Card>
  );
}
