'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Button, Card, ConfirmDialog, IconButton, Input, Modal, Select } from '@/components/ui';
import { computeSgpa, newId, useActions } from '@/lib/store';
import type { GradeBand, Semester } from '@/lib/types';
import { fmt, fmtTarget } from './helpers';
import { LAB_BOSSES, LAB_COMPONENTS, SEMESTER_TEMPLATES, templateCredits, type SemesterTemplate } from './templates';

function SemesterForm({
  formId, initial, focusName, onSave,
}: { formId: string; initial: string; focusName: boolean; onSave: (name: string) => void }) {
  const [name, setName] = useState(initial);
  const [tried, setTried] = useState(false);
  return (
    <form
      id={formId}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave(name.trim());
        else setTried(true);
      }}
    >
      <Input
        label="Semester name" value={name} onValueChange={setName} data-autofocus={focusName ? '' : undefined}
        error={tried && !name.trim() ? 'Enter a name.' : undefined}
      />
    </form>
  );
}

export function SemesterDialog({
  mode, semester, count, onClose,
}: { mode: 'add' | 'rename' | null; semester?: Semester; count: number; onClose: () => void }) {
  const actions = useActions();
  const formId = useId();
  const addFromTemplate = (t: SemesterTemplate) => {
    const semesterId = newId();
    actions.addSemester({ id: semesterId, name: t.name });
    for (const c of t.courses) {
      actions.addCourse({
        semesterId, name: c.name, credits: c.credits,
        ...(c.lab ? { components: LAB_COMPONENTS, bosses: LAB_BOSSES } : {}),
      });
    }
    onClose();
  };
  return (
    <Modal
      open={mode !== null}
      onClose={onClose}
      size="sm"
      title={mode === 'rename' ? 'Rename semester' : 'Add semester'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form={formId}>{mode === 'rename' ? 'Save name' : 'Add semester'}</Button>
        </>
      }
    >
      {/* Templates come first and the name field takes no focus here, so the phone keyboard
          does not open over them. */}
      {mode === 'add' && (
        <div className="mb-5 space-y-2 border-b border-line pb-5">
          <p className="text-sm text-muted">Start from a template with the courses already added</p>
          {SEMESTER_TEMPLATES.map((t) => (
            <Button key={t.id} variant="secondary" tone="INT" fullWidth onClick={() => addFromTemplate(t)}>
              {t.name} · {t.courses.length} courses · {templateCredits(t)} credits
            </Button>
          ))}
          <p className="pt-2 text-sm text-muted">Or add an empty semester</p>
        </div>
      )}
      <SemesterForm
        formId={formId}
        focusName={mode === 'rename'}
        initial={mode === 'rename' && semester ? semester.name : `Semester ${count + 1}`}
        onSave={(name) => {
          if (mode === 'rename' && semester) actions.renameSemester({ id: semester.id, name });
          else actions.addSemester({ name });
          onClose();
        }}
      />
    </Modal>
  );
}

interface SemesterHeaderProps {
  semesters: Semester[];
  semester: Semester;
  scale: GradeBand[];
}

/** Semester switcher with the projected SGPA. */
export function SemesterHeader({ semesters, semester, scale }: SemesterHeaderProps) {
  const actions = useActions();
  const [dialog, setDialog] = useState<'add' | 'rename' | 'delete' | null>(null);
  const { sgpa, countedCredits, totalCredits } = computeSgpa(semester.courses, scale);
  const close = () => setDialog(null);

  return (
    <Card tone="INT" className="space-y-4">
      <div className="flex items-center gap-1">
        <Select
          label="Semester" hideLabel className="flex-1 sm:max-w-xs" value={semester.id}
          onValueChange={(id) => actions.setActiveSemester({ id })}
          options={semesters.map((s) => ({ value: s.id, label: s.name }))}
        />
        <IconButton icon={Plus} label="Add semester" onClick={() => setDialog('add')} />
        <IconButton icon={Pencil} label="Rename semester" onClick={() => setDialog('rename')} />
        <IconButton icon={Trash2} label="Delete semester" onClick={() => setDialog('delete')} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-sm text-muted">Projected SGPA</p>
          <p className="tabular text-5xl font-semibold tracking-tight text-int">{sgpa === null ? '—' : sgpa.toFixed(2)}</p>
        </div>
        <div className="tabular text-sm text-muted sm:text-right">
          <p>{fmt(countedCredits, 2)} of {fmt(totalCredits, 2)} credits counted</p>
          {semester.targetSgpa !== undefined && <p>Target {fmtTarget(semester.targetSgpa)}</p>}
        </div>
      </div>
      <p className="text-sm text-faint">
        {sgpa === null
          ? 'Enter marks for any exam to see a projection.'
          : 'Assumes your remaining exams go like the ones you have written.'}
      </p>

      <SemesterDialog mode={dialog === 'delete' ? null : dialog} semester={semester} count={semesters.length} onClose={close} />
      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={close}
        onConfirm={() => actions.deleteSemester({ id: semester.id })}
        title={`Delete ${semester.name}?`}
        description="Its courses, marks and boss fights are deleted too, along with the XP they earned. This cannot be undone."
        confirmLabel="Delete semester"
      />
    </Card>
  );
}
