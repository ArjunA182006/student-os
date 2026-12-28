'use client';

import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Badge, Button, Card, cx, EmptyState, SectionHeader } from '@/components/ui';
import { formatDate, formatSets, recentSessions, relativeDay } from '@/lib/store';
import type { Database, ISODate, WorkoutSession } from '@/lib/types';
import { useConfirm } from './useConfirm';

const PAGE = 8;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function summary(s: WorkoutSession): string {
  if (s.kind === 'strength')
    return `${plural(s.exercises.length, 'exercise')} · ${plural(s.exercises.reduce((n, e) => n + e.sets.length, 0), 'set')}`;
  const minutes = s.drills.reduce((n, d) => n + (d.durationMin ?? 0), 0);
  return plural(s.drills.length, 'drill') + (minutes ? ` · ${minutes} min` : '');
}

export function SessionList({
  db, today, onEdit, onDelete,
}: { db: Database; today: ISODate; onEdit: (s: WorkoutSession) => void; onDelete: (s: WorkoutSession) => void }) {
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();
  const id = useId();
  const sessions = recentSessions(db, limit);

  return (
    <Card>
      <SectionHeader title="Recent sessions" />
      {!sessions.length && <EmptyState title="No sessions yet" description="Start one above; it shows up here." className="py-4" />}
      <ul className="divide-y divide-line">
        {sessions.map((s) => {
          const open = s.id === openId;
          return (
            <li key={s.id}>
              <button
                type="button" aria-expanded={open} aria-controls={open ? `${id}-${s.id}` : undefined}
                onClick={() => setOpenId(open ? null : s.id)}
                className="flex min-h-14 w-full items-center gap-3 rounded-lg py-2 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{s.name}</span>
                    <Badge tone={s.kind === 'strength' ? 'STR' : 'amber'}>{s.kind === 'strength' ? 'Strength' : 'Conditioning'}</Badge>
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {formatDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })} ({relativeDay(s.date, today)}) · {summary(s)}
                  </span>
                </span>
                <ChevronDown size={16} aria-hidden className={cx('shrink-0 text-muted transition-transform', open && 'rotate-180')} />
              </button>
              {open && (
                <div id={`${id}-${s.id}`} className="pb-3">
                  <dl className="space-y-1.5 text-sm">
                    {s.exercises.map((e, i) => (
                      <div key={i}><dt className="text-muted">{e.name}</dt><dd className="tabular">{formatSets(e.sets)}</dd></div>
                    ))}
                    {s.drills.map((d, i) => (
                      <div key={i}>
                        <dt className="text-muted">{d.name}</dt>
                        <dd>{[d.durationMin && `${d.durationMin} min`, d.detail].filter(Boolean).join(' · ') || 'Done'}</dd>
                      </div>
                    ))}
                  </dl>
                  {s.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">{s.notes}</p>}
                  <div className="mt-3 flex gap-2">
                    <Button icon={Pencil} onClick={() => onEdit(s)}>Edit</Button>
                    <Button
                      variant="ghost" icon={Trash2}
                      onClick={() => confirm({
                        title: `Delete ${s.name}?`, confirmLabel: 'Delete session', onConfirm: () => onDelete(s),
                        description: `The session of ${formatDate(s.date)} and its XP are removed. That day's calorie target may drop too.`,
                      })}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {db.workoutSessions.length > limit && (
        <Button variant="ghost" fullWidth className="mt-2" onClick={() => setLimit(limit + PAGE * 2)}>Show more</Button>
      )}
      {confirmDialog}
    </Card>
  );
}
