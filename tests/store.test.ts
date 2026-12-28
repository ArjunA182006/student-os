import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { solveSemester, upcomingExams } from '@/lib/academics/selectors';
import { addDays } from '@/lib/dates';
import { dueReviews, safeUrl } from '@/lib/dsa/spacedRepetition';
import { exerciseHistory, formatSets, lastSetsFor, weightTrend } from '@/lib/fitness/selectors';
import { getGame } from '@/lib/game';
import { activeHabits, dayProgress, restorableHabits } from '@/lib/game/habits';
import { nutritionDay } from '@/lib/nutrition/targets';
import { createDemoDb } from '@/lib/seed/demoData';
import type { StorageAdapter } from '@/lib/storage/adapter';
import { exportJson, importJson } from '@/lib/storage/backup';
import { emptyDb, hasUserData, validate } from '@/lib/storage/schema';
import { actionFns as A } from '@/lib/store/actions';
import { createStore } from '@/lib/store/store';
import type { Database } from '@/lib/types';
import { TODAY, ctx, db, habit } from './helpers';

const problem = { title: 'P', platform: 'LeetCode', tags: ['Array'], difficulty: 'Easy' as const };

describe('spaced repetition', () => {
  it('schedules +7 and +21 only when not solved cleanly', () => {
    const c = ctx();
    expect(A.addProblem(db(), { ...problem, status: 'solved' }, c).problems[0].reviews).toEqual([]);
    const d = A.addProblem(db(), { ...problem, status: 'struggled' }, c);
    expect(d.problems[0].reviews.map((r) => r.dueOn)).toEqual([addDays(TODAY, 7), addDays(TODAY, 21)]);
    expect(dueReviews(d, addDays(TODAY, 6))).toHaveLength(0);
    expect(dueReviews(d, addDays(TODAY, 7))).toHaveLength(1);
  });
  it('completing one leaves the second scheduled; solving drops the pending one', () => {
    const c = ctx();
    let d = A.addProblem(db(), { ...problem, status: 'revisit', id: 'p', solvedOn: addDays(TODAY, -7) }, c);
    d = A.completeReview(d, { problemId: 'p', reviewId: d.problems[0].reviews[0].id }, c);
    expect(d.problems[0].reviews.map((r) => r.doneOn)).toEqual([TODAY, undefined]);
    expect(dueReviews(d, TODAY)).toHaveLength(0);
    d = A.updateProblem(d, { id: 'p', status: 'solved' }, c);
    expect(d.problems[0].reviews).toHaveLength(1);
    d = A.updateProblem(d, { id: 'p', status: 'struggled' }, c); // reopened: a fresh schedule from today
    expect(d.problems[0].reviews.map((r) => r.dueOn)).toEqual([TODAY, addDays(TODAY, 7), addDays(TODAY, 21)]);
  });
  it('keeps the schedule on unrelated edits and moves it with the date', () => {
    const c = ctx();
    const d = A.addProblem(db(), { ...problem, status: 'struggled', id: 'p' }, c);
    expect(A.updateProblem(d, { id: 'p', notes: 'x' }, c).problems[0].reviews).toEqual(d.problems[0].reviews);
    const moved = A.updateProblem(d, { id: 'p', solvedOn: addDays(TODAY, -2) }, c);
    expect(moved.problems[0].reviews[0].dueOn).toBe(addDays(TODAY, 5));
  });
  it('does not make both reviews overdue when an old problem is reopened', () => {
    const c = ctx();
    const d = A.addProblem(db(), { ...problem, status: 'solved', id: 'p', solvedOn: addDays(TODAY, -60) }, c);
    expect(dueReviews(A.updateProblem(d, { id: 'p', status: 'revisit' }, c), TODAY)).toHaveLength(0);
  });
  it('only passes web links through', () => {
    expect(safeUrl('https://leetcode.com')).toBe('https://leetcode.com');
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
  });
});

