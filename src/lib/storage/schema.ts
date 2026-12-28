import { DEFAULT_GRADING_SCALE, normaliseScale } from '../academics/grading';
import { isISODate, monthKey } from '../dates';
import type { Database, ISODate } from '../types';

export const DB_VERSION = 1;
export const DEFAULT_PLAYER_NAME = 'Player One';

export function emptyDb(today: ISODate): Database {
  return {
    version: DB_VERSION,
    meta: { createdOn: today, isDemo: false },
    settings: { playerName: DEFAULT_PLAYER_NAME, gradingScale: DEFAULT_GRADING_SCALE.map((b) => ({ ...b })) },
    habits: [],
    habitLogs: {},
    semesters: [],
    activeSemesterId: null,
    workoutTemplates: [],
    workoutSessions: [],
    bodyWeights: [],
    nutritionChecks: [],
    nutritionLogs: {},
    profile: null,
    foodEntries: [],
    favourites: [],
    problems: [],
    tracks: [],
    freezes: { balance: 2, lastGrantMonth: monthKey(today), usedOn: [], lastRolloverOn: today },
  };
}

/** True when loading demo data or importing would throw away something the user typed in. */
export function hasUserData(db: Database): boolean {
  if (db.meta.touched) return true;
  if (db.meta.isDemo) return false;
  return [
    db.habits, db.semesters, db.workoutTemplates, db.workoutSessions, db.bodyWeights,
    db.nutritionChecks, db.foodEntries, db.favourites, db.problems, db.tracks,
  ].some((list) => list.length > 0) || db.profile !== null;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Brings older data up to DB_VERSION and fills in collections it did not have yet.
 * Add one `if (version < n)` step per schema change.
 */
export function migrate(raw: unknown): unknown {
  if (!isObject(raw)) return raw;
  return {
    ...raw,
    version: DB_VERSION,
    profile: raw.profile ?? null,
    foodEntries: raw.foodEntries ?? [],
    favourites: raw.favourites ?? [],
  };
}

// --- Validation: small combinators, each returning the path of the first problem or null.
type Check = (value: unknown, path: string) => string | null;

const rule =
  (test: (v: unknown) => boolean, expected: string): Check =>
  (v, path) =>
    test(v) ? null : `${path} should be ${expected}`;

const str = rule((v) => typeof v === 'string', 'text');
const num = rule((v) => typeof v === 'number' && Number.isFinite(v), 'a number');
const nonNegative = rule((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0, 'a number of 0 or more');
const bool = rule((v) => typeof v === 'boolean', 'true or false');
const date = rule(isISODate, 'a date (YYYY-MM-DD)');
const time = rule((v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v), 'a time (HH:mm)');
const month = rule((v) => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v), 'a month (YYYY-MM)');
const oneOf = (...values: string[]) => rule((v) => values.includes(v as string), values.join(' / '));
const optional = (check: Check): Check => (v, p) => (v === undefined ? null : check(v, p));
const nullable = (check: Check): Check => (v, p) => (v === null ? null : check(v, p));

const list =
  (check: Check): Check =>
  (v, path) => {
    if (!Array.isArray(v)) return `${path} should be a list`;
    for (let i = 0; i < v.length; i++) {
      const error = check(v[i], `${path}[${i}]`);
      if (error) return error;
    }
    return null;
  };

const shape =
  (fields: Record<string, Check>): Check =>
  (v, path) => {
    if (!isObject(v)) return `${path || 'The file'} should be an object`;
    for (const [key, check] of Object.entries(fields)) {
      const error = check(v[key], path ? `${path}.${key}` : key);
      if (error) return error;
    }
    return null;
  };

const datedIds: Check = (v, path) => {
  if (!isObject(v)) return `${path} should be an object`;
  for (const [key, ids] of Object.entries(v)) {
    const error = date(key, `${path} key "${key}"`) ?? list(str)(ids, `${path}.${key}`);
    if (error) return error;
  }
  return null;
};

const facts = {
  id: str, name: str, portion: str, kcal: nonNegative, proteinG: nonNegative, carbsG: nonNegative,
  fatG: nonNegative, fiberG: optional(nonNegative),
};
const kind = oneOf('strength', 'conditioning');

const database = shape({
  version: num,
  meta: shape({ createdOn: date, isDemo: bool, touched: optional(bool) }),
  settings: shape({
    playerName: str,
    gradingScale: list(shape({ grade: str, points: nonNegative, minPercent: nonNegative })),
  }),
  habits: list(shape({
    id: str, name: str, slot: oneOf('AM', 'PM'), icon: optional(str), order: num, createdOn: date,
    archivedOn: optional(date), restored: optional(bool),
  })),
  habitLogs: datedIds,
  semesters: list(shape({
    id: str, name: str, targetSgpa: optional(nonNegative),
    courses: list(shape({
      id: str, name: str, code: optional(str), credits: nonNegative,
      components: list(shape({
        id: str, name: str, maxMarks: nonNegative, weight: nonNegative, scored: nullable(nonNegative),
        scoredOn: optional(date),
      })),
      bosses: list(shape({
        id: str, name: str, examDate: optional(date),
        topics: list(shape({ id: str, title: str, doneOn: optional(date) })),
      })),
    })),
  })),
  activeSemesterId: nullable(str),
  workoutTemplates: list(shape({ id: str, name: str, kind, exercises: list(str) })),
  workoutSessions: list(shape({
    id: str, date, templateId: optional(str), name: str, kind,
    exercises: list(shape({ name: str, sets: list(shape({ reps: nonNegative, weightKg: nonNegative })) })),
    drills: list(shape({ name: str, durationMin: optional(nonNegative), detail: optional(str) })),
    notes: optional(str),
  })),
  bodyWeights: list(shape({ date, kg: nonNegative })),
  nutritionChecks: list(shape({ id: str, name: str })),
  nutritionLogs: datedIds,
  profile: nullable(shape({
    sex: oneOf('male', 'female'), birthYear: num, heightCm: nonNegative,
    goal: oneOf('cut', 'maintain', 'bulk'), dailyActivity: oneOf('sedentary', 'light', 'moderate'),
    cutDeficitPct: nonNegative, bulkSurplusPct: nonNegative,
    workoutBonusKcal: shape({ strength: nonNegative, conditioning: nonNegative }),
    proteinPerKg: nonNegative, manualTargetKcal: optional(nonNegative),
  })),
  foodEntries: list(shape({
    ...facts, date, time, meal: oneOf('breakfast', 'lunch', 'dinner', 'snack'),
    source: oneOf('photo', 'manual', 'favourite'), confidence: optional(oneOf('high', 'medium', 'low')),
  })),
  favourites: list(shape(facts)),
  problems: list(shape({
    id: str, title: str, platform: str, url: optional(str), tags: list(str),
    difficulty: oneOf('Easy', 'Medium', 'Hard'), status: oneOf('solved', 'struggled', 'revisit'),
    solvedOn: date, notes: optional(str),
    reviews: list(shape({ id: str, dueOn: date, doneOn: optional(date) })),
  })),
  tracks: list(shape({
    id: str, name: str, color: str, createdOn: date,
    milestones: list(shape({ id: str, title: str, xp: nonNegative, doneOn: optional(date) })),
  })),
  freezes: shape({ balance: nonNegative, lastGrantMonth: month, usedOn: list(date), lastRolloverOn: date }),
});

/** Description of the first problem, or null when the value is a valid Database. */
export const validate = (value: unknown): string | null => database(value, '');

export type ParseResult = { ok: true; db: Database } | { ok: false; error: string };

/** Version check, then migrate, then validate. Used for both saved data and imported files. */
export function parseDatabase(raw: unknown): ParseResult {
  if (!isObject(raw) || typeof raw.version !== 'number' || raw.version < 1)
    return { ok: false, error: 'This is not a Student OS backup.' };
  if (raw.version > DB_VERSION)
    return { ok: false, error: 'This backup comes from a newer version of Student OS.' };
  const migrated = migrate(raw);
  const error = validate(migrated);
  if (error) return { ok: false, error: `The data is damaged: ${error}.` };
  const db = migrated as Database;
  return {
    ok: true,
    db: { ...db, settings: { ...db.settings, gradingScale: normaliseScale(db.settings.gradingScale) } },
  };
}
