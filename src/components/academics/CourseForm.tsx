'use client';

import { Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import { Button, IconButton, Input, Modal, NumberInput, cx } from '@/components/ui';
import { DEFAULT_COMPONENTS, newId, useActions } from '@/lib/store';
import type { Course } from '@/lib/types';
import { fmt } from './helpers';

interface Row {
  key: string;
  /** Set for components that are already saved. */
  id?: string;
  name: string;
  maxMarks: number | null;
  weight: number | null;
  scored: number | null;
}

function Form({ formId, semesterId, course, onDone }: { formId: string; semesterId: string; course?: Course; onDone: () => void }) {
  const actions = useActions();
  const [name, setName] = useState(course?.name ?? '');
  const [code, setCode] = useState(course?.code ?? '');
  const [credits, setCredits] = useState<number | null>(course?.credits ?? 3);
  const [rows, setRows] = useState<Row[]>(() =>
    course
      ? course.components.map((c) => ({ key: c.id, id: c.id, name: c.name, maxMarks: c.maxMarks, weight: c.weight, scored: c.scored }))
      : DEFAULT_COMPONENTS.map((c) => ({ key: newId(), name: c.name, maxMarks: c.maxMarks, weight: c.weight, scored: null })),
  );
  const [tried, setTried] = useState(false);

  const patch = (key: string, p: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const total = rows.reduce((s, r) => s + (r.weight ?? 0), 0);
  const totalOk = Math.abs(total - 100) < 0.01;
  const lostMarks = (course?.components ?? []).filter((c) => c.scored !== null && !rows.some((r) => r.id === c.id));

  const nameError = name.trim() ? undefined : 'Enter the course name.';
  const creditsError = credits === null ? 'Enter the credits.' : undefined;
  const rowErrors = (r: Row) => ({
    name: r.name.trim() ? undefined : 'Enter a name.',
    maxMarks: !r.maxMarks
      ? 'Must be above 0.'
      : r.scored !== null && r.maxMarks < r.scored
        ? `You scored ${fmt(r.scored, 2)}.`
        : undefined,
    weight: r.weight === null ? 'Enter a weight.' : undefined,
  });

  const submit = () => {
    const invalid = nameError || creditsError || !rows.length || rows.some((r) => Object.values(rowErrors(r)).some(Boolean));
    if (invalid || credits === null) {
      setTried(true);
      return;
    }
    const components = rows.map((r) => ({ id: r.id, name: r.name, maxMarks: r.maxMarks ?? 100, weight: r.weight ?? 0 }));
    if (course) {
      actions.updateCourse({ courseId: course.id, name, code, credits });
      actions.setComponents({ courseId: course.id, components });
    } else {
      actions.addCourse({ semesterId, name, code, credits, components });
    }
    onDone();
  };

  return (
    <form
      id={formId}
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Input
        label="Course name" placeholder="Operating Systems" value={name} onValueChange={setName} data-autofocus
        error={tried ? nameError : undefined}
      />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Code (optional)" placeholder="CS301" value={code} onValueChange={setCode} />
        <NumberInput
          label="Credits" value={credits} onValueChange={setCredits} max={50}
          error={tried ? creditsError : undefined}
        />
      </div>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">How the course is marked</legend>
        <ul className="space-y-3">
          {rows.map((r, i) => {
            const errors = tried ? rowErrors(r) : undefined;
            const n = i + 1;
            return (
              <li key={r.key} className="surface rounded-panel p-3">
                <div className="flex items-start gap-2">
                  <Input
                    label={`Component ${n} name`} hideLabel placeholder="Name, e.g. Quiz 1" className="flex-1"
                    value={r.name} onValueChange={(v) => patch(r.key, { name: v })} error={errors?.name}
                  />
                  <IconButton
                    icon={Trash2} label={`Remove ${r.name.trim() || `component ${n}`}`}
                    onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}
                  />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <NumberInput
                    label="Max marks" value={r.maxMarks} onValueChange={(v) => patch(r.key, { maxMarks: v })} error={errors?.maxMarks}
                  />
                  <NumberInput
                    label="Weight" suffix="%" max={100} value={r.weight}
                    onValueChange={(v) => patch(r.key, { weight: v })} error={errors?.weight}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        {tried && !rows.length && <p role="alert" className="text-sm text-danger">Add at least one component.</p>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Button
            icon={Plus}
            onClick={() =>
              setRows((all) => [...all, { key: newId(), name: '', maxMarks: null, weight: Math.max(0, Number((100 - total).toFixed(2))), scored: null }])}
          >
            Add component
          </Button>
          <p role="status" className={cx('tabular text-sm font-medium', totalOk ? 'text-vit' : 'text-amber')}>
            Weights total {fmt(total, 2)}%
          </p>
        </div>
        {!totalOk && (
          <p className="mt-2 flex gap-2 text-sm text-amber">
            <TriangleAlert size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
            Weights should add up to 100%. You can still save, and they will be scaled to fit until you fix them.
          </p>
        )}
        {lostMarks.length > 0 && (
          <p className="mt-2 text-sm text-danger">Saving deletes the marks entered for {lostMarks.map((c) => c.name).join(', ')}.</p>
        )}
      </fieldset>
    </form>
  );
}

interface CourseDialogProps {
  open: boolean;
  semesterId: string;
  /** Leave out to add a new course. */
  course?: Course;
  onClose: () => void;
  onDelete: () => void;
}

export function CourseDialog({ open, semesterId, course, onClose, onDelete }: CourseDialogProps) {
  const formId = useId();
  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdrop={false}
      title={course ? 'Edit course' : 'Add course'}
      footer={
        <>
          {course && <Button variant="ghost" icon={Trash2} className="mr-auto text-danger!" onClick={onDelete}>Delete</Button>}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form={formId}>{course ? 'Save' : 'Add course'}</Button>
        </>
      }
    >
      <Form formId={formId} semesterId={semesterId} course={course} onDone={onClose} />
    </Modal>
  );
}
