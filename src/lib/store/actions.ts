/**
 * Every mutation, as a pure `(db, payload, ctx) => db`. Returning the same object means "nothing
 * changed". The store calls these and saves the result; components use `useActions()`.
 *
 * Dates default to today and ids are generated. Creating actions accept an optional `id`, for
 * callers that need to know it (`const id = newId(); actions.addTemplate({ id, … })`).
 */
import { DEFAULT_GRADING_SCALE, normaliseScale } from '../academics/grading';
import { isISODate, nowTime, todayISO } from '../dates';
import { safeUrl, syncReviews } from '../dsa/spacedRepetition';
import { activeHabits, isHabitActive } from '../game/habits';
import { XP } from '../game/xp';
import { newId } from '../ids';
import { mealForTime } from '../nutrition/targets';
import { createDemoDb } from '../seed/demoData';
import { DEFAULT_PLAYER_NAME, emptyDb } from '../storage/schema';
import type {
  AssessmentComponent,
  BodyProfile,
  BossFight,
  Course,
  Database,
  DsaProblem,
  FavouriteFood,
  FoodEntry,
  GradeBand,
  Habit,
  HabitSlot,
  InterestTrack,
  ISODate,
  Milestone,
  NutritionFacts,
  Semester,
  SyllabusTopic,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';

export interface ActionContext {
  today: ISODate;
  time: string;
  newId: () => string;
}
export const defaultContext = (): ActionContext => ({ today: todayISO(), time: nowTime(), newId });

type New<T extends { id: string }> = Omit<T, 'id'> & { id?: string };
type Patch<T extends { id: string }> = Partial<Omit<T, 'id'>> & { id: string };

// --- helpers
const clean = (s: string, fallback = 'Untitled') => s.trim() || fallback;
const optionalText = (s: string | undefined) => s?.trim() || undefined;
const atLeast0 = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);

/** Applies `fn` to the item with this id; keeps the same array if nothing changed. */
function mapId<T extends { id: string }>(list: T[], id: string, fn: (item: T) => T): T[] {
  let changed = false;
  const next = list.map((item) => {
    if (item.id !== id) return item;
    const updated = fn(item);
    if (updated !== item) changed = true;
    return updated;
  });
  return changed ? next : list;
}
function withoutId<T extends { id: string }>(list: T[], id: string): T[] {
  return list.some((x) => x.id === id) ? list.filter((x) => x.id !== id) : list;
}
/** Sets one key, returning the same db when the value is unchanged. */
function set<K extends keyof Database>(db: Database, key: K, value: Database[K]): Database {
  return db[key] === value ? db : { ...db, [key]: value };
}
/** Merges a patch without letting it change the id. */
function patchItem<T extends { id: string }>(item: T, patch: Partial<T>): T {
  return { ...item, ...patch, id: item.id };
}
function toggleDone<T extends { doneOn?: ISODate }>(item: T, done: boolean | undefined, date: ISODate): T {
  const next = done ?? !item.doneOn;
  if (next === Boolean(item.doneOn)) return item;
  return { ...item, doneOn: next ? date : undefined };
}
function toggleLog(
  logs: Record<ISODate, string[]>,
  date: ISODate,
  id: string,
  done: boolean | undefined,
): Record<ISODate, string[]> {
  const ids = logs[date] ?? [];
  const has = ids.includes(id);
  if ((done ?? !has) === has) return logs;
  const nextIds = has ? ids.filter((x) => x !== id) : [...ids, id];
  const next = { ...logs, [date]: nextIds };
  if (!nextIds.length) delete next[date];
  return next;
}
const mapCourse = (db: Database, courseId: string, fn: (c: Course) => Course): Database => {
  let changed = false;
  const semesters = db.semesters.map((s) => {
    const courses = mapId(s.courses, courseId, fn);
    if (courses === s.courses) return s;
    changed = true;
    return { ...s, courses };
  });
  return changed ? { ...db, semesters } : db;
};
const mapBoss = (db: Database, courseId: string, bossId: string, fn: (b: BossFight) => BossFight) =>
  mapCourse(db, courseId, (c) => {
    const bosses = mapId(c.bosses, bossId, fn);
    return bosses === c.bosses ? c : { ...c, bosses };
  });
