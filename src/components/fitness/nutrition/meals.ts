import type { Meal, NutritionFacts, NutritionGoal } from '@/lib/types';
import { formatNumber } from '../session-draft';

export const MEALS: readonly { value: Meal; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];
export const GOALS: readonly { value: NutritionGoal; label: string }[] = [
  { value: 'cut', label: 'Cut' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'bulk', label: 'Bulk' },
];
export const goalLabel = (goal: NutritionGoal) => GOALS.find((g) => g.value === goal)?.label ?? goal;

/** The same test the store uses to avoid duplicate favourites. */
export const isSameFood = (a: NutritionFacts, b: NutritionFacts) => a.name === b.name && a.portion === b.portion;

export const macroLine = (f: NutritionFacts) =>
  `P ${formatNumber(f.proteinG)} · C ${formatNumber(f.carbsG)} · F ${formatNumber(f.fatG)} g`;
