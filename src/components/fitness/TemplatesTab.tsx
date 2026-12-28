'use client';

import { ArrowDown, ArrowUp, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, EmptyState, IconButton, Input, Modal, Segmented } from '@/components/ui';
import { newId, type Actions } from '@/lib/store';
import type { Database, SessionKind, WorkoutTemplate } from '@/lib/types';
import { useConfirm } from './useConfirm';

const KINDS = [{ value: 'strength', label: 'Strength' }, { value: 'conditioning', label: 'Conditioning' }] as const;

export function TemplatesTab({
  db, actions, sessionOpen, onStart,
}: { db: Database; actions: Actions; sessionOpen: boolean; onStart: (t: WorkoutTemplate) => void }) {
  const [editing, setEditing] = useState<WorkoutTemplate | 'new' | null>(null);
  const [confirm, confirmDialog] = useConfirm();
  const close = () => setEditing(null);

  return (
    <div className="space-y-4">
      <Button variant="primary" tone="STR" icon={Plus} onClick={() => setEditing('new')}>New template</Button>
      {!db.workoutTemplates.length && (
        <Card><EmptyState title="No templates yet" description="Save the workouts you repeat, then start them in one tap." /></Card>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {db.workoutTemplates.map((t) => (
          <li key={t.id} className="min-w-0">
            <Card className="flex h-full flex-col">
              <div className="flex items-center gap-2">
                <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{t.name}</h2>
                <Badge tone={t.kind === 'strength' ? 'STR' : 'amber'}>{t.kind === 'strength' ? 'Strength' : 'Conditioning'}</Badge>
              </div>
              <ol className="mb-3 mt-2 flex-1 list-decimal space-y-0.5 break-words pl-5 text-sm text-muted">
                {t.exercises.map((e, i) => <li key={i}>{e}</li>)}
              </ol>
              <div className="flex gap-1">
                <Button icon={Play} className="mr-auto" disabled={sessionOpen} onClick={() => onStart(t)}>
                  Start<span className="sr-only"> {t.name}</span>
                </Button>
                <IconButton icon={Pencil} label={`Edit ${t.name}`} onClick={() => setEditing(t)} />
                <IconButton
                  icon={Trash2} label={`Delete ${t.name}`}
                  onClick={() => confirm({
                    title: `Delete ${t.name}?`, description: 'Sessions already logged from it are kept.',
                    confirmLabel: 'Delete template', onConfirm: () => actions.deleteTemplate({ id: t.id }),
                  })}
                />
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {sessionOpen && <p className="text-sm text-muted">Finish the session open in Train before starting another.</p>}
      <Modal open={editing !== null} onClose={close} title={editing === 'new' ? 'New template' : 'Edit template'} closeOnBackdrop={false}>
        {editing && (
          <TemplateForm
            template={editing === 'new' ? null : editing} onCancel={close}
            onSave={(values) => {
              if (editing === 'new') actions.addTemplate(values);
              else actions.updateTemplate({ id: editing.id, ...values });
              close();
            }}
          />
        )}
      </Modal>
      {confirmDialog}
    </div>
  );
}

function TemplateForm({
  template, onSave, onCancel,
}: { template: WorkoutTemplate | null; onSave: (t: Omit<WorkoutTemplate, 'id'>) => void; onCancel: () => void }) {
  const [name, setName] = useState(template?.name ?? '');
  const [kind, setKind] = useState<SessionKind>(template?.kind ?? 'strength');
  const [rows, setRows] = useState(() => (template?.exercises.length ? template.exercises : ['']).map((text) => ({ key: newId(), text })));
  const [submitted, setSubmitted] = useState(false);
  const noun = kind === 'strength' ? 'Exercise' : 'Drill';
  const exercises = rows.map((r) => r.text.trim()).filter(Boolean);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (name.trim() && exercises.length) onSave({ name, kind, exercises });
  };
  const move = (from: number, to: number) =>
    setRows((list) => {
      const next = [...list];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="Name" placeholder="Push Day" value={name} onValueChange={setName} data-autofocus
        error={submitted && !name.trim() ? 'Give the template a name.' : undefined}
      />
      <Segmented label="Kind" value={kind} onValueChange={setKind} options={KINDS} />
      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-1.5 text-sm text-muted">{noun}s, in order</legend>
        {rows.map((r, i) => (
          <div key={r.key} className="flex items-center">
            <Input
              label={`${noun} ${i + 1}`} hideLabel className="mr-1 flex-1" placeholder={`${noun} ${i + 1}`} value={r.text}
              onValueChange={(text) => setRows((list) => list.map((x) => (x.key === r.key ? { ...x, text } : x)))}
            />
            <IconButton icon={ArrowUp} label={`Move ${noun.toLowerCase()} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)} />
            <IconButton icon={ArrowDown} label={`Move ${noun.toLowerCase()} ${i + 1} down`} disabled={i === rows.length - 1} onClick={() => move(i, i + 1)} />
            <IconButton icon={X} label={`Remove ${noun.toLowerCase()} ${i + 1}`} onClick={() => setRows((list) => list.filter((x) => x.key !== r.key))} />
          </div>
        ))}
        {submitted && !exercises.length && <p role="alert" className="text-sm text-danger">Add at least one {noun.toLowerCase()}.</p>}
        <Button icon={Plus} fullWidth onClick={() => setRows((list) => [...list, { key: newId(), text: '' }])}>Add {noun.toLowerCase()}</Button>
      </fieldset>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" tone="STR">Save template</Button>
      </div>
    </form>
  );
}
