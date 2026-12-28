'use client';

import { useState, type FormEvent } from 'react';
import { Button, Checkbox, Input, NumberInput, Select } from '@/components/ui';
import type { Meal, NutritionFacts } from '@/lib/types';
import { formatNumber } from '../session-draft';
import { MEALS } from './meals';

export interface FoodFormProps {
  initial?: NutritionFacts;
  /** Omit for favourites, which belong to no meal. */
  initialMeal?: Meal;
  /** Offers "Save as favourite" too. */
  allowFavourite?: boolean;
  submitLabel: string;
  onSubmit: (facts: NutritionFacts, extra: { meal: Meal | undefined; favourite: boolean }) => void;
  onCancel: () => void;
}

export function FoodForm({ initial, initialMeal, allowFavourite, submitLabel, onSubmit, onCancel }: FoodFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [portion, setPortion] = useState(initial?.portion ?? '');
  const [kcal, setKcal] = useState<number | null>(initial?.kcal ?? null);
  const [protein, setProtein] = useState<number | null>(initial?.proteinG ?? null);
  const [carbs, setCarbs] = useState<number | null>(initial?.carbsG ?? null);
  const [fat, setFat] = useState<number | null>(initial?.fatG ?? null);
  const [fiber, setFiber] = useState<number | null>(initial?.fiberG ?? null);
  const [meal, setMeal] = useState(initialMeal);
  const [favourite, setFavourite] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fromMacros = Math.round((protein ?? 0) * 4 + (carbs ?? 0) * 4 + (fat ?? 0) * 9);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!name.trim() || kcal === null) return;
    onSubmit(
      { name, portion, kcal, proteinG: protein ?? 0, carbsG: carbs ?? 0, fatG: fat ?? 0, fiberG: fiber ?? undefined },
      { meal, favourite },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="Food" placeholder="Dal tadka" value={name} onValueChange={setName} data-autofocus
        error={submitted && !name.trim() ? 'Name the food.' : undefined}
      />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Portion" placeholder="1 bowl (200 g)" value={portion} onValueChange={setPortion} />
        <NumberInput
          label="Calories" suffix="kcal" max={10000} value={kcal} onValueChange={setKcal}
          error={submitted && kcal === null ? 'Enter the calories.' : undefined}
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <NumberInput label="Protein" suffix="g" max={1000} value={protein} onValueChange={setProtein} />
        <NumberInput label="Carbs" suffix="g" max={1000} value={carbs} onValueChange={setCarbs} />
        <NumberInput label="Fat" suffix="g" max={1000} value={fat} onValueChange={setFat} />
      </div>
      {kcal === null && fromMacros > 0 && (
        <Button fullWidth onClick={() => setKcal(fromMacros)}>Use {formatNumber(fromMacros)} kcal from the macros</Button>
      )}
      <div className="grid grid-cols-2 gap-3">
        <NumberInput label="Fibre (optional)" suffix="g" max={500} value={fiber} onValueChange={setFiber} />
        {meal && <Select label="Meal" value={meal} onValueChange={setMeal} options={MEALS} />}
      </div>
      {allowFavourite && (
        <Checkbox tone="amber" label="Save as favourite" checked={favourite} onCheckedChange={setFavourite} />
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" tone="STR">{submitLabel}</Button>
      </div>
    </form>
  );
}
