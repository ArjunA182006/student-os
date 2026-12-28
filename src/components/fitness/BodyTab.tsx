'use client';

import { Scale, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button, Card, EmptyState, IconButton, Input, NumberInput, SectionHeader, Segmented, StatChip } from '@/components/ui';
import { addDays, formatDate, isISODate, relativeDay, weightTrend, type Actions, type WeightPoint } from '@/lib/store';
import type { Database, ISODate } from '@/lib/types';
import { TrendChart } from './TrendChart';
import { useConfirm } from './useConfirm';

const RANGES = [{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: 'all', label: 'All' }] as const;
type Range = (typeof RANGES)[number]['value'];
const PAGE = 7;

/**
 * Change of the 7-day average over about `days` days. The starting point may be up to a week
 * older than that; null when there is none, rather than comparing with something unrelated.
 */
function trendChange(points: WeightPoint[], days: number): number | null {
  const last = points.at(-1);
  if (!last) return null;
  const wanted = addDays(last.date, -days);
  const oldest = addDays(wanted, -7);
  const start = points.findLast((p) => p.date <= wanted && p.date >= oldest);
  return start ? last.avg7 - start.avg7 : null;
}
const formatChange = (n: number | null) => {
  if (n === null) return 'Not enough data';
  const rounded = Number(n.toFixed(1));
  return rounded === 0 ? 'No change' : `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} kg`;
};

export function BodyTab({ db, today, actions }: { db: Database; today: ISODate; actions: Actions }) {
  const [range, setRange] = useState<Range>('30');
  const [limit, setLimit] = useState(PAGE);
  const [confirm, confirmDialog] = useConfirm();
  const all = weightTrend(db, today);
  const shown = range === 'all' ? all : weightTrend(db, today, Number(range));
  const latest = all.at(-1);
  const entries = [...all].reverse();

  return (
    <div className="space-y-4">
      <LogWeight db={db} today={today} actions={actions} />
      {latest && (
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <StatChip label="Latest" value={`${latest.kg} kg`} hint={relativeDay(latest.date, today)} />
          <StatChip label="7-day average" value={`${latest.avg7.toFixed(1)} kg`} />
          <StatChip label="Over 7 days" value={formatChange(trendChange(all, 7))} />
          <StatChip label="Over 30 days" value={formatChange(trendChange(all, 30))} />
        </div>
      )}
      <Card>
        <SectionHeader title="Weight trend" subtitle="Daily weight jumps around; follow the average." icon={Scale} tone="STR" />
        <Segmented label="Range" hideLabel className="mb-4" value={range} onValueChange={setRange} options={RANGES} />
        {shown.length ? (
          <TrendChart
            data={shown} unit="kg" label="Body weight over time"
            lines={[
              { key: 'kg', name: 'Weigh-in', tone: 'amber', pointsOnly: true },
              { key: 'avg7', name: '7-day average', tone: 'STR' },
            ]}
          />
        ) : (
          <EmptyState title={latest ? 'No weigh-ins in this range' : 'No weigh-ins yet'} className="py-4" />
        )}
      </Card>
      {entries.length > 0 && (
        <Card>
          <SectionHeader title="Weigh-ins" />
          <ul className="divide-y divide-line">
            {entries.slice(0, limit).map((w) => (
              <li key={w.date} className="flex min-h-12 items-center gap-3">
                <span className="min-w-0 flex-1 text-sm text-muted">
                  {formatDate(w.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
                <span className="tabular text-sm font-medium">{w.kg} kg</span>
                <IconButton
                  icon={Trash2} label={`Delete weigh-in of ${formatDate(w.date)}`}
                  onClick={() => confirm({
                    title: 'Delete weigh-in?', confirmLabel: 'Delete', onConfirm: () => actions.deleteBodyWeight({ date: w.date }),
                    description: `${w.kg} kg on ${formatDate(w.date)} is removed. Calorie targets that used it are recalculated.`,
                  })}
                />
              </li>
            ))}
          </ul>
          {entries.length > limit && (
            <Button variant="ghost" fullWidth className="mt-2" onClick={() => setLimit(limit + 30)}>Show more</Button>
          )}
        </Card>
      )}
      {confirmDialog}
    </div>
  );
}

function LogWeight({ db, today, actions }: { db: Database; today: ISODate; actions: Actions }) {
  const [kg, setKg] = useState<number | null>(null);
  const [picked, setPicked] = useState<ISODate | null>(null);
  const [saved, setSaved] = useState('');
  const date = picked ?? today;
  const existing = db.bodyWeights.find((w) => w.date === date);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!kg) return;
    actions.logBodyWeight({ kg, date });
    setSaved(`Saved ${kg} kg for ${formatDate(date)}.`);
    setKg(null);
    setPicked(null);
  };

  return (
    <Card tone="STR">
      <SectionHeader title={date === today ? "Today's weight" : `Weight on ${formatDate(date)}`} icon={Scale} tone="STR" />
      <form onSubmit={submit} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <NumberInput
          label="Weight" suffix="kg" min={20} max={400} value={kg} onValueChange={setKg}
          placeholder={String(existing?.kg ?? db.bodyWeights.at(-1)?.kg ?? '')}
        />
        <Input
          label="Date" type="date" max={today} value={date}
          onValueChange={(d) => setPicked(isISODate(d) && d < today ? d : null)}
        />
        <Button type="submit" variant="primary" tone="STR" disabled={!kg} className="col-span-2 sm:col-span-1">
          {existing ? 'Replace' : 'Save'}
        </Button>
      </form>
      <p role="status" className="mt-2 text-sm text-muted">
        {saved || (existing ? `Already logged: ${existing.kg} kg. Saving replaces it.` : '')}
      </p>
    </Card>
  );
}
