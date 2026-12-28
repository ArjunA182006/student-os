import { addDays } from '../dates';
import type {
  BodyProfile,
  BodyWeightEntry,
  DailyActivity,
  Database,
  FoodEntry,
  ISODate,
  Meal,
  NutritionFacts,
  NutritionGoal,
  SessionKind,
} from '../types';

export const ACTIVITY_FACTOR: Record<DailyActivity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
};
export const FAT_PER_KG = 0.8;

export const defaultProteinPerKg = (goal: NutritionGoal) => (goal === 'cut' ? 2.0 : 1.8);

/** Starting values for the profile form. */
export function defaultProfile(goal: NutritionGoal = 'cut'): BodyProfile {
  return {
    sex: 'male',
    birthYear: 2005,
    heightCm: 172,
    goal,
    dailyActivity: 'light',
    cutDeficitPct: 20,
    bulkSurplusPct: 10,
    workoutBonusKcal: { strength: 250, conditioning: 350 },
    proteinPerKg: defaultProteinPerKg(goal),
  };
}

/**
 * Body weight to use for a date: the mean of the 7 days ending on it, else the latest earlier
 * entry, else the first later one. Looking back from the date keeps past targets stable.
 */
export function weightForDate(weights: readonly BodyWeightEntry[], date: ISODate): number | null {
  const weekStart = addDays(date, -6);
  let sum = 0;
  let count = 0;
  let before: BodyWeightEntry | null = null;
  let after: BodyWeightEntry | null = null;
  for (const w of weights) {
    if (w.date <= date) {
      if (w.date >= weekStart) {
        sum += w.kg;
        count++;
      }
      if (!before || w.date > before.date) before = w;
    } else if (!after || w.date < after.date) after = w;
  }
  if (count) return sum / count;
  return (before ?? after)?.kg ?? null;
}

/** Mifflin–St Jeor. */
export function computeBmr(profile: BodyProfile, weightKg: number, date: ISODate): number {
  const age = Math.max(0, Number(date.slice(0, 4)) - profile.birthYear);
  return 10 * weightKg + 6.25 * profile.heightCm - 5 * age + (profile.sex === 'male' ? 5 : -161);
}

export interface NutritionTarget {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  bmr: number;
  weightKg: number;
  goal: NutritionGoal;
  /** Target without the workout bonus. */
  restDayKcal: number;
  /** 0 on a rest day. */
  workoutBonusKcal: number;
  isTrainingDay: boolean;
  isManual: boolean;
  /** The formula landed under BMR and was raised to it. Show a warning. */
  floored: boolean;
  /** A manual target sits under BMR. Respected, but show a warning. */
  manualBelowBmr: boolean;
}

export function computeTarget(
  profile: BodyProfile,
  weightKg: number,
  date: ISODate,
  sessionKinds: readonly SessionKind[],
): NutritionTarget {
  const bmr = computeBmr(profile, weightKg, date);
  const isManual = profile.manualTargetKcal !== undefined;
  let rest: number;
  let floored = false;
  if (profile.manualTargetKcal !== undefined) {
    rest = profile.manualTargetKcal;
  } else {
    const factor =
      profile.goal === 'cut'
        ? 1 - profile.cutDeficitPct / 100
        : profile.goal === 'bulk'
          ? 1 + profile.bulkSurplusPct / 100
          : 1;
    rest = bmr * ACTIVITY_FACTOR[profile.dailyActivity] * factor;
    // The floor applies before the bonus, so a training day is always worth the full bonus.
    if (rest < bmr) {
      rest = bmr;
      floored = true;
    }
  }
  const bonus = sessionKinds.length
    ? Math.max(...sessionKinds.map((k) => profile.workoutBonusKcal[k]))
    : 0;
  const restDayKcal = Math.round(rest);
  const kcal = restDayKcal + Math.round(bonus);
  const proteinG = Math.round(profile.proteinPerKg * weightKg);
  const fatG = Math.round(FAT_PER_KG * weightKg);
  return {
    kcal,
    proteinG,
    fatG,
    carbsG: Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4)),
    bmr: Math.round(bmr),
    weightKg,
    goal: profile.goal,
    restDayKcal,
    workoutBonusKcal: Math.round(bonus),
    isTrainingDay: sessionKinds.length > 0,
    isManual,
    floored,
    manualBelowBmr: isManual && rest < bmr,
  };
}

/** null until there is both a profile and at least one body weight. */
export function targetForDate(db: Database, date: ISODate): NutritionTarget | null {
  if (!db.profile) return null;
  const weight = weightForDate(db.bodyWeights, date);
  if (weight === null) return null;
  const kinds = db.workoutSessions.filter((s) => s.date === date).map((s) => s.kind);
  return computeTarget(db.profile, weight, date, kinds);
}

export interface MacroTotals {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export function sumFoods(foods: readonly NutritionFacts[]): MacroTotals {
  const t: MacroTotals = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 };
  for (const f of foods) {
    t.kcal += f.kcal;
    t.proteinG += f.proteinG;
    t.carbsG += f.carbsG;
    t.fatG += f.fatG;
    t.fiberG += f.fiberG ?? 0;
  }
  return t;
}

/** Entries of one day, by time. */
export const foodsOn = (db: Database, date: ISODate): FoodEntry[] =>
  db.foodEntries.filter((f) => f.date === date).sort((a, b) => a.time.localeCompare(b.time));

export interface NutritionDay {
  date: ISODate;
  entries: FoodEntry[];
  totals: MacroTotals;
  /** null until a profile and a body weight exist. */
  target: NutritionTarget | null;
  /** Negative when over target; null without a target. */
  remainingKcal: number | null;
}

export function nutritionDay(db: Database, date: ISODate): NutritionDay {
  const entries = foodsOn(db, date);
  const totals = sumFoods(entries);
  const target = targetForDate(db, date);
  return { date, entries, totals, target, remainingKcal: target ? target.kcal - totals.kcal : null };
}

/**
 * Whether a day's intake counts as on target.
 * Maintain/bulk: within ±10%. Cut: at or under target but not below BMR. When the target itself
 * is close to (or under) BMR that window would vanish, so its lower edge is never above 90% of
 * the target.
 */
export function isCalorieTargetHit(eatenKcal: number, target: NutritionTarget): boolean {
  if (eatenKcal <= 0) return false;
  if (target.goal === 'cut') {
    return eatenKcal <= target.kcal && eatenKcal >= Math.min(target.bmr, target.kcal * 0.9);
  }
  return Math.abs(eatenKcal - target.kcal) <= target.kcal * 0.1;
}

/** Foods logged before, newest first, one per name + portion. For one-tap re-logging. */
export function recentFoods(db: Database, limit = 10): FoodEntry[] {
  const seen = new Set<string>();
  const out: FoodEntry[] = [];
  const newest = [...db.foodEntries].sort((a, b) =>
    `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`),
  );
  for (const f of newest) {
    const key = `${f.name.trim().toLowerCase()}|${f.portion.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
    if (out.length === limit) break;
  }
  return out;
}

/** Sensible default meal for a time of day ('HH:mm'). */
export function mealForTime(time: string): Meal {
  const h = Number(time.slice(0, 2));
  if (h >= 5 && h < 11) return 'breakfast';
  if (h >= 12 && h < 16) return 'lunch';
  if (h >= 19 && h < 23) return 'dinner';
  return 'snack';
}