const mapTopics = (
  db: Database,
  p: { courseId: string; bossId: string },
  fn: (topics: SyllabusTopic[]) => SyllabusTopic[],
) =>
  mapBoss(db, p.courseId, p.bossId, (b) => {
    const topics = fn(b.topics);
    return topics === b.topics ? b : { ...b, topics };
  });
const mapMilestones = (db: Database, trackId: string, fn: (m: Milestone[]) => Milestone[]) =>
  set(db, 'tracks', mapId(db.tracks, trackId, (t) => {
    const milestones = fn(t.milestones);
    return milestones === t.milestones ? t : { ...t, milestones };
  }));

export interface ComponentInput {
  /** Pass the existing id to keep a component's marks date. */
  id?: string;
  name: string;
  maxMarks: number;
  weight: number;
  scored?: number | null;
}
function toComponent(input: ComponentInput, ctx: ActionContext, before?: AssessmentComponent): AssessmentComponent {
  const maxMarks = input.maxMarks > 0 ? input.maxMarks : 100;
  const component: AssessmentComponent = {
    id: before?.id ?? input.id ?? ctx.newId(),
    name: clean(input.name, 'Component'),
    maxMarks,
    weight: Math.min(100, atLeast0(input.weight)),
    scored: null,
  };
  return withScore(component, input.scored === undefined ? (before?.scored ?? null) : input.scored, before?.scoredOn ?? ctx.today);
}
/** Marks are kept between 0 and the maximum. */
function withScore(c: AssessmentComponent, scored: number | null, scoredOn: ISODate): AssessmentComponent {
  if (scored === null || !Number.isFinite(scored)) return { ...c, scored: null, scoredOn: undefined };
  return { ...c, scored: Math.min(c.maxMarks, Math.max(0, scored)), scoredOn };
}
export const DEFAULT_COMPONENTS: readonly ComponentInput[] = [
  { name: 'Mid-Sem', maxMarks: 25, weight: 25 },
  { name: 'Internals', maxMarks: 25, weight: 25 },
  { name: 'End-Sem', maxMarks: 100, weight: 50 },
];

function cleanFood<T extends NutritionFacts>(f: T): T {
  return {
    ...f,
    name: clean(f.name, 'Food'),
    portion: f.portion.trim(),
    kcal: atLeast0(f.kcal),
    proteinG: atLeast0(f.proteinG),
    carbsG: atLeast0(f.carbsG),
    fatG: atLeast0(f.fatG),
    fiberG: f.fiberG === undefined ? undefined : atLeast0(f.fiberG),
  };
}
const factsOf = (f: NutritionFacts): NutritionFacts => ({
  name: f.name, portion: f.portion, kcal: f.kcal, proteinG: f.proteinG, carbsG: f.carbsG, fatG: f.fatG, fiberG: f.fiberG,
});
function cleanProblem<T extends Omit<DsaProblem, 'id' | 'reviews'>>(p: T): T {
  return {
    ...p,
    title: clean(p.title),
    platform: p.platform.trim(),
    url: safeUrl(p.url?.trim()),
    tags: [...new Set(p.tags.map((t) => t.trim()).filter(Boolean))],
    notes: optionalText(p.notes),
  };
}
const cleanNames = (names: string[]) => names.map((n) => n.trim()).filter(Boolean);
const nextOrder = (db: Database, slot: HabitSlot) =>
  db.habits.reduce((max, h) => (h.slot === slot ? Math.max(max, h.order) : max), -1) + 1;

