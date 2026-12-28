'use client';

import { Check, Copy, History, Plus, Trash2, X } from 'lucide-react';
import { useId } from 'react';
import { Button, Card, Checkbox, IconButton, Input, NumberInput, Textarea } from '@/components/ui';
import {
  exerciseNames, formatSets, FULL_DAY_MULTIPLIER, isISODate, lastSetsFor, multiplierFor, relativeDay, sessionBaseXp,
} from '@/lib/store';
import type { Database, ISODate } from '@/lib/types';
import {
  fillFromLast, hasContent, newDrill, newExercise, newSet, toSession,
  type DrillDraft, type ExerciseDraft, type SessionDraft, type SetDraft,
} from './session-draft';
import { useConfirm } from './useConfirm';

/** A stable ref callback, so it runs once when the element appears. */
export const focusOnMount = (el: HTMLElement | null) => el?.focus();

const replaceAt = <T,>(list: T[], i: number, item: T) => list.map((x, j) => (j === i ? item : x));
const removeAt = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);

export interface SessionLoggerProps {
  db: Database;
  today: ISODate;
  draft: SessionDraft;
  /** Also saves: every finished set or drill is stored straight away. */
  onChange: (draft: SessionDraft) => void;
  onFinish: () => void;
  onDiscard: () => void;
}

export function SessionLogger({ db, today, draft, onChange, onFinish, onDiscard }: SessionLoggerProps) {
  const [confirm, confirmDialog] = useConfirm();
  const listId = useId();
  const patch = (p: Partial<SessionDraft>) => onChange({ ...draft, ...p, dirty: true });

  const strength = draft.kind === 'strength';
  const session = toSession(draft);
  const complete = hasContent(session);
  const multiplier = multiplierFor(db, draft.date);
  const xp = Math.round(sessionBaseXp(session) * multiplier);

  const known = new Map<string, string>();
  const suggestions = strength
    ? [...exerciseNames(db), ...db.workoutTemplates.filter((t) => t.kind === 'strength').flatMap((t) => t.exercises)]
    : [
        ...db.workoutTemplates.filter((t) => t.kind === 'conditioning').flatMap((t) => t.exercises),
        ...db.workoutSessions.flatMap((s) => s.drills.map((d) => d.name)),
      ];
  for (const name of suggestions) if (!known.has(name.toLowerCase())) known.set(name.toLowerCase(), name);

  const discard = () => {
    if (!draft.dirty) return onDiscard();
    confirm(
      draft.original
        ? { title: 'Undo your changes?', description: 'The session goes back to how it was before you opened it.', confirmLabel: 'Undo changes', onConfirm: onDiscard }
        : { title: 'Discard this session?', description: 'Everything entered for it is deleted, including its XP.', confirmLabel: 'Discard session', onConfirm: onDiscard },
    );
  };

  return (
    <div className="space-y-4">
      <Card tone="STR">
        <div className="mb-3 flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 ref={focusOnMount} tabIndex={-1} className="scroll-mt-20 text-base font-semibold outline-none">
              {draft.original ? 'Edit session' : 'Session in progress'}
            </h2>
            <p className="text-sm text-muted">Saved as you go.</p>
          </div>
          <Button variant="ghost" icon={X} onClick={discard}>{draft.original ? 'Cancel' : 'Discard'}</Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Name" value={draft.name} onValueChange={(name) => patch({ name })} />
          <Input
            label="Date" type="date" max={today} value={draft.date}
            onValueChange={(date) => { if (isISODate(date) && date <= today) patch({ date }); }}
          />
        </div>
      </Card>

      <datalist id={listId}>
        {[...known.values()].map((n) => <option key={n} value={n} />)}
      </datalist>

      {strength
        ? draft.exercises.map((exercise, i) => (
            <ExerciseCard
              key={exercise.key} db={db} today={today} draft={draft} exercise={exercise} number={i + 1} listId={listId}
              onChange={(next) => patch({ exercises: replaceAt(draft.exercises, i, next) })}
              onRemove={() => {
                const remove = () => patch({ exercises: removeAt(draft.exercises, i) });
                if (!exercise.sets.some((s) => s.reps)) return remove();
                confirm({
                  title: `Remove ${exercise.name || 'this exercise'}?`, description: 'The sets entered for it are deleted.',
                  confirmLabel: 'Remove', onConfirm: remove,
                });
              }}
            />
          ))
        : draft.drills.map((drill, i) => (
            <DrillCard
              key={drill.key} drill={drill} number={i + 1} listId={listId}
              onChange={(next) => patch({ drills: replaceAt(draft.drills, i, next) })}
              onRemove={() => patch({ drills: removeAt(draft.drills, i) })}
            />
          ))}

      <Button
        icon={Plus} fullWidth
        onClick={() =>
          strength
            ? patch({ exercises: [...draft.exercises, newExercise(db)] })
            : patch({ drills: [...draft.drills, newDrill()] })}
      >
        {strength ? 'Add exercise' : 'Add drill'}
      </Button>

      <Textarea label="Notes (optional)" rows={2} value={draft.notes} onValueChange={(notes) => patch({ notes })} />

      <div className="sticky bottom-[calc(var(--nav-height)+0.5rem)] z-20 flex items-center gap-3 surface-floating rounded-panel bg-raised p-3 md:bottom-4">
        <div className="min-w-0 flex-1 text-sm">
          {complete ? (
            <>
              <p className="tabular font-semibold text-str">+{xp} XP</p>
              <p className="text-xs text-muted">
                {multiplier > 1 ? `${multiplier}x multiplier on` : `All basics that day = ${FULL_DAY_MULTIPLIER}x`}
              </p>
            </>
          ) : (
            <p className="text-muted">{strength ? 'Enter reps for one set to save.' : 'Tick or fill in one drill to save.'}</p>
          )}
        </div>
        <Button variant="primary" tone="STR" icon={Check} disabled={!complete} onClick={onFinish}>
          {draft.original ? 'Done' : 'Finish'}
        </Button>
      </div>
      {confirmDialog}
    </div>
  );
}

