'use client';

import { Pill, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button, Card, CheckRow, IconButton, Input, Modal, SectionHeader } from '@/components/ui';
import { isNutritionCheckDone, XP, type Actions } from '@/lib/store';
import type { Database, ISODate, NutritionCheck } from '@/lib/types';
import { useConfirm } from '../useConfirm';

export function Supplements({ db, date, actions }: { db: Database; date: ISODate; actions: Actions }) {
  const [managing, setManaging] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  return (
    <Card>
      <SectionHeader
        title="Supplements" icon={Pill} tone="STR"
        action={
          <Button variant="ghost" className="px-3!" onClick={() => setManaging(true)}>
            {db.nutritionChecks.length ? 'Manage' : 'Add'}<span className="sr-only"> supplements</span>
          </Button>
        }
      />
      {db.nutritionChecks.length ? (
        <div className="space-y-2">
          {db.nutritionChecks.map((c) => (
            <CheckRow
              key={c.id} tone="STR" label={c.name} trailing={`+${XP.nutritionCheck} XP`} checked={isNutritionCheckDone(db, c.id, date)}
              onCheckedChange={(done) => actions.toggleNutritionCheck({ checkId: c.id, date, done })}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Add creatine, whey or vitamins to tick them off each day.</p>
      )}
      <Modal open={managing} onClose={() => setManaging(false)} title="Supplements">
        <div className="space-y-2">
          {db.nutritionChecks.map((c) => (
            <RenameRow
              key={c.id} check={c} onRename={(name) => actions.renameNutritionCheck({ id: c.id, name })}
              onDelete={() => confirm({
                title: `Delete ${c.name}?`, description: 'Its past ticks stop counting, so the XP they earned goes too.',
                confirmLabel: 'Delete', onConfirm: () => actions.deleteNutritionCheck({ id: c.id }),
              })}
            />
          ))}
          <AddRow onAdd={(name) => actions.addNutritionCheck({ name })} />
        </div>
      </Modal>
      {confirmDialog}
    </Card>
  );
}

/** Saves the new name on Enter or when the field loses focus; an empty name is put back. */
function RenameRow({ check, onRename, onDelete }: { check: NutritionCheck; onRename: (name: string) => void; onDelete: () => void }) {
  const [name, setName] = useState(check.name);
  const commit = () => {
    if (!name.trim()) setName(check.name);
    else if (name.trim() !== check.name) onRename(name);
  };
  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
    >
      <Input label={`Name of ${check.name}`} hideLabel className="flex-1" value={name} onValueChange={setName} onBlur={commit} />
      <IconButton icon={Trash2} label={`Delete ${check.name}`} onClick={onDelete} />
    </form>
  );
}

function AddRow({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name);
    setName('');
  };
  return (
    <form onSubmit={submit} className="flex items-end gap-2 pt-2">
      <Input label="New supplement" className="flex-1" placeholder="Creatine 5 g" value={name} onValueChange={setName} />
      <Button type="submit" icon={Plus} disabled={!name.trim()}>Add</Button>
    </form>
  );
}
