import { daysBetween } from '../dates';
import type { AssessmentComponent, BossFight, Course, GradeBand, ISODate } from '../types';

export const EPS = 1e-9;

export const DEFAULT_GRADING_SCALE: readonly GradeBand[] = [
  { grade: 'O', points: 10, minPercent: 90 },
  { grade: 'A+', points: 9, minPercent: 80 },
  { grade: 'A', points: 8, minPercent: 70 },
  { grade: 'B+', points: 7, minPercent: 60 },
  { grade: 'B', points: 6, minPercent: 50 },
  { grade: 'C', points: 5, minPercent: 40 },
  { grade: 'F', points: 0, minPercent: 0 },
];

/** Sorted descending by cutoff, and guaranteed to have a band that starts at 0%. */
export function normaliseScale(scale: readonly GradeBand[]): GradeBand[] {
  const sorted = scale.map((b) => ({ ...b })).sort((a, b) => b.minPercent - a.minPercent);
  if (!sorted.length || sorted[sorted.length - 1].minPercent > 0) {
    sorted.push({ grade: 'F', points: 0, minPercent: 0 });
  }
  return sorted;
}

/** Human-readable problems with an edited scale; empty when it is valid. */
export function validateScale(scale: readonly GradeBand[]): string[] {
  const errors: string[] = [];
  if (scale.length < 2) errors.push('Add at least two grades.');
  if (scale.some((b) => !b.grade.trim())) errors.push('Every grade needs a name.');
  if (new Set(scale.map((b) => b.grade.trim())).size !== scale.length)
    errors.push('Grade names must be unique.');
  if (scale.some((b) => !(b.minPercent >= 0 && b.minPercent <= 100)))
    errors.push('Cutoffs must be between 0 and 100.');
  if (scale.some((b) => !(b.points >= 0))) errors.push('Grade points cannot be negative.');
  const sorted = [...scale].sort((a, b) => b.minPercent - a.minPercent);
  if (sorted.length && sorted[sorted.length - 1].minPercent !== 0)
    errors.push('The lowest grade must start at 0%.');
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].minPercent === sorted[i - 1].minPercent)
      errors.push(`${sorted[i - 1].grade} and ${sorted[i].grade} have the same cutoff.`);
    else if (sorted[i].points >= sorted[i - 1].points)
      errors.push(`${sorted[i - 1].grade} should be worth more points than ${sorted[i].grade}.`);
  }
  return errors;
}

export function gradeForPercent(percent: number, scale: readonly GradeBand[]): GradeBand {
  const bands = normaliseScale(scale);
  return bands.find((b) => percent + EPS >= b.minPercent) ?? bands[bands.length - 1];
}

/** Fraction scored in one component (0–1); 0 when nothing is entered. */
export function componentFraction(c: AssessmentComponent): number {
  if (c.scored === null || !(c.maxMarks > 0)) return 0;
  return Math.min(1, Math.max(0, c.scored / c.maxMarks));
}

export interface CourseStanding {
  /** L: percentage points of the course already earned. */
  lockedPercent: number;
  /** Weight of the components that have marks. */
  enteredWeight: number;
  /** R: weight still to be written. */
  remainingWeight: number;
  /** L + R */
  bestPossiblePercent: number;
  /** null until any marks are entered. */
  projectedPercent: number | null;
  projectedGrade: GradeBand | null;
  /** Raw sum of the weights as typed; anything but 100 should be shown as a warning. */
  weightTotal: number;
  weightsValid: boolean;
}

/**
 * Where a course stands. If the weights do not add up to 100 they are scaled so that they do,
 * which keeps every number meaningful while the student is still editing the breakdown.
 */
export function courseStanding(course: Course, scale: readonly GradeBand[]): CourseStanding {
  const weightTotal = course.components.reduce((s, c) => s + Math.max(0, c.weight), 0);
  const k = weightTotal > 0 ? 100 / weightTotal : 0;
  let locked = 0;
  let entered = 0;
  for (const c of course.components) {
    if (c.scored === null) continue;
    const w = Math.max(0, c.weight) * k;
    entered += w;
    locked += w * componentFraction(c);
  }
  const rest = 100 - entered;
  const remaining = rest < EPS ? 0 : rest;
  const projected = entered > EPS ? (locked / entered) * 100 : null;
  return {
    lockedPercent: locked,
    enteredWeight: entered,
    remainingWeight: remaining,
    bestPossiblePercent: locked + remaining,
    projectedPercent: projected,
    projectedGrade: projected === null ? null : gradeForPercent(projected, scale),
    weightTotal,
    weightsValid: Math.abs(weightTotal - 100) < 0.01,
  };
}

export interface SgpaResult {
  /** null when no course has any marks. */
  sgpa: number | null;
  countedCredits: number;
  totalCredits: number;
}

export function computeSgpa(courses: readonly Course[], scale: readonly GradeBand[]): SgpaResult {
  let points = 0;
  let counted = 0;
  let total = 0;
  for (const course of courses) {
    total += course.credits;
    const { projectedGrade } = courseStanding(course, scale);
    if (!projectedGrade) continue;
    counted += course.credits;
    points += course.credits * projectedGrade.points;
  }
  return { sgpa: counted > 0 ? points / counted : null, countedCredits: counted, totalCredits: total };
}

export interface BossStatus {
  done: number;
  total: number;
  /** Share of topics still to do; 100 when the checklist is empty. */
  hpPercent: number;
  defeated: boolean;
  /** Negative once the exam has passed; null without a date. */
  daysLeft: number | null;
}

export function bossStatus(boss: BossFight, today: ISODate): BossStatus {
  const total = boss.topics.length;
  const done = boss.topics.filter((t) => t.doneOn).length;
  return {
    done,
    total,
    hpPercent: total ? ((total - done) / total) * 100 : 100,
    defeated: total > 0 && done === total,
    daysLeft: boss.examDate ? daysBetween(today, boss.examDate) : null,
  };
}