export const actionFns = {
  // ---------------------------------------------------------------- habits
  /** Flips the tick, or sets it when `done` is given. Future dates are ignored. */
  toggleHabit(db: Database, p: { habitId: string; date?: ISODate; done?: boolean }, ctx: ActionContext) {
    const date = p.date ?? ctx.today;
    const habit = db.habits.find((h) => h.id === p.habitId);
    if (!habit || date > ctx.today || !isHabitActive(habit, date)) return db;
    return set(db, 'habitLogs', toggleLog(db.habitLogs, date, p.habitId, p.done));
  },
  addHabit(db: Database, p: { id?: string; name: string; slot: HabitSlot; icon?: string }, ctx: ActionContext): Database {
    const habit: Habit = {
      id: p.id ?? ctx.newId(), name: clean(p.name), slot: p.slot, icon: optionalText(p.icon),
      order: nextOrder(db, p.slot), createdOn: ctx.today,
    };
    return { ...db, habits: [...db.habits, habit] };
  },
  /** Rename, change icon, or move to the other slot (it lands at the end of that slot). */
  updateHabit(db: Database, p: { id: string; name?: string; icon?: string; slot?: HabitSlot }) {
    return set(db, 'habits', mapId(db.habits, p.id, (h) => ({
      ...h,
      name: p.name === undefined ? h.name : clean(p.name, h.name),
      icon: p.icon === undefined ? h.icon : optionalText(p.icon),
      slot: p.slot ?? h.slot,
      order: p.slot && p.slot !== h.slot ? nextOrder(db, p.slot) : h.order,
    })));
  },
  /** Swaps a habit with its neighbour in the same slot. */
  moveHabit(db: Database, p: { id: string; direction: 'up' | 'down' }, ctx: ActionContext): Database {
    const habit = db.habits.find((h) => h.id === p.id);
    if (!habit) return db;
    const ids = activeHabits(db, ctx.today, habit.slot).map((h) => h.id);
    const from = ids.indexOf(p.id);
    const to = from + (p.direction === 'up' ? -1 : 1);
    if (from < 0 || to < 0 || to >= ids.length) return db;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    return actionFns.reorderHabits(db, { slot: habit.slot, orderedIds: ids });
  },
  reorderHabits(db: Database, p: { slot: HabitSlot; orderedIds: string[] }): Database {
    return {
      ...db,
      habits: db.habits.map((h) => {
        const i = h.slot === p.slot ? p.orderedIds.indexOf(h.id) : -1;
        return i < 0 ? h : { ...h, order: i };
      }),
    };
  },
  /** Inactive from today; earlier history and XP stay. */
  archiveHabit(db: Database, p: { id: string }, ctx: ActionContext) {
    return set(db, 'habits', mapId(db.habits, p.id, (h) => (h.archivedOn ? h : { ...h, archivedOn: ctx.today })));
  },
  /**
   * Brings an archived habit back. One archived on an earlier day returns as a new habit starting
   * today, because the days in between would otherwise count as missed. The original stays for its
   * history, marked `restored`.
   */
  restoreHabit(db: Database, p: { id: string }, ctx: ActionContext): Database {
    const habit = db.habits.find((h) => h.id === p.id);
    if (!habit?.archivedOn) return db;
    if (habit.restored) return db;
    if (habit.archivedOn >= ctx.today)
      return set(db, 'habits', mapId(db.habits, p.id, (h) => ({ ...h, archivedOn: undefined })));
    const habits = mapId(db.habits, p.id, (h) => ({ ...h, restored: true }));
    return actionFns.addHabit({ ...db, habits }, { name: habit.name, slot: habit.slot, icon: habit.icon }, ctx);
  },

  // ---------------------------------------------------------------- academics
  /** The new semester becomes the active one. */
  addSemester(db: Database, p: { id?: string; name: string; targetSgpa?: number }, ctx: ActionContext): Database {
    const semester: Semester = { id: p.id ?? ctx.newId(), name: clean(p.name, 'Semester'), targetSgpa: p.targetSgpa, courses: [] };
    return { ...db, semesters: [...db.semesters, semester], activeSemesterId: semester.id };
  },
  renameSemester(db: Database, p: { id: string; name: string }) {
    return set(db, 'semesters', mapId(db.semesters, p.id, (s) => ({ ...s, name: clean(p.name, s.name) })));
  },
  deleteSemester(db: Database, p: { id: string }): Database {
    const semesters = withoutId(db.semesters, p.id);
    if (semesters === db.semesters) return db;
    const activeSemesterId = db.activeSemesterId === p.id ? (semesters.at(-1)?.id ?? null) : db.activeSemesterId;
    return { ...db, semesters, activeSemesterId };
  },
  setActiveSemester(db: Database, p: { id: string }) {
    return db.semesters.some((s) => s.id === p.id) ? set(db, 'activeSemesterId', p.id) : db;
  },
  /** null clears the target. */
  setTargetSgpa(db: Database, p: { semesterId: string; target: number | null }) {
    const target = p.target === null || !Number.isFinite(p.target) ? undefined : Math.max(0, p.target);
    return set(db, 'semesters', mapId(db.semesters, p.semesterId, (s) => (s.targetSgpa === target ? s : { ...s, targetSgpa: target })));
  },
  /** Defaults: Mid-Sem 25 / Internals 25 / End-Sem 100 counted as half (50), and a Mid-Sem and an End-Sem boss. */
  addCourse(
    db: Database,
    p: {
      semesterId: string; id?: string; name: string; code?: string; credits: number;
      components?: ComponentInput[]; bosses?: { name: string; examDate?: ISODate; topics?: string[] }[];
    },
    ctx: ActionContext,
  ) {
    const bosses = p.bosses ?? [{ name: 'Mid-Sem' }, { name: 'End-Sem' }];
    const course: Course = {
      id: p.id ?? ctx.newId(), name: clean(p.name), code: optionalText(p.code), credits: atLeast0(p.credits),
      components: (p.components ?? DEFAULT_COMPONENTS).map((c) => toComponent(c, ctx)),
      bosses: bosses.map((b) => makeBoss(b, ctx)),
    };
    return set(db, 'semesters', mapId(db.semesters, p.semesterId, (s) => ({ ...s, courses: [...s.courses, course] })));
  },
  updateCourse(db: Database, p: { courseId: string; name?: string; code?: string; credits?: number }) {
    return mapCourse(db, p.courseId, (c) => ({
      ...c,
      name: p.name === undefined ? c.name : clean(p.name, c.name),
      code: p.code === undefined ? c.code : optionalText(p.code),
      credits: p.credits === undefined ? c.credits : atLeast0(p.credits),
    }));
  },
  deleteCourse(db: Database, p: { courseId: string }): Database {
    let changed = false;
    const semesters = db.semesters.map((s) => {
      const courses = withoutId(s.courses, p.courseId);
      if (courses === s.courses) return s;
      changed = true;
      return { ...s, courses };
    });
    return changed ? { ...db, semesters } : db;
  },
  /** Replaces the whole breakdown (the "edit components" form). Omit `scored` to keep existing marks. */
  setComponents(db: Database, p: { courseId: string; components: ComponentInput[] }, ctx: ActionContext) {
    return mapCourse(db, p.courseId, (c) => ({
      ...c,
      components: p.components.map((input) => toComponent(input, ctx, c.components.find((x) => x.id === input.id))),
    }));
  },
  addComponent(db: Database, p: { courseId: string } & ComponentInput, ctx: ActionContext) {
    const { courseId, ...input } = p;
    return mapCourse(db, courseId, (c) => ({ ...c, components: [...c.components, toComponent(input, ctx)] }));
  },
  updateComponent(
    db: Database,
    p: { courseId: string; componentId: string; name?: string; maxMarks?: number; weight?: number },
    ctx: ActionContext,
  ) {
    return mapCourse(db, p.courseId, (c) => ({
      ...c,
      components: mapId(c.components, p.componentId, (x) =>
        toComponent({ name: p.name ?? x.name, maxMarks: p.maxMarks ?? x.maxMarks, weight: p.weight ?? x.weight }, ctx, x)),
    }));
  },
  deleteComponent(db: Database, p: { courseId: string; componentId: string }) {
    return mapCourse(db, p.courseId, (c) => ({ ...c, components: withoutId(c.components, p.componentId) }));
  },
  /** null = not written yet. Correcting marks keeps the date they were first entered. */
  setScore(db: Database, p: { courseId: string; componentId: string; scored: number | null; date?: ISODate }, ctx: ActionContext) {
    return mapCourse(db, p.courseId, (c) => {
      const components = mapId(c.components, p.componentId, (x) =>
        x.scored === p.scored && !p.date ? x : withScore(x, p.scored, p.date ?? x.scoredOn ?? ctx.today));
      return components === c.components ? c : { ...c, components };
    });
  },
  addBoss(
    db: Database,
    p: { courseId: string; id?: string; name: string; examDate?: ISODate; topics?: string[] },
    ctx: ActionContext,
  ) {
    return mapCourse(db, p.courseId, (c) => ({ ...c, bosses: [...c.bosses, makeBoss(p, ctx)] }));
  },
  /** Rename, or set the exam date (null clears it). */
  updateBoss(db: Database, p: { courseId: string; bossId: string; name?: string; examDate?: ISODate | null }) {
    return mapBoss(db, p.courseId, p.bossId, (b) => ({
      ...b,
      name: p.name === undefined ? b.name : clean(p.name, b.name),
      examDate: p.examDate === undefined ? b.examDate : isISODate(p.examDate) ? p.examDate : undefined,
    }));
  },
  deleteBoss(db: Database, p: { courseId: string; bossId: string }) {
    return mapCourse(db, p.courseId, (c) => ({ ...c, bosses: withoutId(c.bosses, p.bossId) }));
  },
  /** One or many at once (e.g. a pasted syllabus split by line). Blank titles are skipped. */
  addTopics(db: Database, p: { courseId: string; bossId: string; titles: string[] }, ctx: ActionContext) {
    const added = cleanNames(p.titles).map((title) => ({ id: ctx.newId(), title }));
    return added.length ? mapTopics(db, p, (topics) => [...topics, ...added]) : db;
  },
  renameTopic(db: Database, p: { courseId: string; bossId: string; topicId: string; title: string }) {
    return mapTopics(db, p, (topics) => mapId(topics, p.topicId, (t) => ({ ...t, title: clean(p.title, t.title) })));
  },
  deleteTopic(db: Database, p: { courseId: string; bossId: string; topicId: string }) {
    return mapTopics(db, p, (topics) => withoutId(topics, p.topicId));
  },
  toggleTopic(
    db: Database,
    p: { courseId: string; bossId: string; topicId: string; done?: boolean; date?: ISODate },
    ctx: ActionContext,
  ) {
    return mapTopics(db, p, (topics) => mapId(topics, p.topicId, (t) => toggleDone(t, p.done, p.date ?? ctx.today)));
  },

  // ---------------------------------------------------------------- fitness
  addTemplate(db: Database, p: New<WorkoutTemplate>, ctx: ActionContext): Database {
    const template = { ...p, id: p.id ?? ctx.newId(), name: clean(p.name), exercises: cleanNames(p.exercises) };
    return { ...db, workoutTemplates: [...db.workoutTemplates, template] };
  },
  updateTemplate(db: Database, p: Patch<WorkoutTemplate>) {
    return set(db, 'workoutTemplates', mapId(db.workoutTemplates, p.id, (t) => {
      const next = patchItem(t, p);
      return { ...next, name: clean(next.name, t.name), exercises: cleanNames(next.exercises) };
    }));
  },
  /** Sessions logged from the template are kept. */
  deleteTemplate(db: Database, p: { id: string }) {
    return set(db, 'workoutTemplates', withoutId(db.workoutTemplates, p.id));
  },
  addSession(
    db: Database,
    p: { id?: string; date?: ISODate } & Pick<WorkoutSession, 'name' | 'kind'> &
      Partial<Pick<WorkoutSession, 'templateId' | 'exercises' | 'drills' | 'notes'>>,
    ctx: ActionContext,
  ): Database {
    const session = cleanSession({
      ...p, id: p.id ?? ctx.newId(), date: p.date ?? ctx.today, exercises: p.exercises ?? [], drills: p.drills ?? [],
    });
    return { ...db, workoutSessions: [...db.workoutSessions, session] };
  },
  updateSession(db: Database, p: Patch<WorkoutSession>) {
    return set(db, 'workoutSessions', mapId(db.workoutSessions, p.id, (s) => cleanSession(patchItem(s, p))));
  },
  deleteSession(db: Database, p: { id: string }) {
    return set(db, 'workoutSessions', withoutId(db.workoutSessions, p.id));
  },
  /** One entry per date; logging again replaces it. */
  logBodyWeight(db: Database, p: { kg: number; date?: ISODate }, ctx: ActionContext): Database {
    if (!(p.kg > 0)) return db;
    const date = p.date ?? ctx.today;
    const rest = db.bodyWeights.filter((w) => w.date !== date);
    return { ...db, bodyWeights: [...rest, { date, kg: p.kg }].sort((a, b) => a.date.localeCompare(b.date)) };
  },
  deleteBodyWeight(db: Database, p: { date: ISODate }): Database {
    return { ...db, bodyWeights: db.bodyWeights.filter((w) => w.date !== p.date) };
  },
  addNutritionCheck(db: Database, p: { id?: string; name: string }, ctx: ActionContext): Database {
    return { ...db, nutritionChecks: [...db.nutritionChecks, { id: p.id ?? ctx.newId(), name: clean(p.name) }] };
  },
  renameNutritionCheck(db: Database, p: { id: string; name: string }) {
    return set(db, 'nutritionChecks', mapId(db.nutritionChecks, p.id, (c) => ({ ...c, name: clean(p.name, c.name) })));
  },
  /** Also removes the XP of its past ticks. */
  deleteNutritionCheck(db: Database, p: { id: string }) {
    return set(db, 'nutritionChecks', withoutId(db.nutritionChecks, p.id));
  },
  toggleNutritionCheck(db: Database, p: { checkId: string; date?: ISODate; done?: boolean }, ctx: ActionContext) {
    const date = p.date ?? ctx.today;
    if (date > ctx.today || !db.nutritionChecks.some((c) => c.id === p.checkId)) return db;
    return set(db, 'nutritionLogs', toggleLog(db.nutritionLogs, date, p.checkId, p.done));
  },

  // ---------------------------------------------------------------- nutrition
  setProfile(db: Database, p: { profile: BodyProfile | null }): Database {
    return { ...db, profile: p.profile };
  },
  /** Defaults: today, the current time, the meal that fits that time, source 'manual'. */
  addFood(
    db: Database,
    p: NutritionFacts & Partial<Pick<FoodEntry, 'id' | 'date' | 'time' | 'meal' | 'source' | 'confidence'>>,
    ctx: ActionContext,
  ): Database {
    const time = p.time ?? ctx.time;
    const entry: FoodEntry = {
      ...cleanFood(p), id: p.id ?? ctx.newId(), date: p.date ?? ctx.today, time,
      meal: p.meal ?? mealForTime(time), source: p.source ?? 'manual',
    };
    return { ...db, foodEntries: [...db.foodEntries, entry] };
  },
  updateFood(db: Database, p: Patch<FoodEntry>) {
    return set(db, 'foodEntries', mapId(db.foodEntries, p.id, (f) => cleanFood(patchItem(f, p))));
  },
  deleteFood(db: Database, p: { id: string }) {
    return set(db, 'foodEntries', withoutId(db.foodEntries, p.id));
  },
  /** Logs an earlier entry again (the "recent meals" list). */
  relogFood(db: Database, p: { foodId: string; id?: string; date?: ISODate; time?: string; meal?: FoodEntry['meal'] }, ctx: ActionContext) {
    const food = db.foodEntries.find((f) => f.id === p.foodId);
    if (!food) return db;
    return actionFns.addFood(db, { ...factsOf(food), id: p.id, date: p.date, time: p.time, meal: p.meal }, ctx);
  },
  addFavourite(db: Database, p: New<FavouriteFood>, ctx: ActionContext): Database {
    return { ...db, favourites: [...db.favourites, { ...cleanFood(factsOf(p)), id: p.id ?? ctx.newId() }] };
  },
  /** Saves a logged entry as a favourite; does nothing if the same food is already one. */
  favouriteFromFood(db: Database, p: { foodId: string }, ctx: ActionContext) {
    const food = db.foodEntries.find((f) => f.id === p.foodId);
    if (!food || db.favourites.some((f) => f.name === food.name && f.portion === food.portion)) return db;
    return actionFns.addFavourite(db, factsOf(food), ctx);
  },
  updateFavourite(db: Database, p: Patch<FavouriteFood>) {
    return set(db, 'favourites', mapId(db.favourites, p.id, (f) => cleanFood(patchItem(f, p))));
  },
  deleteFavourite(db: Database, p: { id: string }) {
    return set(db, 'favourites', withoutId(db.favourites, p.id));
  },
  logFavourite(
    db: Database,
    p: { favouriteId: string; id?: string; date?: ISODate; time?: string; meal?: FoodEntry['meal'] },
    ctx: ActionContext,
  ) {
    const fav = db.favourites.find((f) => f.id === p.favouriteId);
    if (!fav) return db;
    return actionFns.addFood(db, { ...factsOf(fav), id: p.id, date: p.date, time: p.time, meal: p.meal, source: 'favourite' }, ctx);
  },

  // ---------------------------------------------------------------- DSA
  /** 'struggled' and 'revisit' schedule reviews at +7 and +21 days. */
  addProblem(
    db: Database,
    p: Omit<DsaProblem, 'id' | 'reviews' | 'solvedOn'> & { id?: string; solvedOn?: ISODate },
    ctx: ActionContext,
  ): Database {
    const problem: DsaProblem = {
      ...cleanProblem({ ...p, solvedOn: p.solvedOn ?? ctx.today }), id: p.id ?? ctx.newId(), reviews: [],
    };
    return { ...db, problems: [...db.problems, { ...problem, reviews: syncReviews(problem, undefined, ctx.today, ctx.newId) }] };
  },
  /** Status changes create or drop reviews. */
  updateProblem(db: Database, p: Partial<Omit<DsaProblem, 'id' | 'reviews'>> & { id: string }, ctx: ActionContext) {
    return set(db, 'problems', mapId(db.problems, p.id, (before) => {
      const after = cleanProblem(patchItem(before, p));
      return { ...after, reviews: syncReviews(after, before, ctx.today, ctx.newId) };
    }));
  },
  deleteProblem(db: Database, p: { id: string }) {
    return set(db, 'problems', withoutId(db.problems, p.id));
  },
  /** Completes a review; `done: false` undoes it. */
  completeReview(db: Database, p: { problemId: string; reviewId: string; done?: boolean; date?: ISODate }, ctx: ActionContext) {
    return set(db, 'problems', mapId(db.problems, p.problemId, (problem) => {
      const reviews = mapId(problem.reviews, p.reviewId, (r) => toggleDone(r, p.done ?? true, p.date ?? ctx.today));
      return reviews === problem.reviews ? problem : { ...problem, reviews };
    }));
  },

  // ---------------------------------------------------------------- interests
  addTrack(
    db: Database,
    p: { id?: string; name: string; color: string; milestones?: { title: string; xp?: number }[] },
    ctx: ActionContext,
  ): Database {
    const track: InterestTrack = {
      id: p.id ?? ctx.newId(), name: clean(p.name), color: p.color, createdOn: ctx.today,
      milestones: (p.milestones ?? []).map((m) => makeMilestone(m, ctx)),
    };
    return { ...db, tracks: [...db.tracks, track] };
  },
  updateTrack(db: Database, p: { id: string; name?: string; color?: string }) {
    return set(db, 'tracks', mapId(db.tracks, p.id, (t) => ({
      ...t, name: p.name === undefined ? t.name : clean(p.name, t.name), color: p.color ?? t.color,
    })));
  },
  deleteTrack(db: Database, p: { id: string }) {
    return set(db, 'tracks', withoutId(db.tracks, p.id));
  },
  addMilestone(db: Database, p: { trackId: string; id?: string; title: string; xp?: number }, ctx: ActionContext) {
    return mapMilestones(db, p.trackId, (list) => [...list, makeMilestone(p, ctx)]);
  },
  updateMilestone(db: Database, p: { trackId: string; milestoneId: string; title?: string; xp?: number }) {
    return mapMilestones(db, p.trackId, (list) => mapId(list, p.milestoneId, (m) => ({
      ...m, title: p.title === undefined ? m.title : clean(p.title, m.title), xp: p.xp === undefined ? m.xp : atLeast0(p.xp),
    })));
  },
  deleteMilestone(db: Database, p: { trackId: string; milestoneId: string }) {
    return mapMilestones(db, p.trackId, (list) => withoutId(list, p.milestoneId));
  },
  toggleMilestone(db: Database, p: { trackId: string; milestoneId: string; done?: boolean; date?: ISODate }, ctx: ActionContext) {
    return mapMilestones(db, p.trackId, (list) =>
      mapId(list, p.milestoneId, (m) => toggleDone(m, p.done, p.date ?? ctx.today)));
  },

  // ---------------------------------------------------------------- settings
  setPlayerName(db: Database, p: { name: string }): Database {
    return { ...db, settings: { ...db.settings, playerName: clean(p.name, DEFAULT_PLAYER_NAME) } };
  },
  /** Sorted for you. Run `validateScale` first and show its messages. */
  setGradingScale(db: Database, p: { scale: GradeBand[] }): Database {
    return { ...db, settings: { ...db.settings, gradingScale: normaliseScale(p.scale) } };
  },
  resetGradingScale(db: Database, _p: undefined): Database {
    void _p;
    return { ...db, settings: { ...db.settings, gradingScale: normaliseScale(DEFAULT_GRADING_SCALE) } };
  },

  // ---------------------------------------------------------------- data (these replace everything)
  loadDemo(_db: Database, _p: undefined, ctx: ActionContext): Database {
    void _p;
    return createDemoDb(ctx.today);
  },
  clearAll(_db: Database, _p: undefined, ctx: ActionContext): Database {
    void _p;
    return emptyDb(ctx.today);
  },
  /** `db` must come from `importJson`. */
  importData(_db: Database, p: { db: Database }): Database {
    return p.db;
  },
};

