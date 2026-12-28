'use client';

import { BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CHART, ProgressBar, SectionHeader, Segmented, TONES } from '@/components/ui';
import { formatDate } from '@/lib/store';
import type { Database, ISODate } from '@/lib/types';
import { completionHistory, habitRates } from './history';

type Range = '14' | '30';
const RANGES = [
  { value: '14', label: '14 days' },
  { value: '30', label: '30 days' },
] as const;

export function HistoryCard({ db, today }: { db: Database; today: ISODate }) {
  const [range, setRange] = useState<Range>('14');
  const days = Number(range);
  const data = completionHistory(db, today, days);
  const tracked = data.filter((d) => d.total > 0);
  const fullDays = tracked.filter((d) => d.full).length;
  const summary = `${fullDays} full ${fullDays === 1 ? 'day' : 'days'} out of ${tracked.length} tracked`;

  return (
    <Card>
      <SectionHeader icon={BarChart3} tone="VIT" title="History" subtitle={summary} />
      <Segmented label="Period" hideLabel value={range} onValueChange={setRange} options={RANGES} className="mb-4" />
      <div role="img" aria-label={`Share of basics done per day, last ${days} days. ${summary}.`} className="h-44">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 176 }}>
          <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid {...CHART.grid} />
            <XAxis {...CHART.axis} dataKey="date" tickFormatter={(d: string) => formatDate(d)} minTickGap={24} />
            <YAxis {...CHART.axis} width={42} domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v: number) => `${v}%`} />
            <Tooltip
              {...CHART.tooltip}
              content={({ active, payload }) => {
                const day = payload?.[0]?.payload as (typeof data)[number] | undefined;
                if (!active || !day) return null;
                return (
                  <div className="surface-floating rounded-control bg-raised px-3 py-2 text-sm">
                    <p className="text-muted">{formatDate(day.date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                    <p>{day.total ? `${day.done} of ${day.total} done` : 'Nothing tracked'}</p>
                  </div>
                );
              }}
            />
            <Bar dataKey="full" stackId="rate" fill={TONES.VIT.hex} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            <Bar dataKey="partial" stackId="rate" fill={TONES.VIT.hex} fillOpacity={0.4} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 flex gap-4 text-xs text-muted" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-vit" />All done</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-vit/40" />Partly done</span>
      </p>

      <h3 className="mb-3 mt-5 text-sm font-medium text-muted">By habit</h3>
      <ul className="space-y-3">
        {habitRates(db, today, days).map(({ habit, percent, done, days: counted }) => (
          <li key={habit.id}>
            <ProgressBar
              value={percent ?? 0}
              label={habit.name}
              valueText={percent === null ? 'New' : `${percent}% · ${done}/${counted}`}
              tone="VIT" size="sm" showLabel
            />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-faint">Counts the days each habit was on your list. Today counts once it is ticked.</p>
    </Card>
  );
}