describe('actions', () => {
  const c = ctx();
  it('habits: toggle, reorder, slot change, archive, restore', () => {
    let d = db();
    for (const id of ['a', 'b', 'c']) d = A.addHabit(d, { id, name: id, slot: 'AM' }, c);
    const before = d;
    d = A.toggleHabit(d, { habitId: 'a' }, c);
    expect(before.habitLogs).toEqual({}); // pure
    expect(d.habitLogs).toEqual({ [TODAY]: ['a'] });
    expect(A.toggleHabit(d, { habitId: 'a' }, c).habitLogs).toEqual({});
    expect(A.toggleHabit(d, { habitId: 'b', date: addDays(TODAY, 1) }, c)).toBe(d);
    d = A.moveHabit(d, { id: 'c', direction: 'up' }, c);
    expect(activeHabits(d, TODAY).map((h) => h.id)).toEqual(['a', 'c', 'b']);
    d = A.updateHabit(d, { id: 'a', slot: 'PM' });
    expect(activeHabits(d, TODAY, 'PM').map((h) => h.id)).toEqual(['a']);
    d = A.archiveHabit(A.archiveHabit(d, { id: 'b' }, c), { id: 'c' }, c);
    expect(dayProgress(d, TODAY)).toEqual({ done: 1, total: 1, complete: true });
    expect(activeHabits(A.restoreHabit(d, { id: 'b' }, c), TODAY)).toHaveLength(2);
    const later = A.restoreHabit(d, { id: 'b' }, ctx(addDays(TODAY, 5)));
    expect(later.habits.at(-1)).toMatchObject({ name: 'b', createdOn: addDays(TODAY, 5) });
  });
  it('habits: a habit archived earlier is restored once, and its history stays', () => {
    const start = db({ habits: [habit('a')], habitLogs: { [addDays(TODAY, -1)]: ['a'] } });
    const archived = A.archiveHabit(start, { id: 'a' }, c);
    const later = ctx(addDays(TODAY, 5));
    const back = A.restoreHabit(archived, { id: 'a' }, later);
    expect(back.habits).toHaveLength(2);
    expect(back.habits[0]).toMatchObject({ id: 'a', archivedOn: TODAY, restored: true });
    expect(back.habitLogs).toEqual(start.habitLogs);
    expect(restorableHabits(back)).toEqual([]);
    expect(A.restoreHabit(back, { id: 'a' }, later)).toBe(back);
    // The new copy can itself be archived and restored.
    const again = A.archiveHabit(back, { id: back.habits[1].id }, later);
    expect(restorableHabits(again).map((h) => h.id)).toEqual([back.habits[1].id]);
    expect(validate(back)).toBeNull();
  });
  it('academics: courses, scores, components, bosses', () => {
    let d = A.addSemester(db(), { id: 's', name: 'S1' }, c);
    d = A.addCourse(d, { semesterId: 's', id: 'c', name: 'OS', credits: 4 }, c);
    const course = () => d.semesters[0].courses[0];
    expect(course().components.map((x) => x.weight)).toEqual([25, 25, 50]);
    const mid = course().components[0].id;
    d = A.setScore(d, { courseId: 'c', componentId: mid, scored: 99 }, c);
    expect(course().components[0]).toMatchObject({ scored: 25, scoredOn: TODAY });
    d = A.setScore(d, { courseId: 'c', componentId: mid, scored: 20 }, ctx(addDays(TODAY, 3)));
    expect(course().components[0]).toMatchObject({ scored: 20, scoredOn: TODAY });
    d = A.setComponents(d, { courseId: 'c', components: [{ id: mid, name: 'Mid', maxMarks: 25, weight: 40 }, { name: 'End', maxMarks: 100, weight: 60 }] }, c);
    expect(course().components).toMatchObject([{ id: mid, scored: 20, weight: 40, scoredOn: TODAY }, { scored: null, weight: 60 }]);
    d = A.setScore(d, { courseId: 'c', componentId: mid, scored: null }, c);
    expect(course().components[0].scoredOn).toBeUndefined();

    const bossId = course().bosses[1].id;
    d = A.addTopics(d, { courseId: 'c', bossId, titles: ['A', ' ', 'B'] }, c);
    d = A.updateBoss(d, { courseId: 'c', bossId, examDate: addDays(TODAY, 3) });
    d = A.toggleTopic(d, { courseId: 'c', bossId, topicId: course().bosses[1].topics[0].id }, c);
    expect(upcomingExams(d, TODAY)).toMatchObject([{ daysLeft: 3, status: { hpPercent: 50, defeated: false } }]);
    d = A.setTargetSgpa(d, { semesterId: 's', target: 9 });
    expect(solveSemester(d, d.semesters[0])?.status).toBe('reachable');
    expect(A.deleteSemester(d, { id: 's' })).toMatchObject({ semesters: [], activeSemesterId: null });
  });
  it('fitness: last sets, history, weights', () => {
    const lift = (weightKg: number) => [{ name: 'Bench Press', sets: [8, 8, 7].map((reps) => ({ reps, weightKg })) }];
    let d = A.addSession(db(), { id: '1', name: 'Push', kind: 'strength', date: addDays(TODAY, -3), exercises: lift(60) }, c);
    d = A.addSession(d, { id: '2', name: 'Push', kind: 'strength', exercises: lift(62.5) }, c);
    expect(formatSets(lastSetsFor(d, 'bench press ')!.sets)).toBe('62.5kg × 8, 8, 7');
    expect(lastSetsFor(d, 'Bench Press', { excludeSessionId: '2' })?.sets[0].weightKg).toBe(60);
    expect(lastSetsFor(d, 'Squat')).toBeNull();
    expect(exerciseHistory(d, 'Bench Press').map((p) => p.topWeightKg)).toEqual([60, 62.5]);
    d = A.logBodyWeight(A.logBodyWeight(d, { kg: 75 }, c), { kg: 74 }, c);
    expect(weightTrend(d, TODAY)).toEqual([{ date: TODAY, kg: 74, avg7: 74 }]);
  });
  it('nutrition: add, favourite, re-log; a session raises the target', () => {
    const facts = { name: 'Dal', portion: '1 bowl', kcal: 180, proteinG: 9, carbsG: 25, fatG: 5 };
    let d = A.addFood({ ...createDemoDb(TODAY), foodEntries: [], favourites: [], workoutSessions: [] }, { ...facts, id: 'f' }, c);
    expect(d.foodEntries[0]).toMatchObject({ date: TODAY, time: '13:00', meal: 'lunch', source: 'manual' });
    d = A.favouriteFromFood(A.favouriteFromFood(d, { foodId: 'f' }, c), { foodId: 'f' }, c);
    expect(d.favourites).toHaveLength(1);
    d = A.logFavourite(d, { favouriteId: d.favourites[0].id, time: '20:00' }, c);
    expect(d.foodEntries[1]).toMatchObject({ meal: 'dinner', source: 'favourite', kcal: 180 });
    d = A.logFavourite(d, { favouriteId: d.favourites[0].id, id: 'x' }, c);
    d = A.relogFood(d, { foodId: 'f', id: 'y' }, c);
    expect(d.foodEntries.slice(-2).map((f) => f.id)).toEqual(['x', 'y']);
    d = A.deleteFood(A.deleteFood(d, { id: 'x' }), { id: 'y' });
    expect(d.foodEntries).toHaveLength(2);
    const before = nutritionDay(d, TODAY).target!.kcal;
    d = A.addSession(d, { name: 'Push', kind: 'strength' }, c);
    expect(nutritionDay(d, TODAY).target!.kcal).toBe(before + 250);
  });
  it('interests: milestones', () => {
    let d = A.addTrack(db(), { id: 't', name: 'Guitar', color: '#fff', milestones: [{ title: 'Chords' }] }, c);
    const milestoneId = d.tracks[0].milestones[0].id;
    expect(d.tracks[0].milestones[0].xp).toBe(25);
    d = A.toggleMilestone(d, { trackId: 't', milestoneId }, c);
    expect(getGame(d, TODAY).stats.CRAFT.totalXp).toBe(75);
    expect(A.toggleMilestone(d, { trackId: 't', milestoneId, done: true }, c)).toBe(d);
  });
});

