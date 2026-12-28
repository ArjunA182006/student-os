import { isCalorieTargetHit, sumFoods, targetForDate } from '../nutrition/targets';
import type { Database, Difficulty, FoodEntry, ISODate, Stat, WorkoutSession, XpEvent } from '../types';
import { dayProgress } from './habits';

export const XP = {
  habit: 5,
  allHabits: 20,
  bodyWeight: 5,
  nutritionCheck: 5,
  foodLogged: 5,
  calorieTarget: 20,
  proteinTarget: 15,
  strength: { base: 40, perSet: 2, cap: 40 },
  conditioning: { base: 35, perDrill: 5, cap: 25 },
  problem: { Easy: 15, Medium: 30, Hard: 50 } satisfies Record<Difficulty, number>,
  review: 15,
  topic: 10,
  boss: 40,
  marks: 20,
  milestoneDefault: 25,
  track: 50,
} as const;

export const FULL_DAY_MULTIPLIER = 1.5;
/** Today's calorie award needs this many entries, so it cannot be earned by logging nothing. */
export const MIN_ENTRIES_TODAY = 3;

/** 1.5 once every active habit of the date is ticked. */
export const multiplierFor = (db: Database, date: ISODate) =>
  dayProgress(db, date).complete ? FULL_DAY_MULTIPLIER : 1;

export function sessionBaseXp(session: Pick<WorkoutSession, 'kind' | 'exercises' | 'drills'>): number {
  if (session.kind === 'strength') {
    const sets = session.exercises.reduce((n, e) => n + e.sets.length, 0);
    return XP.strength.base + Math.min(XP.strength.cap, sets * XP.strength.perSet);
  }
  return XP.conditioning.base + Math.min(XP.conditioning.cap, session.drills.length * XP.conditioning.perDrill);
}

const latest = (dates: ISODate[]) => dates.reduce((a, b) => (a > b ? a : b));

/** Every XP event up to and including today, oldest first. Recomputed from the raw records. */
export function computeXpEvents(db: Database, today: ISODate): XpEvent[] {
  const events: XpEvent[] = [];
  const multipliers = new Map<ISODate, number>();
  const multiplier = (date: ISODate) => {
    let m = multipliers.get(date);
    if (m === undefined) multipliers.set(date, (m = multiplierFor(db, date)));
    return m;
  };
  const add = (key: string, date: ISODate, stat: Stat, label: string, base: number) => {
    if (date > today) return;
    const m = stat === 'VIT' ? 1 : multiplier(date);
    events.push({ key, date, stat, label, base, multiplier: m, xp: Math.round(base * m) });
  };

  const habitNames = new Map(db.habits.map((h) => [h.id, h.name]));
  for (const [date, ids] of Object.entries(db.habitLogs)) {
    for (const id of new Set(ids)) {
      const name = habitNames.get(id);
      if (name !== undefined) add(`habit:${date}:${id}`, date, 'VIT', name, XP.habit);
    }
    if (dayProgress(db, date).complete)
      add(`habits-all:${date}`, date, 'VIT', 'All basics done', XP.allHabits);
  }

  for (const w of db.bodyWeights)
    add(`weight:${w.date}`, w.date, 'VIT', 'Body weight logged', XP.bodyWeight);

  const checkNames = new Map(db.nutritionChecks.map((c) => [c.id, c.name]));
  for (const [date, ids] of Object.entries(db.nutritionLogs))
    for (const id of new Set(ids)) {
      const name = checkNames.get(id);
      if (name !== undefined) add(`check:${date}:${id}`, date, 'STR', name, XP.nutritionCheck);
    }

  const foodByDate = new Map<ISODate, FoodEntry[]>();
  for (const f of db.foodEntries) {
    const list = foodByDate.get(f.date);
    if (list) list.push(f);
    else foodByDate.set(f.date, [f]);
  }
  for (const [date, foods] of foodByDate) {
    add(`food:${date}`, date, 'VIT', 'Food logged', XP.foodLogged);
    const target = targetForDate(db, date);
    if (!target) continue;
    const totals = sumFoods(foods);
    if ((date < today || foods.length >= MIN_ENTRIES_TODAY) && isCalorieTargetHit(totals.kcal, target))
      add(`kcal:${date}`, date, 'STR', 'Calorie target hit', XP.calorieTarget);
    if (target.proteinG > 0 && totals.proteinG >= target.proteinG)
      add(`protein:${date}`, date, 'STR', 'Protein target reached', XP.proteinTarget);
  }

  for (const s of db.workoutSessions) add(`session:${s.id}`, s.date, 'STR', s.name, sessionBaseXp(s));

  for (const p of db.problems) {
    add(`problem:${p.id}`, p.solvedOn, 'INT', p.title, XP.problem[p.difficulty]);
    for (const r of p.reviews)
      if (r.doneOn) add(`review:${r.id}`, r.doneOn, 'INT', `Revised ${p.title}`, XP.review);
  }

  for (const course of db.semesters.flatMap((s) => s.courses)) {
    for (const c of course.components)
      if (c.scored !== null && c.scoredOn)
        add(`marks:${c.id}`, c.scoredOn, 'INT', `${course.name}: ${c.name} marks`, XP.marks);
    for (const boss of course.bosses) {
      const done: ISODate[] = [];
      for (const t of boss.topics) {
        if (!t.doneOn) continue;
        done.push(t.doneOn);
        add(`topic:${t.id}`, t.doneOn, 'INT', t.title, XP.topic);
      }
      if (done.length && done.length === boss.topics.length)
        add(`boss:${boss.id}`, latest(done), 'INT', `Defeated ${course.name} ${boss.name}`, XP.boss);
    }
  }

  for (const track of db.tracks) {
    const done: ISODate[] = [];
    for (const m of track.milestones) {
      if (!m.doneOn) continue;
      done.push(m.doneOn);
      add(`milestone:${m.id}`, m.doneOn, 'CRAFT', m.title, m.xp);
    }
    if (done.length && done.length === track.milestones.length)
      add(`track:${track.id}`, latest(done), 'CRAFT', `Completed ${track.name}`, XP.track);
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/** Total XP at which a level starts: 0, 100, 250, 450 … */
export const xpToReachLevel = (level: number) => 25 * (level - 1) * (level + 2);

export interface LevelInfo {
  level: number;
  totalXp: number;
  /** XP earned inside the current level. */
  intoLevel: number;
  /** XP the current level takes in full. */
  levelSize: number;
  toNext: number;
  /** 0–100 */
  percent: number;
}

export function levelFromXp(totalXp: number): LevelInfo {
  const xp = Math.max(0, totalXp);
  // Inverse of the curve: L² + L − 2 = xp / 25. The loops only correct rounding at a boundary.
  let level = Math.max(1, Math.floor((-1 + Math.sqrt(9 + (4 * xp) / 25)) / 2));
  while (xpToReachLevel(level + 1) <= xp) level++;
  while (level > 1 && xpToReachLevel(level) > xp) level--;
  const start = xpToReachLevel(level);
  const levelSize = xpToReachLevel(level + 1) - start;
  const intoLevel = xp - start;
  return { level, totalXp: xp, intoLevel, levelSize, toNext: levelSize - intoLevel, percent: (intoLevel / levelSize) * 100 };
}

export function statTotals(events: readonly XpEvent[]): Record<Stat, number> {
  const totals: Record<Stat, number> = { INT: 0, STR: 0, VIT: 0, CRAFT: 0 };
  for (const e of events) totals[e.stat] += e.xp;
  return totals;
}
