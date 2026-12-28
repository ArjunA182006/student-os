import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isISODate, lastNDays, relativeDay } from '@/lib/dates';
import { computeHeatmap, heatLevel } from '@/lib/game/heatmap';
import { computeRadar } from '@/lib/game/radar';
import { computeStreak, rolloverFreezes } from '@/lib/game/streak';
import { computeXpEvents, levelFromXp, multiplierFor, sessionBaseXp, statTotals, xpToReachLevel } from '@/lib/game/xp';
import type { Database } from '@/lib/types';
import { TODAY, db, habit } from './helpers';

const ago = (n: number) => addDays(TODAY, -n);
const xp = (d: Database, key: string) => computeXpEvents(d, TODAY).find((e) => e.key === key)?.xp;

describe('dates', () => {
  it('does calendar arithmetic', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
    expect(lastNDays('2026-01-02', 3)).toEqual(['2025-12-31', '2026-01-01', '2026-01-02']);
    expect([isISODate('2026-02-30'), isISODate('2026-2-3'), isISODate(TODAY)]).toEqual([false, false, true]);
    expect(relativeDay(addDays(TODAY, 5), TODAY)).toBe('in 5 days');
  });
});

describe('level curve', () => {
  it('matches the documented thresholds', () => {
    expect([1, 2, 3, 4].map(xpToReachLevel)).toEqual([0, 100, 250, 450]);
    expect([0, 99, 100, 249, 250, 450].map((x) => levelFromXp(x).level)).toEqual([1, 1, 2, 2, 3, 4]);
  });
  it('inverts the curve at every boundary and costs 100 + 50(L−1)', () => {
    for (let l = 1; l <= 200; l++) {
      expect(levelFromXp(xpToReachLevel(l)).level).toBe(l);
      if (l > 1) expect(levelFromXp(xpToReachLevel(l) - 1).level).toBe(l - 1);
      expect(levelFromXp(xpToReachLevel(l)).levelSize).toBe(100 + 50 * (l - 1));
    }
    expect(levelFromXp(175)).toMatchObject({ level: 2, intoLevel: 75, toNext: 75, percent: 50 });
  });
});

describe('xp', () => {
  const session = { id: 's', date: TODAY, name: 'Push', kind: 'strength' as const, drills: [], exercises: [{ name: 'Bench', sets: [{ reps: 8, weightKg: 60 }] }] };

  it('multiplies non-VIT XP by 1.5 once all habits are done, retroactively', () => {
    const base = db({ habits: [habit('a'), habit('b')], workoutSessions: [session], habitLogs: { [TODAY]: ['a'] } });
    expect(multiplierFor(base, TODAY)).toBe(1);
    expect(xp(base, 'session:s')).toBe(42);
    const full = { ...base, habitLogs: { [TODAY]: ['a', 'b'] } };
    expect(multiplierFor(full, TODAY)).toBe(1.5);
    expect(xp(full, 'session:s')).toBe(63);
    expect(xp(full, `habit:${TODAY}:a`)).toBe(5); // VIT stays 1.0x
    expect(xp(full, `habits-all:${TODAY}`)).toBe(20);
  });
  it('is 1.0 without habits, and ignores habits not active that day', () => {
    expect(multiplierFor(db(), TODAY)).toBe(1);
    const d = db({ habits: [habit('a'), habit('new', { createdOn: TODAY }), habit('old', { archivedOn: ago(3) })], habitLogs: { [ago(1)]: ['a'] } });
    expect(multiplierFor(d, ago(1))).toBe(1.5);
    expect(multiplierFor(d, ago(4))).toBe(1);
  });
  it('caps session bonuses', () => {
    const sets = Array.from({ length: 30 }, () => ({ reps: 5, weightKg: 1 }));
    expect(sessionBaseXp({ kind: 'strength', exercises: [{ name: 'x', sets }], drills: [] })).toBe(80);
    const drills = Array.from({ length: 9 }, () => ({ name: 'd' }));
    expect(sessionBaseXp({ kind: 'conditioning', exercises: [], drills })).toBe(60);
  });
  it('awards problems, reviews, topics, bosses, marks, milestones and tracks', () => {
    const d = db({
      problems: [{ id: 'p', title: 'P', platform: '', tags: [], difficulty: 'Hard', status: 'struggled', solvedOn: ago(7), reviews: [{ id: 'r', dueOn: TODAY, doneOn: TODAY }, { id: 'r2', dueOn: TODAY }] }],
      semesters: [{ id: 's', name: 'S', courses: [{
        id: 'c', name: 'C', credits: 4,
        components: [{ id: 'm', name: 'Mid', maxMarks: 30, weight: 100, scored: 20, scoredOn: TODAY }],
        bosses: [{ id: 'b', name: 'Mid', topics: [{ id: 't1', title: '1', doneOn: ago(2) }, { id: 't2', title: '2', doneOn: ago(1) }] }, { id: 'empty', name: 'End', topics: [] }],
      }] }],
      tracks: [{ id: 't', name: 'T', color: '', createdOn: ago(9), milestones: [{ id: 'm1', title: 'M', xp: 25, doneOn: TODAY }] }],
    });
    const totals = statTotals(computeXpEvents(d, TODAY));
    expect(totals).toEqual({ INT: 50 + 15 + 20 + 40 + 20, STR: 0, VIT: 0, CRAFT: 75 });
    expect(computeXpEvents(d, TODAY).find((e) => e.key === 'boss:b')?.date).toBe(ago(1));
  });
  it('awards food XP, and today’s calorie target only from the third entry', () => {
    const food = (id: string, date: string, kcal: number, proteinG = 0) =>
      ({ id, date, time: '09:00', meal: 'lunch' as const, name: id, portion: '', kcal, proteinG, carbsG: 0, fatG: 0, source: 'manual' as const });
    const profile = { sex: 'male' as const, birthYear: 2006, heightCm: 175, goal: 'cut' as const, dailyActivity: 'light' as const, cutDeficitPct: 20, bulkSurplusPct: 10, workoutBonusKcal: { strength: 250, conditioning: 350 }, proteinPerKg: 2 };
    const d = db({ profile, bodyWeights: [{ date: ago(9), kg: 75 }], foodEntries: [food('y', ago(1), 1850, 150), food('t1', TODAY, 900), food('t2', TODAY, 900)] });
    expect(xp(d, `kcal:${ago(1)}`)).toBe(20);
    expect(xp(d, `protein:${ago(1)}`)).toBe(15);
    expect(xp(d, `food:${TODAY}`)).toBe(5);
    expect(xp(d, `kcal:${TODAY}`)).toBeUndefined();
    expect(xp({ ...d, foodEntries: [...d.foodEntries, food('t3', TODAY, 50)] }, `kcal:${TODAY}`)).toBe(20);
  });
});

