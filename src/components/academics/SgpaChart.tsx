'use client';

import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART, Card, SectionHeader, TONES } from '@/components/ui';
import { courseStanding } from '@/lib/store';
import type { GradeBand, Semester } from '@/lib/types';
import { courseLabel, fmt, fmtTarget } from './helpers';

const short = (label: string) => (label.length > 8 ? `${label.slice(0, 7)}…` : label);

export function SgpaChart({ semester, scale }: { semester: Semester; scale: GradeBand[] }) {
  const data = semester.courses.flatMap((course) => {
    const { projectedGrade, projectedPercent } = courseStanding(course, scale);
    if (!projectedGrade || projectedPercent === null) return [];
    return [{
      id: course.id, label: courseLabel(course), grade: projectedGrade.grade, points: projectedGrade.points,
      detail: `${course.name} · ${fmt(projectedPercent)}%`,
    }];
  });
  if (!data.length) return null;

  const target = semester.targetSgpa;
  const top = Math.max(target ?? 0, ...scale.map((b) => b.points));
  const missing = semester.courses.length - data.length;
  const byId = new Map(data.map((d) => [d.id, d]));

  return (
    <Card>
      <SectionHeader
        title="Projected grade points"
        subtitle={target === undefined ? 'Per course' : `Per course, against your target of ${fmtTarget(target)}`}
      />
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 224 }}>
          <BarChart data={data} margin={{ top: 20, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid {...CHART.grid} />
            <XAxis dataKey="id" {...CHART.axis} tickFormatter={(id: string) => short(byId.get(id)?.label ?? '')} />
            <YAxis {...CHART.axis} width={28} domain={[0, top]} tickCount={6} />
            <Tooltip
              {...CHART.tooltip}
              labelFormatter={(id) => byId.get(String(id))?.detail ?? ''}
              formatter={(value) => [String(value), 'Grade points']}
            />
            {/* minPointSize: an F is worth 0 points, and without a bar its label would vanish too. */}
            <Bar dataKey="points" minPointSize={3} fill={TONES.INT.hex} radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={false}>
              <LabelList dataKey="grade" position="top" fill={TONES.neutral.hex} fontSize={12} />
            </Bar>
            {target !== undefined && (
              <ReferenceLine y={target} stroke={TONES.amber.hex} strokeWidth={2} strokeDasharray="6 4" />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {target !== undefined && (
        <p className="mt-2 flex items-center gap-2 text-xs text-muted">
          <span aria-hidden className="w-5 border-t-2 border-dashed border-amber" /> Target SGPA {fmtTarget(target)}
        </p>
      )}
      {missing > 0 && (
        <p className="mt-2 text-xs text-muted">
          {missing === 1 ? '1 course has' : `${missing} courses have`} no marks yet and {missing === 1 ? 'is' : 'are'} not shown.
        </p>
      )}
    </Card>
  );
}
