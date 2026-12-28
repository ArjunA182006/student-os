import { TriangleAlert } from 'lucide-react';
import type { NutritionTarget } from '@/lib/store';
import { formatNumber } from '../session-draft';

/** Shown when a target runs into the resting burn (BMR). */
export function TargetWarnings({ target }: { target: NutritionTarget }) {
  if (!target.floored && !target.manualBelowBmr) return null;
  const bmr = `${formatNumber(target.bmr)} kcal`;
  return (
    <p className="flex items-start gap-2 rounded-control bg-amber/12 px-3 py-2 text-sm">
      <TriangleAlert size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-amber" />
      <span>
        {target.floored
          ? `Your settings would go below what your body burns at rest (${bmr}), so the rest-day target is held there. A smaller deficit fits better.`
          : `Your manual target is below what your body burns at rest (${bmr}). Consider raising it.`}
      </span>
    </p>
  );
}
