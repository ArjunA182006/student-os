'use client';

import { Hexagon } from 'lucide-react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts';
import { Card, CHART, SectionHeader, STAT_META, StatChip, TONES } from '@/components/ui';
import { RADAR_DAYS, type GameState } from '@/lib/store';
import { STATS, type Stat } from '@/lib/types';

interface TickProps {
  x?: number | string;
  y?: number | string;
  textAnchor?: 'start' | 'middle' | 'end' | 'inherit';
  payload?: { value: Stat };
}

/** Moves the top and bottom labels clear of the dot at the end of their axis. */
const LABEL_SHIFT: Record<Stat, number> = { INT: -8, STR: 0, VIT: 8, CRAFT: 0 };

function StatTick({ x, y, textAnchor, payload }: TickProps) {
  if (!payload) return null;
  return (
    <text x={x} y={y} dy={LABEL_SHIFT[payload.value]} textAnchor={textAnchor} dominantBaseline="central" fill={TONES[payload.value].hex} fontSize={13} fontWeight={600}>
      {payload.value}
    </text>
  );
}

export function StatRadar({ game }: { game: GameState }) {
  const { radar, stats } = game;
  const spoken = radar.map((p) => `${STAT_META[p.stat].name} ${Math.round(p.value)}`).join(', ');
  return (
    <Card className="@container">
      <SectionHeader icon={Hexagon} tone="INT" title="Current form" subtitle={`XP earned in the last ${RADAR_DAYS} days`} />
      <div className="grid items-center gap-3 @min-[34rem]:grid-cols-2">
        <div role="img" aria-label={`Current form out of 100: ${spoken}`} className="h-56 min-w-0">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 280, height: 224 }}>
            <RadarChart data={radar} outerRadius="72%" accessibilityLayer={false}>
              <PolarGrid stroke={CHART.axis.stroke} />
              <PolarAngleAxis dataKey="stat" tick={<StatTick />} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                dataKey="value" stroke={TONES.INT.hex} strokeWidth={2} fill={TONES.INT.hex} fillOpacity={0.25}
                dot={{ r: 3, fill: TONES.INT.hex, fillOpacity: 1 }} isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {STATS.map((s) => (
            <li key={s} className="min-w-0">
              <StatChip
                icon={STAT_META[s].icon} tone={s} label={STAT_META[s].name}
                value={`Lv ${stats[s].level}`} hint={`${stats[s].totalXp} XP`}
              />
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
