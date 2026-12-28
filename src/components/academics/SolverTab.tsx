'use client';

import { ChevronDown, CircleCheck, Minus, Plus, Target, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, EmptyState, IconButton, NumberInput, SectionHeader, cx } from '@/components/ui';
import { solveSemester, useActions, type SolverResult } from '@/lib/store';
import type { Database, Semester } from '@/lib/types';
import { CoursePlanCard } from './CoursePlanCard';
import { courseLabel, fmt, fmtSgpaDown, fmtTarget, plural } from './helpers';

const QUICK_TARGETS = [8, 8.5, 9, 9.5];

function TargetPicker({ semester }: { semester: Semester }) {
  const actions = useActions();
  const target = semester.targetSgpa;
  // Remounts the field when a button changes the target, so half-typed text does not linger.
  const [resets, setResets] = useState(0);
  const save = (value: number | null) => actions.setTargetSgpa({ semesterId: semester.id, target: value });
  const press = (value: number | null) => {
    save(value);
    setResets((n) => n + 1);
  };
  const step = (by: number) =>
    press(target === undefined ? 8 : Math.min(10, Math.max(0, Math.round((target + by) * 10) / 10)));

  return (
    <Card tone="INT">
      <SectionHeader title="What SGPA do you want?" subtitle="See the marks it takes in each remaining exam." icon={Target} tone="INT" />
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <IconButton icon={Minus} variant="secondary" label="Lower target by 0.1" disabled={target === 0} onClick={() => step(-0.1)} />
          <NumberInput
            key={resets} label="Target SGPA" hideLabel max={10} placeholder="9.0" className="w-24"
            value={target ?? null} onValueChange={save}
          />
          <IconButton icon={Plus} variant="secondary" label="Raise target by 0.1" disabled={target === 10} onClick={() => step(0.1)} />
        </div>
        <div role="group" aria-label="Quick targets" className="flex flex-wrap gap-2">
          {QUICK_TARGETS.map((t) => (
            <Button
              key={t} aria-pressed={target === t} onClick={() => press(t)}
              className={cx('tabular', target === t && 'border-int! bg-int/12! text-int!')}
            >
              {t.toFixed(1)}
            </Button>
          ))}
          {target !== undefined && <Button variant="ghost" onClick={() => press(null)}>Clear</Button>}
        </div>
      </div>
    </Card>
  );
}

function Figure({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-control bg-raised p-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="tabular">
        <span className="block text-2xl font-semibold">{value}</span>
        <span className="block text-xs text-muted">{detail}</span>
      </dd>
    </div>
  );
}

function Summary({ result, target, credits }: { result: SolverResult; target: number; credits: number }) {
  const reachable = result.status === 'reachable';
  const allFinal = result.courses.every((c) => c.status === 'fixed');
  const allSafe = result.courses.every((c) => c.status === 'fixed' || c.status === 'secured');
  const flags = result.courses.flatMap((c) => c.flag ?? []);
  const max = fmtSgpaDown(result.maxAchievableSgpa);
  const goal = fmtTarget(target);

  const title = reachable
    ? allFinal ? `You reached ${goal}` : allSafe ? `${goal} is already locked in` : `${goal} is reachable`
    : allFinal ? `This semester finished below ${goal}` : `${goal} cannot be reached`;
  const text = reachable
    ? allSafe
      ? 'The marks you have are enough.'
      : flags.length
        ? `${plural(flags.length, 'course')} can no longer reach ${flags[0].wantedGrade}. The plan below still gets you there.`
        : 'Hit the marks below and you are there.'
    : allFinal
      ? `Every exam is marked. Your final SGPA is ${max}.`
      : `Even full marks in every remaining exam would not be enough. The highest SGPA still possible is ${max}, and the plan below shows the least it takes to get it.`;
  const Icon = reachable ? CircleCheck : TriangleAlert;

  return (
    <Card tone={reachable ? 'VIT' : 'danger'} className="space-y-4">
      <div role="status" className="flex gap-3">
        <Icon size={22} aria-hidden className={cx('mt-0.5 shrink-0', reachable ? 'text-vit' : 'text-danger')} />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="mt-0.5 text-sm text-muted">{text}</p>
        </div>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        <Figure
          label="Grade points required" value={fmt(result.requiredPoints, 2)}
          detail={`${goal} × ${plural(credits, 'credit')} = ${fmt(result.requiredPoints, 2)}`}
        />
        <Figure
          label={reachable ? 'Planned SGPA' : 'Best-case SGPA'} value={fmtSgpaDown(result.plannedSgpa)}
          detail={`${fmt(result.plannedPoints, 2)} ÷ ${plural(credits, 'credit')}`}
        />
        <Figure
          label="Highest possible SGPA" value={max}
          detail={reachable ? 'with full marks from here' : `${fmt(result.requiredPoints - result.plannedPoints, 2)} grade points short`}
        />
      </dl>
    </Card>
  );
}

