/** All persisted data models, plus the derived shapes that are never stored. */

/** 'YYYY-MM-DD' in the user's local time. */
export type ISODate = string;
export type Stat = 'INT' | 'STR' | 'VIT' | 'CRAFT';
export const STATS: readonly Stat[] = ['INT', 'STR', 'VIT', 'CRAFT'];

export interface Database {
  version: number;
  meta: DatabaseMeta;
  settings: Settings;
  habits: Habit[];
  /** date -> completed habit ids */
  habitLogs: Record<ISODate, string[]>;
  semesters: Semester[];
  activeSemesterId: string | null;
  workoutTemplates: WorkoutTemplate[];
  workoutSessions: WorkoutSession[];
  bodyWeights: BodyWeightEntry[];
  /** Supplement ticks (creatine etc.). */
  nutritionChecks: NutritionCheck[];
  /** date -> ticked nutrition-check ids */
  nutritionLogs: Record<ISODate, string[]>;
  /** null until the student fills in the calorie-target form. */
  profile: BodyProfile | null;
  foodEntries: FoodEntry[];
  favourites: FavouriteFood[];
  problems: DsaProblem[];
  tracks: InterestTrack[];
  freezes: FreezeState;
}

export interface DatabaseMeta {
  createdOn: ISODate;
  isDemo: boolean;
  /** Set once the user changes anything, so demo data with real edits is not replaced silently. */
  touched?: boolean;
}

export interface Settings {
  playerName: string;
  /** Sorted by minPercent, descending. */
  gradingScale: GradeBand[];
}
export interface GradeBand {
  grade: string;
  points: number;
  minPercent: number;
}

// --- Daily basics
export type HabitSlot = 'AM' | 'PM';
export interface Habit {
  id: string;
  name: string;
  slot: HabitSlot;
  /** An emoji. */
  icon?: string;
  order: number;
  createdOn: ISODate;
  /** The habit is inactive from this date on; its earlier history is kept. */
  archivedOn?: ISODate;
  /** Archived, and since brought back as a new habit. Kept only for its history. */
  restored?: boolean;
}

// --- Academics
export interface Semester {
  id: string;
  name: string;
  targetSgpa?: number;
  courses: Course[];
}
export interface Course {
  id: string;
  name: string;
  code?: string;
  credits: number;
  /** Weights should sum to 100. */
  components: AssessmentComponent[];
  bosses: BossFight[];
}
export interface AssessmentComponent {
  id: string;
  name: string;
  maxMarks: number;
  /** % of the course total. */
  weight: number;
  /** null = not yet written. */
  scored: number | null;
  scoredOn?: ISODate;
}
export interface BossFight {
  id: string;
  name: string;
  examDate?: ISODate;
  topics: SyllabusTopic[];
}
export interface SyllabusTopic {
  id: string;
  title: string;
  doneOn?: ISODate;
}

// --- Fitness
export type SessionKind = 'strength' | 'conditioning';
export interface WorkoutTemplate {
  id: string;
  name: string;
  kind: SessionKind;
  /** Exercise or drill names. */
  exercises: string[];
}
export interface WorkoutSession {
  id: string;
  date: ISODate;
  templateId?: string;
  name: string;
  kind: SessionKind;
  exercises: ExerciseEntry[];
  drills: DrillEntry[];
  notes?: string;
}
export interface ExerciseEntry {
  name: string;
  sets: SetEntry[];
}
export interface SetEntry {
  reps: number;
  weightKg: number;
}
export interface DrillEntry {
  name: string;
  durationMin?: number;
  detail?: string;
}
export interface BodyWeightEntry {
  date: ISODate;
  kg: number;
}
export interface NutritionCheck {
  id: string;
  name: string;
}

// --- Nutrition
export type NutritionGoal = 'cut' | 'maintain' | 'bulk';
export type DailyActivity = 'sedentary' | 'light' | 'moderate';
export interface BodyProfile {
  sex: 'male' | 'female';
  birthYear: number;
  heightCm: number;
  goal: NutritionGoal;
  /** Life outside the gym; training is added per day. */
  dailyActivity: DailyActivity;
  cutDeficitPct: number;
  bulkSurplusPct: number;
  workoutBonusKcal: { strength: number; conditioning: number };
  proteinPerKg: number;
  /** Rest-day target that replaces the formula; the workout bonus still applies on top. */
  manualTargetKcal?: number;
}
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export interface NutritionFacts {
  name: string;
  portion: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
}
export interface FoodEntry extends NutritionFacts {
  id: string;
  date: ISODate;
  /** 'HH:mm' */
  time: string;
  meal: Meal;
  source: 'photo' | 'manual' | 'favourite';
  confidence?: 'high' | 'medium' | 'low';
}
export interface FavouriteFood extends NutritionFacts {
  id: string;
}

// --- DSA
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ProblemStatus = 'solved' | 'struggled' | 'revisit';
export interface DsaProblem {
  id: string;
  title: string;
  platform: string;
  url?: string;
  tags: string[];
  difficulty: Difficulty;
  status: ProblemStatus;
  solvedOn: ISODate;
  notes?: string;
  reviews: Review[];
}
export interface Review {
  id: string;
  dueOn: ISODate;
  doneOn?: ISODate;
}

// --- Interests
export interface InterestTrack {
  id: string;
  name: string;
  /** CSS colour. */
  color: string;
  createdOn: ISODate;
  milestones: Milestone[];
}
export interface Milestone {
  id: string;
  title: string;
  xp: number;
  doneOn?: ISODate;
}

// --- Streak freezes (the only stored game state)
export interface FreezeState {
  balance: number;
  /** 'YYYY-MM' */
  lastGrantMonth: string;
  usedOn: ISODate[];
  /** Every day before this one has been settled. */
  lastRolloverOn: ISODate;
}

// --- Derived, never stored
export interface XpEvent {
  key: string;
  date: ISODate;
  stat: Stat;
  label: string;
  base: number;
  multiplier: number;
  /** round(base * multiplier) */
  xp: number;
}