describe('streak and freezes', () => {
  const withDays = (days: number[], patch: Partial<Database> = {}) =>
    db({ habits: [habit('a', { createdOn: ago(30) })], habitLogs: Object.fromEntries(days.map((d) => [ago(d), ['a']])), ...patch });
  const freezes = (balance: number, last: number, patch = {}) =>
    ({ freezes: { balance, lastGrantMonth: '2026-12', usedOn: [], lastRolloverOn: ago(last), ...patch } });

  it('counts back from yesterday and adds today only once complete', () => {
    expect(computeStreak(withDays([1, 2, 3]), TODAY).days).toBe(3);
    expect(computeStreak(withDays([0, 1, 2, 3]), TODAY).days).toBe(4);
    expect(computeStreak(withDays([0, 2, 3]), TODAY).days).toBe(1);
    expect(computeStreak(db(), TODAY).days).toBe(0);
  });
  it('spends a freeze on a missed day and keeps the streak', () => {
    const d = rolloverFreezes(withDays([2, 3, 4], freezes(2, 2)), TODAY);
    expect(d.freezes).toMatchObject({ balance: 1, usedOn: [ago(1)], lastRolloverOn: TODAY });
    expect(computeStreak(d, TODAY).days).toBe(4);
  });
  it('spends nothing when no streak is alive', () => {
    expect(rolloverFreezes(withDays([], freezes(2, 5)), TODAY).freezes.balance).toBe(2);
  });
  it('breaks the streak once freezes run out', () => {
    const d = rolloverFreezes(withDays([4, 5, 6], freezes(2, 4)), TODAY);
    expect(d.freezes).toMatchObject({ balance: 0, usedOn: [ago(3), ago(2)] });
    expect(computeStreak(d, TODAY).days).toBe(0);
  });
  it('grants 2 per calendar month, up to 4, and runs once a day', () => {
    const jan = rolloverFreezes(withDays([], freezes(3, 0)), '2027-01-01');
    expect(jan.freezes).toMatchObject({ balance: 4, lastGrantMonth: '2027-01' });
    expect(rolloverFreezes(jan, '2027-01-01')).toBe(jan);
    expect(rolloverFreezes(withDays([], freezes(0, 0)), '2027-03-15').freezes.balance).toBe(2);
  });
  it('does not spend freezes on days before any habit existed', () => {
    const d = db({ habits: [habit('a', { createdOn: TODAY })], ...freezes(2, 5) });
    expect(rolloverFreezes(d, TODAY).freezes.balance).toBe(2);
  });
  it('ignores a clock that went backwards', () => {
    const d = withDays([1], freezes(2, 0));
    expect(rolloverFreezes(d, ago(3))).toBe(d);
  });
});

describe('heatmap and radar', () => {
  it('buckets scores', () => {
    expect([0, 0.01, 0.25, 0.26, 0.5, 0.75, 0.76, 1].map(heatLevel)).toEqual([0, 1, 1, 2, 2, 3, 4, 4]);
  });
  it('scores habits 60% and other activity 40%', () => {
    const d = db({
      habits: [habit('a')], habitLogs: { [TODAY]: ['a'] },
      workoutSessions: [0, 1, 2, 3].map((i) => ({ id: `${i}`, date: TODAY, name: 'x', kind: 'strength', exercises: [], drills: [] })),
      freezes: { balance: 0, lastGrantMonth: '2026-12', usedOn: [ago(1)], lastRolloverOn: TODAY },
    });
    const cells = computeHeatmap(d, TODAY);
    expect(cells).toHaveLength(90);
    expect(cells.at(-1)).toMatchObject({ level: 4, activities: 4, habitsDone: 1 });
    expect(cells.at(-1)?.score).toBeCloseTo(1);
    expect(cells.at(-2)).toMatchObject({ level: 0, frozen: true });
  });
  it('fills an axis at 600 XP in 30 days', () => {
    const e = (date: string, xpValue: number) => ({ key: date, date, stat: 'INT' as const, label: '', base: xpValue, multiplier: 1, xp: xpValue });
    expect(computeRadar([e(ago(29), 300), e(ago(30), 999)], TODAY)[0]).toEqual({ stat: 'INT', recentXp: 300, value: 50 });
    expect(computeRadar([e(TODAY, 5000)], TODAY)[0].value).toBe(100);
  });
});
