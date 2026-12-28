import { emptyDb } from '@/lib/storage/schema';
import type { ActionContext } from '@/lib/store/actions';
import type { AssessmentComponent, Course, Database, Habit } from '@/lib/types';

export const TODAY = '2026-12-28';

export function ctx(today = TODAY): ActionContext {
  let n = 0;
  return { today, time: '13:00', newId: () => `id-${++n}` };
}

export const db = (patch: Partial<Database> = {}): Database => ({ ...emptyDb(TODAY), ...patch });

export const habit = (id: string, patch: Partial<Habit> = {}): Habit => ({
  id, name: id, slot: 'AM', order: 0, createdOn: '2026-01-01', ...patch,
});

/** Component spec: [weight, maxMarks, scored]. */
export function course(id: string, credits: number, ...parts: [number, number, number | null][]): Course {
  const components: AssessmentComponent[] = parts.map(([weight, maxMarks, scored], i) => ({
    id: `${id}-${i}`, name: `C${i}`, weight, maxMarks, scored,
  }));
  return { id, name: id, credits, components, bosses: [] };
}