/** Actions that replace the database rather than edit it. */
export const REPLACING_ACTIONS: ReadonlySet<string> = new Set(['loadDemo', 'clearAll', 'importData']);

function makeBoss(p: { id?: string; name: string; examDate?: ISODate; topics?: string[] }, ctx: ActionContext): BossFight {
  return {
    id: p.id ?? ctx.newId(), name: clean(p.name, 'Exam'), examDate: isISODate(p.examDate) ? p.examDate : undefined,
    topics: cleanNames(p.topics ?? []).map((title) => ({ id: ctx.newId(), title })),
  };
}
function makeMilestone(p: { id?: string; title: string; xp?: number }, ctx: ActionContext): Milestone {
  return { id: p.id ?? ctx.newId(), title: clean(p.title), xp: atLeast0(p.xp ?? XP.milestoneDefault) };
}
/** Drops unnamed exercises and drills, and exercises left without any set. */
function cleanSession(s: WorkoutSession): WorkoutSession {
  return {
    ...s,
    name: clean(s.name, 'Workout'),
    notes: optionalText(s.notes),
    exercises: s.exercises
      .map((e) => ({
        name: e.name.trim(),
        sets: e.sets.filter((x) => x.reps > 0).map((x) => ({ reps: x.reps, weightKg: atLeast0(x.weightKg) })),
      }))
      .filter((e) => e.name && e.sets.length),
    drills: s.drills
      .filter((d) => d.name.trim())
      .map((d) => ({ name: d.name.trim(), durationMin: d.durationMin, detail: optionalText(d.detail) })),
  };
}

type ActionFns = typeof actionFns;
export type ActionName = keyof ActionFns;
export type ActionPayload<K extends ActionName> = Parameters<ActionFns[K]>[1];
/** The bound versions components call: payload in, nothing out. */
export type Actions = {
  [K in ActionName]: undefined extends ActionPayload<K> ? () => void : (payload: ActionPayload<K>) => void;
};
