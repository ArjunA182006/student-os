'use client';

import { Check, Trash2 } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button, Input, NumberInput, Textarea } from '@/components/ui';
import { XP, useActions } from '@/lib/store';
import type { InterestTrack, Milestone } from '@/lib/types';
import { TRACK_COLORS } from './constants';

const MAX_MILESTONE_XP = 500;

/** Adds a track, or renames and recolours an existing one. Submit button comes from the Modal. */
export function TrackForm({ formId, track, onDone }: { formId: string; track?: InterestTrack; onDone: () => void }) {
  const actions = useActions();
  const colorName = useId();
  const [name, setName] = useState(track?.name ?? '');
  const [color, setColor] = useState(track?.color ?? TRACK_COLORS[0].value);
  const [milestones, setMilestones] = useState('');
  const [submitted, setSubmitted] = useState(false);
  // Keep a colour that came from an imported file selectable.
  const palette = TRACK_COLORS.some((c) => c.value === track?.color) || !track
    ? TRACK_COLORS
    : [...TRACK_COLORS, { name: 'Current', value: track.color }];

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!name.trim()) return;
    if (track) actions.updateTrack({ id: track.id, name, color });
    else {
      const titles = milestones.split('\n').map((t) => t.trim()).filter(Boolean);
      actions.addTrack({ name, color, milestones: titles.map((title) => ({ title })) });
    }
    onDone();
  };

  return (
    <form id={formId} noValidate onSubmit={onSubmit} className="space-y-4">
      <Input
        label="Name" value={name} onValueChange={setName} placeholder="Build a portfolio site" data-autofocus
        error={submitted && !name.trim() ? 'Give the track a name.' : undefined}
      />
      <fieldset>
        <legend className="mb-1.5 text-sm text-muted">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {palette.map((c) => (
            <label
              key={c.value}
              className="relative grid size-11 cursor-pointer place-items-center rounded-control has-focus-visible:outline-2 has-focus-visible:outline-int"
            >
              <input
                type="radio" name={colorName} value={c.value} checked={color === c.value}
                onChange={() => setColor(c.value)} className="absolute opacity-0"
              />
              <span aria-hidden className="grid size-8 place-items-center rounded-full text-bg" style={{ backgroundColor: c.value }}>
                {color === c.value && <Check size={16} strokeWidth={2.5} />}
              </span>
              <span className="sr-only">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {!track && (
        <Textarea
          label="First milestones (optional)" value={milestones} onValueChange={setMilestones} rows={4}
          placeholder={'Sketch the layout\nBuild the landing page'}
          hint={`One per line, ${XP.milestoneDefault} XP each. You can change them later.`}
        />
      )}
    </form>
  );
}

export interface MilestoneFormProps {
  formId: string;
  trackId: string;
  /** Omit to add a new milestone. */
  milestone?: Milestone;
  onDone: () => void;
  onDelete: () => void;
}

export function MilestoneForm({ formId, trackId, milestone, onDone, onDelete }: MilestoneFormProps) {
  const actions = useActions();
  const [title, setTitle] = useState(milestone?.title ?? '');
  const [xp, setXp] = useState<number | null>(milestone?.xp ?? XP.milestoneDefault);
  const [submitted, setSubmitted] = useState(false);
  const xpError = xp === null || xp > MAX_MILESTONE_XP ? `Enter 0 to ${MAX_MILESTONE_XP} XP.` : undefined;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!title.trim() || xp === null || xpError) return;
    if (milestone) actions.updateMilestone({ trackId, milestoneId: milestone.id, title, xp });
    else actions.addMilestone({ trackId, title, xp });
    onDone();
  };

  return (
    <form id={formId} noValidate onSubmit={onSubmit} className="space-y-4">
      <Input
        label="Milestone" value={title} onValueChange={setTitle} placeholder="Deploy it" data-autofocus
        error={submitted && !title.trim() ? 'Describe the milestone.' : undefined}
      />
      <NumberInput
        label="CRAFT XP" value={xp} onValueChange={setXp} integer suffix="XP"
        hint={`${XP.milestoneDefault} is typical. Give bigger steps more.`} error={submitted ? xpError : undefined}
      />
      {milestone && (
        <Button variant="ghost" icon={Trash2} className="-ml-3.5 text-danger!" onClick={onDelete}>Delete milestone</Button>
      )}
    </form>
  );
}
