'use client';

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART, TONES, type Tone } from '@/components/ui';
import { addDays, daysBetween, formatDate } from '@/lib/store';
import type { ISODate } from '@/lib/types';

export interface TrendLine {
  key: string;
  name: string;
  tone: Tone;
  dashed?: boolean;
  /** Points without a connecting line. */
  pointsOnly?: boolean;
}

export function LegendItem({ name, tone, dashed }: { name: string; tone: Tone; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="18" height="4" aria-hidden>
        <line x1="0" x2="18" y1="2" y2="2" stroke={TONES[tone].hex} strokeWidth="3" strokeDasharray={dashed ? '5 3' : undefined} />
      </svg>
      {name}
    </span>
  );
}

/** Lines over real time: gaps between dates are drawn to scale. `data` is oldest first. */
export function TrendChart<T extends { date: ISODate }>({
  data, lines, unit, label,
}: { data: T[]; lines: TrendLine[]; unit: string; label: string }) {
  if (!data.length) return null;
  const first = data[0].date;
  const points = data.map((d) => ({ ...d, day: daysBetween(first, d.date) }));
  const dateOf = (day: unknown, options?: Intl.DateTimeFormatOptions) =>
    formatDate(addDays(first, Math.round(Number(day))), options);
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {lines.map((l) => <LegendItem key={l.key} name={l.name} tone={l.tone} dashed={l.dashed} />)}
      </div>
      <div className="h-56" role="group" aria-label={label}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid {...CHART.grid} />
            <XAxis
              {...CHART.axis} dataKey="day" type="number" domain={[0, Math.max(1, points[points.length - 1].day)]}
              allowDecimals={false} minTickGap={28} tickFormatter={(d) => dateOf(d)}
            />
            <YAxis {...CHART.axis} width={44} domain={['auto', 'auto']} />
            <Tooltip
              {...CHART.tooltip}
              labelFormatter={(d) => dateOf(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              formatter={(v) => `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} ${unit}`}
            />
            {lines.map((l) => (
              <Line
                key={l.key} dataKey={l.key} name={l.name} type="monotone" isAnimationActive={false}
                stroke={TONES[l.tone].hex} strokeWidth={l.pointsOnly ? 0 : 2.5} strokeDasharray={l.dashed ? '5 4' : undefined}
                dot={l.pointsOnly || data.length < 2 || !l.dashed ? { r: 3, fill: TONES[l.tone].hex, strokeWidth: 0 } : false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