function HowItWorks() {
  return (
    <Card padding="none">
      <details className="group">
        <summary className="flex min-h-12 list-none items-center justify-between gap-3 rounded-card px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
          How this works
          <ChevronDown size={16} aria-hidden className="text-muted transition-transform group-open:rotate-180" />
        </summary>
        <ol className="list-decimal space-y-2 pb-4 pl-9 pr-4 text-sm text-muted">
          <li>Your target times your total credits gives the grade points you need.</li>
          <li>Every course starts at the lowest grade that meets the target on its own.</li>
          <li>If a course would need more than 100% in what&apos;s left, it is capped at the best grade it can still get.</li>
          <li>Other courses are raised to cover the gap, choosing the least extra effort per grade point. That favours high-credit courses.</li>
          <li>Any spare points are used to ease the hardest requirements, then each grade is turned into minimum marks.</li>
        </ol>
        <p className="px-4 pb-4 text-sm text-faint">
          The plan updates whenever you enter marks. It does not know about separate pass marks for a single exam, so check those yourself.
        </p>
      </details>
    </Card>
  );
}

export function SolverTab({ db, semester }: { db: Database; semester: Semester }) {
  const target = semester.targetSgpa;
  const credits = semester.courses.reduce((s, c) => s + c.credits, 0);

  if (!semester.courses.length || credits <= 0) {
    return (
      <Card>
        <EmptyState
          icon={Target}
          title={semester.courses.length ? 'No credits to plan with' : 'Add your courses first'}
          description="The solver needs at least one course with credits and a marks breakdown. Add them in the Courses tab."
        />
      </Card>
    );
  }

  const result = solveSemester(db, semester);
  const byId = new Map(semester.courses.map((c) => [c.id, c]));
  const plans = (result?.courses ?? [])
    .flatMap((plan) => {
      const course = byId.get(plan.courseId);
      return course ? [{ plan, course }] : [];
    })
    .sort((a, b) => b.course.credits - a.course.credits);
  const coveringFor = plans.filter((p) => p.plan.flag).map((p) => courseLabel(p.course));

  return (
    <div className="space-y-4">
      <TargetPicker semester={semester} />
      {result && target !== undefined ? (
        <>
          <Summary result={result} target={target} credits={credits} />
          <h2 className="pt-2 text-base font-semibold">{result.status === 'reachable' ? 'Your plan' : 'Best-case plan'}</h2>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {plans.map(({ plan, course }) => (
              <CoursePlanCard key={course.id} course={course} plan={plan} scale={db.settings.gradingScale} coveringFor={coveringFor} />
            ))}
          </div>
        </>
      ) : (
        <Card>
          <EmptyState icon={Target} title="Pick a target to get a plan" description="Type an SGPA above or tap one of the quick targets." />
        </Card>
      )}
      <HowItWorks />
    </div>
  );
}
