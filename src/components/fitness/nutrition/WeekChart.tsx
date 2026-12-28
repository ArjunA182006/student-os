'use client';

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CHART, SectionHeader, TONES } from '@/components/ui';
import { formatDate, lastNDays, nutritionDay } from '@/lib/store';
import type { Database, ISODate } from '@/lib/types';
import { formatNumber } from '../session-draft';
import { LegendItem } from '../TrendChart';

/** Calories eaten against each day's own target, for the week ending on `date`. */
export function WeekChart({ db, date }: { db: Database; date: ISODate }) {
  const days = lastNDays(date, 7).map((d) => {
    const day = nutritionDay(db, d);
    return { date: d, eaten: Math.round(day.totals.kcal), target: day.target?.kcal ?? null, logged: day.entries.length > 0 };
  });
  const logged = days.filter((d) => d.logged);
  const average = logged.length ? logged.reduce((n, d) => n + d.eaten, 0) / logged.length : null;

  return (
    <Card>
      <SectionHeader
        title="7-day calories"
        subtitle={average === null ? 'Nothing logged this week yet.' : `Average ${formatNumber(average)} kcal over ${logged.length} logged ${logged.length === 1 ? 'day' : 'days'}`}
      />
      <div className="mb-2 flex gap-4 text-xs text-muted">
        <LegendItem name="Eaten" tone="STR" />
        <LegendItem name="Target" tone="amber" dashed />
      </div>
      <div className="h-56" role="group" aria-label="Calories eaten and target for each of 7 days">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid {...CHART.grid} />
            <XAxis {...CHART.axis} dataKey="date" interval={0} tickFormatter={(d) => formatDate(String(d), { weekday: 'short' })} />
            <YAxis {...CHART.axis} width={44} />
            <Tooltip
              {...CHART.tooltip}
              labelFormatter={(d) => formatDate(String(d), { weekday: 'short', day: 'numeric', month: 'short' })}
              formatter={(v) => `${formatNumber(Number(v))} kcal`}
            />
            <Bar dataKey="eaten" name="Eaten" fill={TONES.STR.hex} radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            <Line
              dataKey="target" name="Target" type="linear" stroke={TONES.amber.hex} strokeWidth={2.5} strokeDasharray="5 4"
              dot={{ r: 3, fill: TONES.amber.hex, strokeWidth: 0 }} isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