function ExerciseCard({
  db, today, draft, exercise, number, listId, onChange, onRemove,
}: {
  db: Database; today: ISODate; draft: SessionDraft; exercise: ExerciseDraft; number: number; listId: string;
  onChange: (e: ExerciseDraft) => void; onRemove: () => void;
}) {
  const last = lastSetsFor(db, exercise.name, { excludeSessionId: draft.id, before: draft.date });
  const label = exercise.name.trim() || `Exercise ${number}`;
  const setSets = (sets: SetDraft[]) => onChange({ ...exercise, sets });
  const previous = exercise.sets.at(-1);

  return (
    <Card padding="sm" role="group" aria-label={label}>
      <div className="flex items-center gap-1">
        <Input
          label={`Exercise ${number} name`} hideLabel className="flex-1" list={listId} placeholder="Exercise name"
          autoComplete="off" value={exercise.name} onValueChange={(name) => onChange({ ...exercise, name })}
        />
        <IconButton icon={Trash2} label={`Remove ${label}`} onClick={onRemove} />
      </div>

      {last ? (
        <div className="mt-2 flex items-center gap-2 rounded-[calc(var(--radius-group)-1px)] bg-amber/12 py-1 pl-3 pr-1">
          <p className="tabular min-w-0 flex-1 text-sm">
            <span className="text-amber">Last:</span> {formatSets(last.sets)}
            <span className="text-muted"> · {relativeDay(last.date, today)}</span>
          </p>
          <Button
            variant="ghost" icon={History} className="pe-3! ps-2.5!" aria-label={`Use last sets for ${label}`}
            onClick={() => setSets(fillFromLast(exercise.sets, last.sets))}
          >
            Use last
          </Button>
        </div>
      ) : (
        exercise.name.trim() && <p className="mt-2 px-1 text-sm text-faint">No earlier sets for this exercise.</p>
      )}

      <div className="mt-3 space-y-2">
        {exercise.sets.length > 0 && (
          <div aria-hidden className="grid grid-cols-[1.25rem_1fr_1fr_2.75rem] gap-2 text-xs text-muted">
            <span /><span className="pl-1">Weight</span><span className="pl-1">Reps</span><span />
          </div>
        )}
        {exercise.sets.map((s, i) => (
          <div key={s.key} className="grid grid-cols-[1.25rem_1fr_1fr_2.75rem] items-center gap-2">
            <span aria-hidden className="tabular text-center text-sm text-muted">{i + 1}</span>
            <NumberInput
              label={`${label} set ${i + 1} weight in kg, empty for bodyweight`} hideLabel suffix="kg" max={1000} placeholder="Body"
              value={s.weightKg} onFocus={(e) => e.target.select()}
              onValueChange={(weightKg) => setSets(replaceAt(exercise.sets, i, { ...s, weightKg }))}
            />
            <NumberInput
              label={`${label} set ${i + 1} reps`} hideLabel integer max={1000}
              value={s.reps} onFocus={(e) => e.target.select()}
              onValueChange={(reps) => setSets(replaceAt(exercise.sets, i, { ...s, reps }))}
            />
            <IconButton icon={X} label={`Remove ${label} set ${i + 1}`} onClick={() => setSets(removeAt(exercise.sets, i))} />
          </div>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button icon={Plus} aria-label={`Add empty set to ${label}`} onClick={() => setSets([...exercise.sets, newSet()])}>Add set</Button>
        <Button
          icon={Copy} disabled={!previous?.reps} aria-label={`Copy previous set of ${label}`}
          onClick={() => setSets([...exercise.sets, newSet(previous)])}
        >
          Copy previous
        </Button>
      </div>
    </Card>
  );
}

function DrillCard({
  drill, number, listId, onChange, onRemove,
}: { drill: DrillDraft; number: number; listId: string; onChange: (d: DrillDraft) => void; onRemove: () => void }) {
  const label = drill.name.trim() || `Drill ${number}`;
  return (
    <Card padding="sm" role="group" aria-label={label}>
      <div className="flex items-center gap-1">
        <Input
          label={`Drill ${number} name`} hideLabel className="flex-1" list={listId} placeholder="Sprints, football, box jumps…"
          autoComplete="off" value={drill.name} onValueChange={(name) => onChange({ ...drill, name })}
        />
        <IconButton icon={Trash2} label={`Remove ${label}`} onClick={onRemove} />
      </div>
      <div className="mt-3 grid grid-cols-[7rem_1fr] gap-2">
        <NumberInput
          label="Duration" suffix="min" max={1440} value={drill.durationMin}
          onValueChange={(durationMin) => onChange({ ...drill, durationMin, done: drill.done || Boolean(durationMin) })}
        />
        <Input
          label="Detail" placeholder="8 × 60 m" value={drill.detail}
          onValueChange={(detail) => onChange({ ...drill, detail, done: drill.done || Boolean(detail.trim()) })}
        />
      </div>
      <Checkbox
        className="mt-1" tone="STR" label={<span>Done<span className="sr-only">: {label}</span></span>}
        checked={drill.done} onCheckedChange={(done) => onChange({ ...drill, done })}
      />
    </Card>
  );
}