describe('demo data', () => {
  const demo = createDemoDb(TODAY);
  it('is valid, stable and shaped as the doc asks', () => {
    expect(validate(demo)).toBeNull();
    expect(createDemoDb(TODAY)).toEqual(demo);
    expect(demo.semesters[0].courses).toHaveLength(6);
    expect(dueReviews(demo, TODAY)).toHaveLength(1);
    const g = getGame(demo, TODAY);
    expect(g.streak.days).toBe(10); // days 1–10, with the freeze on day 5
    expect(g.heatmap.filter((c) => c.level > 0).length).toBeGreaterThan(18);
    expect(g.radar.every((p) => p.value > 0)).toBe(true);
  });
  it('fires the guardrail at 9.5 and stays reachable; 9.0 bumps other courses', () => {
    const s = demo.semesters[0];
    const hard = solveSemester(demo, s, 9.5)!;
    expect(hard.status).toBe('reachable');
    expect(hard.courses.filter((x) => x.flag).map((x) => x.courseId)).toEqual(['demo-course-cn']);
    const saved = solveSemester(demo, s)!;
    expect(saved.status).toBe('reachable');
    expect(saved.courses.some((x) => x.bumpedFrom)).toBe(true);
  });
  it('is valid for any day it is created on', () => {
    for (const d of ['2027-01-01', '2028-02-29', '2026-03-01']) expect(validate(createDemoDb(d))).toBeNull();
  });
});

