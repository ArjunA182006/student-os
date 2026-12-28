import { Flame } from 'lucide-react';
import { Card, ProgressBar, ProgressRing, SectionHeader } from '@/components/ui';
import { nutritionDay } from '@/lib/store';
import type { Database, ISODate, NutritionGoal } from '@/lib/types';
import { CardLink } from './CardLink';

const GOAL: Record<NutritionGoal, string> = { cut: 'Cut', maintain: 'Maintain', bulk: 'Bulk' };
const num = (n: number) => Math.round(n).toLocaleString('en-US');

export function CalorieCard({ db, today }: { db: Database; today: ISODate }) {
  const { target, totals } = nutritionDay(db, today);

  if (!target) {
    return (
      <Card>
        <SectionHeader icon={Flame} tone="STR" title="Calories" />
        <p className="text-sm text-muted">
          {db.profile
            ? 'Log your body weight to get a daily calorie and protein target.'
            : 'Set up your body profile to get a daily calorie and protein target.'}
          {totals.kcal > 0 && ` You have logged ${num(totals.kcal)} kcal today.`}
        </p>
        <div className="mt-3"><CardLink href={db.profile ? '/fitness?tab=body' : '/fitness?tab=nutrition'}>{db.profile ? 'Log weight' : 'Set up profile'}</CardLink></div>
      </Card>
    );
  }

  const left = Math.round(target.kcal) - Math.round(totals.kcal);
  const day = target.workoutBonusKcal > 0 ? `Training day +${num(target.workoutBonusKcal)}` : target.isTrainingDay ? 'Training day' : 'Rest day';
  return (
    <Card>
      <SectionHeader
        icon={Flame} tone="STR" title="Calories" subtitle={`${GOAL[target.goal]} · ${day}`}
        action={<CardLink href="/fitness?tab=nutrition">Open</CardLink>}
      />
      <div className="flex items-center gap-4">
        <ProgressRing
          value={totals.kcal} max={target.kcal} size={112} tone={left < 0 ? 'danger' : 'STR'}
          label="Calories eaten today" valueText={`${num(totals.kcal)} of ${num(target.kcal)} kcal`}
        >
          <p aria-hidden className="tabular text-xl font-bold leading-6">{num(totals.kcal)}</p>
          <p aria-hidden className="tabular text-xs text-muted">of {num(target.kcal)}</p>
        </ProgressRing>
        <div className="min-w-0 flex-1 space-y-3">
          <p className="tabular text-sm">
            <span className={left < 0 ? 'text-lg font-semibold text-danger' : 'text-lg font-semibold'}>{num(Math.abs(left))}</span>{' '}
            <span className="text-muted">kcal {left < 0 ? 'over' : 'left'}</span>
          </p>
          <ProgressBar
            value={totals.proteinG} max={target.proteinG} tone="amber" size="sm" showLabel
            label="Protein" valueText={`${num(totals.proteinG)} / ${num(target.proteinG)} g`}
          />
        </div>
      </div>
    </Card>
  );
}
