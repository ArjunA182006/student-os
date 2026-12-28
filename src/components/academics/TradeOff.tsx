'use client';

import { useId, useState } from 'react';
import type { CoursePlan } from '@/lib/store';
import type { Course } from '@/lib/types';
import { fmt } from './helpers';

/** "If I get 15 in Internals, what does End-Sem become?" For plans with two or more exams left. */
export function TradeOff({ course, plan }: { course: Course; plan: CoursePlan }) {
  const id = useId();
  const [picked, setPicked] = useState<number | null>(null);

  // The same scaling the solver applies when weights do not add up to 100.
  const weightTotal = course.components.reduce((s, c) => s + Math.max(0, c.weight), 0);
  const open = course.components
    .filter((c) => c.scored === null && c.weight > 0)
    .map((c) => ({ id: c.id, name: c.name, maxMarks: c.maxMarks, weight: (c.weight * 100) / weightTotal }));
  if (open.length < 2 || plan.requiredRemainingPoints <= 0) return null;

  const [first, ...rest] = open;
  const planned = plan.components.find((c) => c.componentId === first.id)?.minMarks ?? 0;
  const marks = Math.min(first.maxMarks, picked ?? planned);
  const restWeight = rest.reduce((s, c) => s + c.weight, 0);
  const share = Math.max(0, plan.requiredRemainingPoints - (first.weight * marks) / first.maxMarks) / restWeight;
  const possible = share <= 1 + 1e-9;

  return (
    <div className="surface rounded-control p-3">
      <label htmlFor={id} className="tabular block text-sm">
        If you get <strong className="font-semibold">{fmt(marks)} / {fmt(first.maxMarks, 2)}</strong> in {first.name}…
      </label>
      <input
        id={id} type="range" min={0} max={first.maxMarks} step={1} value={marks}
        onChange={(e) => setPicked(Number(e.target.value))}
        className="h-11 w-full accent-int"
      />
      <p role="status" className="tabular text-sm">
        {possible ? (
          <>
            …you need{' '}
            {rest.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ' and '}
                <strong className="font-semibold text-int">
                  {fmt(Math.min(c.maxMarks, Math.ceil(share * c.maxMarks - 1e-9)), 2)} / {fmt(c.maxMarks, 2)}
                </strong>{' '}
                in {c.name}
              </span>
            ))}
            .
          </>
        ) : (
          <span className="text-danger">
            …{plan.targetGrade} is out of reach, even with full marks in {rest.map((c) => c.name).join(' and ')}.
          </span>
        )}
      </p>
    </div>
  );
}
