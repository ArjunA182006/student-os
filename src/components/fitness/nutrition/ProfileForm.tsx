'use client';

import { useState, type FormEvent } from 'react';
import { Button, NumberInput, Segmented, Select } from '@/components/ui';
import { computeTarget, defaultProfile, defaultProteinPerKg } from '@/lib/store';
import type { BodyProfile, DailyActivity, ISODate, NutritionGoal } from '@/lib/types';
import { formatNumber } from '../session-draft';
import { GOALS } from './meals';
import { TargetWarnings } from './TargetWarnings';

const SEXES = [{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }] as const;
const ACTIVITY: readonly { value: DailyActivity; label: string }[] = [
  { value: 'sedentary', label: 'Mostly sitting' },
  { value: 'light', label: 'Light: walking around campus' },
  { value: 'moderate', label: 'Moderate: on your feet a lot' },
];

export interface ProfileFormProps {
  profile: BodyProfile | null;
  /** The weight targets are based on; null asks for one. */
  weightKg: number | null;
  today: ISODate;
  /** `kg` is set only when the form asked for a weight. */
  onSave: (profile: BodyProfile, kg: number | null) => void;
  onCancel?: () => void;
}

export function ProfileForm({ profile, weightKg, today, onSave, onCancel }: ProfileFormProps) {
  const [form, setForm] = useState<BodyProfile>(() => profile ?? defaultProfile('cut'));
  const [kg, setKg] = useState<number | null>(null);
  // Required numbers that are currently empty; the form keeps their last value meanwhile.
  const [empty, setEmpty] = useState<ReadonlySet<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  const patch = (p: Partial<BodyProfile>) => setForm((f) => ({ ...f, ...p }));
  /** Props for a required number field. */
  const required = (id: string, value: number, apply: (n: number) => void) => ({
    value: empty.has(id) ? null : value,
    onValueChange: (n: number | null) => {
      const next = new Set(empty);
      if (n === null) next.add(id);
      else {
        next.delete(id);
        apply(n);
      }
      setEmpty(next);
    },
    error: submitted && empty.has(id) ? 'Required' : undefined,
  });
  const setGoal = (goal: NutritionGoal) =>
    setForm((f) => ({
      ...f, goal,
      // Follows the goal unless it was changed by hand.
      proteinPerKg: f.proteinPerKg === defaultProteinPerKg(f.goal) ? defaultProteinPerKg(goal) : f.proteinPerKg,
    }));

  const weight = weightKg ?? kg;
  const valid = empty.size === 0 && weight !== null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (valid) onSave(form, weightKg === null ? kg : null);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Segmented label="Goal" value={form.goal} onValueChange={setGoal} options={GOALS} />
      <Segmented
        label="Sex (used by the calorie formula)" value={form.sex} onValueChange={(sex) => patch({ sex })} options={SEXES}
      />
      <div className="grid grid-cols-2 gap-3">
        <NumberInput
          label="Birth year" integer min={1920} max={Number(today.slice(0, 4)) - 13}
          {...required('birthYear', form.birthYear, (birthYear) => patch({ birthYear }))}
        />
        <NumberInput
          label="Height" suffix="cm" min={100} max={250}
          {...required('heightCm', form.heightCm, (heightCm) => patch({ heightCm }))}
        />
        {weightKg === null && (
          <NumberInput
            label="Weight today" suffix="kg" min={20} max={400} value={kg} onValueChange={setKg}
            error={submitted && kg === null ? 'Required' : undefined}
          />
        )}
        {form.goal === 'cut' && (
          <NumberInput
            label="Cut deficit" suffix="%" max={40}
            {...required('cut', form.cutDeficitPct, (cutDeficitPct) => patch({ cutDeficitPct }))}
          />
        )}
        {form.goal === 'bulk' && (
          <NumberInput
            label="Bulk surplus" suffix="%" max={40}
            {...required('bulk', form.bulkSurplusPct, (bulkSurplusPct) => patch({ bulkSurplusPct }))}
          />
        )}
        <NumberInput
          label="Protein per kg" suffix="g" min={0.5} max={4}
          {...required('protein', form.proteinPerKg, (proteinPerKg) => patch({ proteinPerKg }))}
        />
      </div>
      <Select
        label="Daily activity outside the gym" value={form.dailyActivity}
        onValueChange={(dailyActivity) => patch({ dailyActivity })} options={ACTIVITY}
      />
      <div className="grid grid-cols-2 items-end gap-3">
        <NumberInput
          label="Extra on strength days" suffix="kcal" integer max={2000}
          {...required('strength', form.workoutBonusKcal.strength, (strength) =>
            setForm((f) => ({ ...f, workoutBonusKcal: { ...f.workoutBonusKcal, strength } })))}
        />
        <NumberInput
          label="Extra on cardio / sport days" suffix="kcal" integer max={2000}
          {...required('conditioning', form.workoutBonusKcal.conditioning, (conditioning) =>
            setForm((f) => ({ ...f, workoutBonusKcal: { ...f.workoutBonusKcal, conditioning } })))}
        />
      </div>
      <NumberInput
        label="Manual rest-day target (optional)" suffix="kcal" integer min={500} max={10000}
        value={form.manualTargetKcal ?? null} onValueChange={(n) => patch({ manualTargetKcal: n ?? undefined })}
        hint="Replaces the calculated number. Training days still add the extra."
      />

      {weight === null ? (
        <p className="rounded-control bg-raised p-3 text-sm text-muted">Enter your weight to see your targets.</p>
      ) : (
        <Preview profile={form} weightKg={weight} today={today} />
      )}

      <div className="flex justify-end gap-2">
        {onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" variant="primary" tone="STR">Save targets</Button>
      </div>
    </form>
  );
}

function Preview({ profile, weightKg, today }: { profile: BodyProfile; weightKg: number; today: ISODate }) {
  const rest = computeTarget(profile, weightKg, today, []);
  const columns = [
    { label: 'Rest day', target: rest },
    { label: 'Strength day', target: computeTarget(profile, weightKg, today, ['strength']) },
    { label: 'Cardio / sport', target: computeTarget(profile, weightKg, today, ['conditioning']) },
  ];
  return (
    <div className="space-y-3 rounded-[calc(var(--radius-panel)-1px)] bg-raised p-3">
      <p className="text-sm text-muted">Your daily target at {Number(weightKg.toFixed(1))} kg</p>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {columns.map((c) => (
          <div key={c.label} className="flex flex-col-reverse justify-end">
            <dt className="text-xs text-muted">{c.label}</dt>
            <dd className="tabular text-lg font-semibold">{formatNumber(c.target.kcal)}<span className="sr-only"> kcal</span></dd>
          </div>
        ))}
      </dl>
      <p className="tabular text-sm text-muted">
        Rest day: {rest.proteinG} g protein, {rest.carbsG} g carbs, {rest.fatG} g fat. Training days add carbs.
      </p>
      <TargetWarnings target={rest} />
    </div>
  );
}
