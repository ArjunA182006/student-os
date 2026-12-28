'use client';

import { ArrowUp, CircleCheck, Flame, Lock, ShieldAlert, Target, type LucideIcon } from 'lucide-react';
import { Badge, Card, type Tone } from '@/components/ui';
import { gradeForPercent, type CoursePlan, type CoursePlanStatus } from '@/lib/store';
import type { Course, GradeBand } from '@/lib/types';
import { fmt, fmtUp, plural } from './helpers';
import { StandingBar } from './StandingBar';
import { TradeOff } from './TradeOff';

const STATUS: Record<CoursePlanStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  secured: { label: 'Secured', tone: 'VIT', icon: CircleCheck },
  'on-track': { label: 'On track', tone: 'INT', icon: Target },
  stretch: { label: 'Stretch', tone: 'amber', icon: Flame },
  capped: { label: 'Capped', tone: 'danger', icon: ShieldAlert },
  fixed: { label: 'Final', tone: 'neutral', icon: Lock },
};

interface CoursePlanCardProps {
  course: Course;
  plan: CoursePlan;
  scale: GradeBand[];
  /** Courses that fall short, which a raised course is covering for. */
  coveringFor: string[];
}

export function CoursePlanCard({ course, plan, scale, coveringFor }: CoursePlanCardProps) {
  const status = STATUS[plan.status];
  const best = gradeForPercent(plan.lockedPercent + plan.remainingWeight, scale).grade;
  const needs = plan.requiredRemainingPoints > 1e-9;

  return (
    <Card className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold">{course.name}</h3>
          <p className="text-sm text-muted">{course.code && `${course.code} · `}{plural(course.credits, 'credit')}</p>
          <Badge tone={status.tone} icon={status.icon} className="mt-2">{status.label}</Badge>
        </div>
        <div className="tabular shrink-0 text-right">
          <p className="text-xs text-muted">{plan.status === 'fixed' ? 'Final grade' : 'Aim for'}</p>
          <p className="text-3xl font-semibold leading-tight text-int">{plan.targetGrade}</p>
          <p className="text-xs text-muted">{fmt(plan.targetPercent, 2)}% or more</p>
        </div>
      </div>

      {plan.flag && (
        <div className="flex gap-2.5 rounded-control bg-danger/12 p-3 text-sm">
          <ShieldAlert size={16} aria-hidden className="mt-0.5 shrink-0 text-danger" />
          <p>
            <strong className="font-semibold">
              {plan.flag.wantedGrade} would need {Math.ceil(plan.flag.wouldNeedPercent - 1e-6)}% in what&apos;s left, so this course is capped at {best}.
            </strong>
            {plan.targetGrade !== best && ` The plan only asks for ${plan.targetGrade}.`}
          </p>
        </div>
      )}
      {plan.bumpedFrom && (
        <div className="flex gap-2.5 rounded-control bg-amber/12 p-3 text-sm">
          <ArrowUp size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-amber" />
          <p>
            Raised from {plan.bumpedFrom} to {plan.targetGrade} to make up for{' '}
            {coveringFor.length ? coveringFor.join(', ') : 'points lost elsewhere'}.
          </p>
        </div>
      )}

      <StandingBar locked={plan.lockedPercent} remaining={plan.remainingWeight} needed={plan.requiredRemainingPoints} />

      {plan.status === 'fixed' ? (
        <p className="text-sm text-muted">Everything is marked, so this grade will not change.</p>
      ) : !needs ? (
        <p className="text-sm text-muted">{plan.targetGrade} is already locked in. Anything more is a bonus.</p>
      ) : (
        <>
          <div>
            <p className="tabular text-sm">
              Average <strong className="font-semibold">{fmtUp(plan.requiredRemainingPercent)}%</strong> across what&apos;s left:
            </p>
            <ul className="mt-2 space-y-2">
              {plan.components.map((c) => (
                <li key={c.componentId} className="flex items-baseline justify-between gap-3 rounded-control bg-raised px-3 py-2.5">
                  <span className="min-w-0 break-words text-sm">{c.name}</span>
                  <span className="tabular shrink-0 text-sm text-muted">
                    at least <strong className="text-lg font-semibold text-ink">{fmt(c.minMarks, 2)}</strong> / {fmt(c.maxMarks, 2)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="tabular mt-2 text-sm text-muted">
              Needs {fmtUp(plan.requiredRemainingPoints)} of the remaining {fmt(plan.remainingWeight)} weighted points
              {plan.components.length > 1 && ', in any split'}.
            </p>
          </div>
          <TradeOff course={course} plan={plan} />
        </>
      )}
    </Card>
  );
}
