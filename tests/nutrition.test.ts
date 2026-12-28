import { describe, expect, it } from 'vitest';
import {
  computeBmr, computeTarget, defaultProfile, isCalorieTargetHit, nutritionDay, recentFoods, targetForDate, weightForDate,
} from '@/lib/nutrition/targets';
import type { BodyProfile } from '@/lib/types';
import { TODAY, db } from './helpers';

const profile: BodyProfile = { ...defaultProfile('cut'), birthYear: 2006, heightCm: 175 };
// 10·75 + 6.25·175 − 5·20 + 5 = 1748.75
const BMR = 1748.75;

describe('nutrition targets', () => {
  it('computes BMR for both sexes', () => {
    expect(computeBmr(profile, 75, TODAY)).toBe(BMR);
    expect(computeBmr({ ...profile, sex: 'female' }, 75, TODAY)).toBe(BMR - 166);
  });
  it('applies activity and goal', () => {
    const kcal = (p: Partial<BodyProfile>) => computeTarget({ ...profile, ...p }, 75, TODAY, []).kcal;
    expect(kcal({})).toBe(Math.round(BMR * 1.375 * 0.8));
    expect(kcal({ goal: 'maintain' })).toBe(Math.round(BMR * 1.375));
    expect(kcal({ goal: 'bulk', dailyActivity: 'moderate' })).toBe(Math.round(BMR * 1.55 * 1.1));
  });
  it('adds the workout bonus, the larger one if both kinds were done', () => {
    const rest = computeTarget(profile, 75, TODAY, []);
    expect(computeTarget(profile, 75, TODAY, ['strength']).kcal).toBe(rest.kcal + 250);
    expect(computeTarget(profile, 75, TODAY, ['strength', 'conditioning', 'strength']).kcal).toBe(rest.kcal + 350);
    expect(rest).toMatchObject({ isTrainingDay: false, workoutBonusKcal: 0 });
  });
  it('never goes below BMR, and training still adds the whole bonus', () => {
    const p: BodyProfile = { ...profile, dailyActivity: 'sedentary' }; // 1.2 × 0.8 = 0.96 of BMR
    expect(computeTarget(p, 75, TODAY, [])).toMatchObject({ kcal: Math.round(BMR), floored: true });
    expect(computeTarget(p, 75, TODAY, ['strength']).kcal).toBe(Math.round(BMR) + 250);
  });
  it('lets a manual target replace the formula', () => {
    expect(computeTarget({ ...profile, manualTargetKcal: 1600 }, 75, TODAY, ['strength'])).toMatchObject({
      kcal: 1850, restDayKcal: 1600, isManual: true, manualBelowBmr: true, floored: false,
    });
  });
  it('splits macros', () => {
    const t = computeTarget(profile, 75, TODAY, []);
    expect(t).toMatchObject({ proteinG: 150, fatG: 60 });
    expect(Math.abs(t.proteinG * 4 + t.fatG * 9 + t.carbsG * 4 - t.kcal)).toBeLessThanOrEqual(2);
    expect(computeTarget({ ...profile, manualTargetKcal: 500 }, 75, TODAY, []).carbsG).toBe(0);
  });
  it('picks the weight for a date', () => {
    const w = [{ date: '2026-12-01', kg: 80 }, { date: '2026-12-22', kg: 76 }, { date: '2026-12-28', kg: 74 }];
    expect(weightForDate(w, '2026-12-28')).toBe(75);
    expect(weightForDate(w, '2026-12-15')).toBe(80);
    expect(weightForDate(w, '2026-11-01')).toBe(80);
    expect(weightForDate([], TODAY)).toBeNull();
  });
  it('has no target without a profile or a weight', () => {
    expect(targetForDate(db({ profile }), TODAY)).toBeNull();
    expect(targetForDate(db({ bodyWeights: [{ date: TODAY, kg: 75 }] }), TODAY)).toBeNull();
  });
  it('judges whether the calorie target was hit', () => {
    const cut = computeTarget(profile, 75, TODAY, []); // 1924, BMR 1749
    expect([1700, 1749, 1924, 1925, 0].map((k) => isCalorieTargetHit(k, cut))).toEqual([false, true, true, false, false]);
    const floored = computeTarget({ ...profile, dailyActivity: 'sedentary' }, 75, TODAY, []);
    expect(isCalorieTargetHit(floored.kcal - 100, floored)).toBe(true); // window does not vanish
    const maintain = computeTarget({ ...profile, goal: 'maintain' }, 75, TODAY, []);
    expect([0.89, 0.91, 1.09, 1.11].map((f) => isCalorieTargetHit(maintain.kcal * f, maintain))).toEqual([false, true, true, false]);
  });
  it('totals a day and lists recent foods once', () => {
    const food = (id: string, date: string, time: string, name: string) =>
      ({ id, date, time, meal: 'lunch' as const, name, portion: '1', kcal: 500, proteinG: 30, carbsG: 50, fatG: 10, source: 'manual' as const });
    const d = db({ profile, bodyWeights: [{ date: TODAY, kg: 75 }], foodEntries: [food('1', TODAY, '13:00', 'Dal'), food('2', TODAY, '08:00', 'Oats'), food('3', '2026-12-20', '08:00', 'dal ')] });
    const day = nutritionDay(d, TODAY);
    expect(day.entries.map((e) => e.name)).toEqual(['Oats', 'Dal']);
    expect(day.totals).toMatchObject({ kcal: 1000, proteinG: 60 });
    expect(day.remainingKcal).toBe(day.target!.kcal - 1000);
    expect(recentFoods(d).map((f) => f.id)).toEqual(['1', '2']);
  });
});
