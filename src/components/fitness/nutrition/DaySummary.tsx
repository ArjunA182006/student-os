import { SlidersHorizontal } from 'lucide-react';
import { Badge, Card, IconButton, ProgressBar, ProgressRing } from '@/components/ui';
import type { NutritionDay, NutritionTarget } from '@/lib/store';
import { formatNumber } from '../session-draft';
import { goalLabel } from './meals';
import { TargetWarnings } from './TargetWarnings';

/** Calorie ring and macro bars for one day. */
export function DaySummary({ day, target, onEditTargets }: { day: NutritionDay; target: NutritionTarget; onEditTargets: () => void }) {
  const { totals } = day;
  const left = target.kcal - Math.round(totals.kcal);
  const over = left < 0;
  const macros = [
    { label: 'Protein', eaten: totals.proteinG, target: target.proteinG, tone: 'STR' },
    { label: 'Carbs', eaten: totals.carbsG, target: target.carbsG, tone: 'amber' },
    { label: 'Fat', eaten: totals.fatG, target: target.fatG, tone: 'neutral' },
  ] as const;

  return (
    <Card tone="STR" className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <Badge tone="STR">{goalLabel(target.goal)}</Badge>
          <Badge tone={target.isTrainingDay ? 'amber' : 'neutral'}>
            {target.isTrainingDay
              ? `Training day${target.workoutBonusKcal > 0 ? ` +${target.workoutBonusKcal} kcal` : ''}`
              : 'Rest day'}
          </Badge>
          {target.isManual && <Badge>Manual target</Badge>}
        </div>
        <IconButton icon={SlidersHorizontal} label="Edit calorie targets" onClick={onEditTargets} />
      </div>
      <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr] sm:gap-8">
        <ProgressRing
          className="mx-auto" size={176} stroke={14} tone={over ? 'danger' : 'STR'} label="Calories eaten"
          value={totals.kcal} max={target.kcal}
          valueText={`${formatNumber(totals.kcal)} of ${formatNumber(target.kcal)} kcal, ${formatNumber(Math.abs(left))} ${over ? 'over' : 'left'}`}
        >
          <p className="tabular text-3xl font-semibold">{formatNumber(Math.abs(left))}</p>
          <p className="text-sm text-muted">{over ? 'kcal over' : 'kcal left'}</p>
          <p className="tabular mt-1 text-xs text-muted">{formatNumber(totals.kcal)} / {formatNumber(target.kcal)}</p>
        </ProgressRing>
        <div className="space-y-3">
          {macros.map((m) => (
            <ProgressBar
              key={m.label} showLabel label={m.label} tone={m.tone} value={m.eaten} max={m.target}
              valueText={`${formatNumber(m.eaten)} / ${formatNumber(m.target)} g`}
            />
          ))}
          {totals.fiberG > 0 && <p className="tabular text-sm text-muted">Fibre: {formatNumber(totals.fiberG)} g</p>}
        </div>
      </div>
      <TargetWarnings target={target} />
    </Card>
  );
}