describe('backup', () => {
  it('round-trips', () => {
    const demo = createDemoDb(TODAY);
    expect(importJson(exportJson(demo))).toEqual({ ok: true, db: demo });
  });
  it('rejects bad files with a reason and fills in later collections', () => {
    expect(importJson('nope').ok).toBe(false);
    expect(importJson('{}').ok).toBe(false);
    expect(importJson(JSON.stringify({ ...emptyDb(TODAY), version: 99 }))).toMatchObject({ ok: false });
    const bad = { ...emptyDb(TODAY), habits: [{ ...habit('a'), createdOn: 'soon' }] };
    expect(importJson(JSON.stringify(bad))).toMatchObject({ ok: false, error: expect.stringContaining('habits[0].createdOn') });
    const old: Partial<Database> = { ...emptyDb(TODAY) };
    delete old.profile;
    delete old.foodEntries;
    expect(importJson(JSON.stringify(old))).toMatchObject({ ok: true, db: { profile: null, foodEntries: [] } });
  });
});

describe('store', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function memory(initial: Database | null = null) {
    const box = { saved: initial, saves: 0, fail: false };
    const adapter: StorageAdapter = {
      load: async () => box.saved,
      save: async (d) => {
        if (box.fail) throw new Error('quota');
        box.saved = d;
        box.saves++;
      },
      clear: async () => void (box.saved = null),
    };
    return { box, adapter };
  }
  const clock = { today: TODAY };
  const make = (adapter: StorageAdapter) => createStore(adapter, () => ctx(clock.today));
  beforeEach(() => void (clock.today = TODAY));

  it('loads demo data on first run, and not again after Clear all', async () => {
    const { box, adapter } = memory();
    const s = make(adapter);
    expect(s.getState().ready).toBe(false);
    await s.load();
    expect(s.getState()).toMatchObject({ ready: true, today: TODAY, db: { meta: { isDemo: true } } });
    expect(hasUserData(s.getState().db)).toBe(false);
    s.actions.clearAll();
    await s.flush();
    expect(box.saved).toMatchObject({ habits: [], meta: { isDemo: false } });
    const again = make(adapter);
    await again.load();
    expect(again.getState().db.habits).toEqual([]);
  });
  it('debounces saves, notifies, and marks edits', async () => {
    const { box, adapter } = memory(emptyDb(TODAY));
    const s = make(adapter);
    await s.load();
    const listener = vi.fn();
    s.subscribe(listener);
    s.actions.addHabit({ name: 'A', slot: 'AM' });
    s.actions.addHabit({ name: 'B', slot: 'PM' });
    expect(listener).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(box.saves).toBe(1);
    expect(hasUserData(s.getState().db)).toBe(true);
  });
  it('settles freezes when the day changes', async () => {
    const start = { ...createDemoDb(TODAY), habitLogs: { ...createDemoDb(TODAY).habitLogs, [TODAY]: [] } };
    const s = make(memory(start).adapter);
    await s.load();
    clock.today = addDays(TODAY, 1);
    s.refreshToday();
    expect(s.getState().today).toBe(clock.today);
    expect(s.getState().db.freezes).toMatchObject({ balance: 0, lastRolloverOn: clock.today });
    expect(s.getState().db.freezes.usedOn).toContain(TODAY);
  });
  it('reports save and load failures without overwriting data', async () => {
    const m = memory(emptyDb(TODAY));
    const s = make(m.adapter);
    await s.load();
    m.box.fail = true;
    s.actions.setPlayerName({ name: 'X' });
    await s.flush();
    expect(s.getState().error).toContain('quota');
    m.box.fail = false;
    s.actions.setPlayerName({ name: 'Y' });
    await s.flush();
    expect(s.getState().error).toBeNull();

    const broken = memory();
    broken.adapter.load = async () => Promise.reject(new Error('damaged'));
    const b = make(broken.adapter);
    await b.load();
    await vi.advanceTimersByTimeAsync(1000);
    expect(b.getState()).toMatchObject({ ready: true, error: expect.stringContaining('damaged') });
    expect(broken.box.saves).toBe(0);
  });
});
