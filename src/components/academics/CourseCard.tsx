'use client';

import { Pencil, TriangleAlert, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Card, IconButton, NumberInput } from '@/components/ui';
import { courseStanding, useActions } from '@/lib/store';
import type { AssessmentComponent, Course, GradeBand, ISODate } from '@/lib/types';
import { fmt, plural } from './helpers';
import { StandingBar } from './StandingBar';

function MarksRow({ course, component }: { course: Course; component: AssessmentComponent }) {
  const actions = useActions();
  // Marks save on every keystroke. Retyping a mark passes through "empty", which drops its date,
  // so the date it had when the field got focus is handed back.
  const dateAtFocus = useRef<ISODate | undefined>(undefined);
  // Remounts the field on clear, so text still being typed goes too.
  const [resets, setResets] = useState(0);
  const save = (scored: number | null, date?: ISODate) =>
    actions.setScore({ courseId: course.id, componentId: component.id, scored, date });

  return (
    <li className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium">{component.name}</p>
        <p className="tabular text-xs text-muted">
          {fmt(component.weight, 2)}%{component.scored === null && ' · not written yet'}
        </p>
      </div>
      <NumberInput
        key={resets}
        label={`${component.name} marks out of ${fmt(component.maxMarks, 2)}, ${course.name}`}
        hideLabel
        className="w-32 shrink-0"
        placeholder="–"
        suffix={`/ ${fmt(component.maxMarks, 2)}`}
        max={component.maxMarks}
        value={component.scored}
        onFocus={(e) => {
          dateAtFocus.current = component.scoredOn;
          e.currentTarget.select();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        onValueChange={(v) => save(v, dateAtFocus.current)}
      />
      <IconButton
        icon={X}
        label={`Clear ${component.name} marks`}
        disabled={component.scored === null}
        className="-mr-2 disabled:invisible"
        onClick={() => {
          save(null);
          setResets((n) => n + 1);
        }}
      />
    </li>
  );
}

export function CourseCard({ course, scale, onEdit }: { course: Course; scale: GradeBand[]; onEdit: () => void }) {
  const s = courseStanding(course, scale);
  return (
    <Card className="space-y-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold">{course.name}</h3>
          <p className="text-sm text-muted">{course.code && `${course.code} · `}{plural(course.credits, 'credit')}</p>
        </div>
        <div className="tabular shrink-0 text-right">
          <p className="text-2xl font-semibold leading-tight text-int">
            {s.projectedGrade?.grade ?? '—'}<span className="sr-only"> projected grade</span>
          </p>
          <p className="text-xs text-muted">{s.projectedPercent === null ? 'no marks yet' : `${fmt(s.projectedPercent)}% projected`}</p>
        </div>
        <IconButton icon={Pencil} label={`Edit ${course.name}`} className="-mr-2 -mt-1" onClick={onEdit} />
      </div>
      <StandingBar locked={s.lockedPercent} remaining={s.remainingWeight} />
      {!s.weightsValid && (
        <p className="flex gap-2 text-sm text-amber">
          <TriangleAlert size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
          {course.components.length
            ? `Weights add up to ${fmt(s.weightTotal, 2)}%, not 100%. They are scaled to fit until you edit the course.`
            : 'This course has no exams or internals. Edit it to add some.'}
        </p>
      )}
      <ul className="space-y-2">
        {course.components.map((c) => <MarksRow key={c.id} course={course} component={c} />)}
      </ul>
    </Card>
  );
}
