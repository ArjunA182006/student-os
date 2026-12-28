'use client';

import { useState, type FormEvent } from 'react';
import { Button, cx, Input, Segmented } from '@/components/ui';
import type { Habit, HabitSlot } from '@/lib/types';

const ICONS = ['💧', '🛏️', '🧘', '🏃', '📖', '🎒', '🌙', '🪥', '🥗', '📵'];
const SLOT_OPTIONS = [
  { value: 'AM', label: 'Morning' },
  { value: 'PM', label: 'Night' },
] as const;

export interface HabitFormValues {
  name: string;
  slot: HabitSlot;
  icon: string;
}

/** Render inside a <Modal>, so it starts fresh each time it opens. */
export function HabitForm({ habit, onSubmit, onCancel }: {
  /** Omit when adding. */
  habit?: Habit;
  onSubmit: (values: HabitFormValues) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(habit?.name ?? '');
  const [slot, setSlot] = useState<HabitSlot>(habit?.slot ?? 'AM');
  const [icon, setIcon] = useState(habit?.icon ?? '');
  const [error, setError] = useState<string>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Give the habit a name.');
    onSubmit({ name, slot, icon });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Input
        label="Name" value={name} error={error} maxLength={60} placeholder="Drink 500 ml water" autoComplete="off" data-autofocus
        onValueChange={(v) => {
          setName(v);
          setError(undefined);
        }}
      />
      <Segmented label="When" value={slot} onValueChange={setSlot} options={SLOT_OPTIONS} />
      <div>
        <Input label="Icon (optional)" value={icon} onValueChange={setIcon} maxLength={8} placeholder="Any emoji" autoComplete="off" />
        <div role="group" aria-label="Suggested icons" className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
          {ICONS.map((i) => (
            <button
              key={i} type="button" aria-label={`Use ${i}`} aria-pressed={icon === i}
              onClick={() => setIcon(icon === i ? '' : i)}
              className={cx('min-h-11 rounded-control border text-lg', icon === i ? 'border-vit bg-vit/12' : 'border-line bg-raised hover:border-line-strong')}
            >
              {i}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" tone="VIT">{habit ? 'Save' : 'Add habit'}</Button>
      </div>
    </form>
  );
}
