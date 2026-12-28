'use client';

import { Archive, ArrowDown, ArrowUp, ChevronDown, Pencil, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, ConfirmDialog, IconButton, Modal, SectionHeader } from '@/components/ui';
import { activeHabits, formatDate, restorableHabits, type Actions } from '@/lib/store';
import type { Database, Habit, ISODate } from '@/lib/types';
import { HabitForm } from './HabitForm';
import { SlotHeading, SLOTS } from './HabitGroup';

export function ManageHabits({ db, today, actions }: { db: Database; today: ISODate; actions: Actions }) {
  const [editing, setEditing] = useState<Habit | null>(null);
  const [archiving, setArchiving] = useState<Habit | null>(null);
  const archived = restorableHabits(db);

  return (
    <Card>
      <SectionHeader title="Manage habits" subtitle="Rename, move or archive. Past days keep their history." />
      <div className="space-y-5">
        {SLOTS.map(({ slot, name }) => {
          const habits = activeHabits(db, today, slot);
          return (
            <div key={slot}>
              <SlotHeading slot={slot} />
              {!habits.length && <p className="text-sm text-faint">No {name.toLowerCase()} habits.</p>}
              <ul className="space-y-2">
                {habits.map((h, i) => (
                  <li key={h.id} className="flex flex-wrap items-center gap-x-2 surface rounded-control bg-raised/50 px-3 py-1.5">
                    <p className="min-w-0 basis-full break-words pt-1.5 text-sm font-medium sm:flex-1 sm:basis-0 sm:pt-0">
                      {h.icon && <span aria-hidden className="mr-2">{h.icon}</span>}
                      {h.name}
                    </p>
                    <div className="-ml-3 flex flex-1 sm:ml-0 sm:flex-none">
                      <IconButton icon={ArrowUp} label={`Move ${h.name} up`} disabled={i === 0} onClick={() => actions.moveHabit({ id: h.id, direction: 'up' })} />
                      <IconButton icon={ArrowDown} label={`Move ${h.name} down`} disabled={i === habits.length - 1} onClick={() => actions.moveHabit({ id: h.id, direction: 'down' })} />
                      <IconButton icon={Pencil} label={`Edit ${h.name}`} className="ml-auto" onClick={() => setEditing(h)} />
                      <IconButton icon={Archive} label={`Archive ${h.name}`} onClick={() => setArchiving(h)} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {archived.length > 0 && (
        <details className="group mt-5 border-t border-line pt-2">
          <summary className="flex min-h-11 list-none items-center gap-2 rounded-lg text-sm font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            <ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
            Archived ({archived.length})
          </summary>
          <ul className="divide-y divide-line">
            {archived.map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm">
                    {h.icon && <span aria-hidden className="mr-2">{h.icon}</span>}
                    {h.name}
                  </p>
                  {h.archivedOn && <p className="text-xs text-faint">Archived {formatDate(h.archivedOn)}</p>}
                </div>
                <Button icon={RotateCcw} aria-label={`Restore ${h.name}`} onClick={() => actions.restoreHabit({ id: h.id })}>Restore</Button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Edit habit">
        {editing && (
          <HabitForm
            habit={editing}
            onCancel={() => setEditing(null)}
            onSubmit={(values) => {
              actions.updateHabit({ id: editing.id, ...values });
              setEditing(null);
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={archiving !== null}
        onClose={() => setArchiving(null)}
        onConfirm={() => archiving && actions.archiveHabit({ id: archiving.id })}
        title={`Archive ${archiving?.name ?? 'habit'}?`}
        description="It leaves your list from today. Earlier days and the XP they earned stay, and you can restore it later."
        confirmLabel="Archive habit"
      />
    </Card>
  );
}
