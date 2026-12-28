import { lastSetsFor, newId } from '@/lib/store';
import type { Database, ISODate, SessionKind, SetEntry, WorkoutSession, WorkoutTemplate } from '@/lib/types';

/**
 * The session form's state. Unlike a saved session it can hold half-filled rows; `toSession` keeps
 * only the finished ones. `key`s are React keys, so removing a row does not shift the others' focus.
 */
export interface SetDraft {
  key: string;
  reps: number | null;
  /** null = bodyweight. */
  weightKg: number | null;
}
export interface ExerciseDraft {
  key: string;
  name: string;
  sets: SetDraft[];
}
export interface DrillDraft {
  key: string;
  name: string;
  durationMin: number | null;
  detail: string;
  /** Template drills start unticked, so only the ones actually done are saved. */
  done: boolean;
}
export interface SessionDraft {
  id: string;
  date: ISODate;
  templateId?: string;
  name: string;
  kind: SessionKind;
  exercises: ExerciseDraft[];
  drills: DrillDraft[];
  notes: string;
  /** The session as it was before editing; null for a new one. */
  original: WorkoutSession | null;
  dirty: boolean;
}

const DEFAULT_SETS = 3;

export const newSet = (from?: Omit<SetDraft, 'key'>): SetDraft => ({
  key: newId(),
  reps: from?.reps ?? null,
  weightKg: from?.weightKg ?? null,
});
const setFromEntry = (s: SetEntry): SetDraft => newSet({ reps: s.reps, weightKg: s.weightKg || null });

/** Starts with as many empty rows as last time. */
export function newExercise(db: Database, name = ''): ExerciseDraft {
  const count = lastSetsFor(db, name)?.sets.length ?? (name ? DEFAULT_SETS : 1);
  return { key: newId(), name, sets: Array.from({ length: count }, () => newSet()) };
}
export const newDrill = (name = '', done = true): DrillDraft => ({ key: newId(), name, durationMin: null, detail: '', done });

export function draftFromTemplate(db: Database, template: WorkoutTemplate, date: ISODate): SessionDraft {
  const strength = template.kind === 'strength';
  return {
    id: newId(), date, templateId: template.id, name: template.name, kind: template.kind, notes: '',
    exercises: strength ? template.exercises.map((n) => newExercise(db, n)) : [],
    drills: strength ? [] : template.exercises.map((n) => newDrill(n, false)),
    original: null, dirty: false,
  };
}

export function blankDraft(db: Database, kind: SessionKind, date: ISODate): SessionDraft {
  const strength = kind === 'strength';
  return {
    id: newId(), date, name: strength ? 'Strength' : 'Conditioning', kind, notes: '',
    exercises: strength ? [newExercise(db)] : [],
    drills: strength ? [] : [newDrill()],
    original: null, dirty: false,
  };
}

/** For today's session the template's untouched exercises come back too, so it can be continued. */
export function draftFromSession(db: Database, session: WorkoutSession, today: ISODate): SessionDraft {
  const template = session.date === today ? db.workoutTemplates.find((t) => t.id === session.templateId) : undefined;
  const logged = new Set([...session.exercises, ...session.drills].map((x) => x.name.trim().toLowerCase()));
  const missing =
    template?.kind === session.kind ? template.exercises.filter((n) => !logged.has(n.trim().toLowerCase())) : [];
  const strength = session.kind === 'strength';
  return {
    id: session.id, date: session.date, templateId: session.templateId, name: session.name, kind: session.kind,
    notes: session.notes ?? '',
    exercises: [
      ...session.exercises.map((e) => ({ key: newId(), name: e.name, sets: e.sets.map(setFromEntry) })),
      ...(strength ? missing.map((n) => newExercise(db, n)) : []),
    ],
    drills: [
      ...session.drills.map((d) => ({
        key: newId(), name: d.name, durationMin: d.durationMin ?? null, detail: d.detail ?? '', done: true,
      })),
      ...(strength ? [] : missing.map((n) => newDrill(n, false))),
    ],
    original: session, dirty: false,
  };
}

/** What would be saved: named exercises with at least one rep, and named drills that are ticked. */
export function toSession(d: SessionDraft): WorkoutSession {
  return {
    id: d.id, date: d.date, templateId: d.templateId, name: d.name, kind: d.kind,
    exercises: d.exercises
      .map((e) => ({
        name: e.name,
        sets: e.sets.flatMap((s) => (s.reps ? [{ reps: s.reps, weightKg: s.weightKg ?? 0 }] : [])),
      }))
      .filter((e) => e.name.trim() && e.sets.length),
    drills: d.drills
      .filter((x) => x.done && x.name.trim())
      .map((x) => ({ name: x.name, durationMin: x.durationMin || undefined, detail: x.detail })),
    notes: d.notes,
  };
}
export const hasContent = (s: Pick<WorkoutSession, 'exercises' | 'drills'>) => s.exercises.length + s.drills.length > 0;

/** Fills the rows that have no reps yet with last time's sets; sets already entered stay. */
export function fillFromLast(sets: SetDraft[], last: readonly SetEntry[]): SetDraft[] {
  return Array.from({ length: Math.max(sets.length, last.length) }, (_, i) =>
    sets[i]?.reps || !last[i] ? sets[i] : { ...setFromEntry(last[i]), key: sets[i]?.key ?? newId() });
}

export const formatNumber = (n: number) => Math.round(n).toLocaleString('en-US');
