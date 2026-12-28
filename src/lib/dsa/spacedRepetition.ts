import { addDays, daysBetween } from '../dates';
import type { Database, DsaProblem, ISODate, Review } from '../types';

export const REVIEW_OFFSETS = [7, 21] as const;

export function scheduleReviews(from: ISODate, newId: () => string): Review[] {
  return REVIEW_OFFSETS.map((days) => ({ id: newId(), dueOn: addDays(from, days) }));
}

/**
 * The reviews a problem should have after it is added (`before` omitted) or edited.
 * - solved: pending reviews are dropped, completed ones kept (they earned XP).
 * - struggled/revisit: a +7 / +21 day schedule is created when the problem enters this state.
 *   If the first of those dates has already gone by when an old problem is edited, the schedule
 *   starts today, so the student is not handed two overdue reviews at once.
 */
export function syncReviews(
  after: DsaProblem,
  before: DsaProblem | undefined,
  today: ISODate,
  newId: () => string,
): Review[] {
  if (after.status === 'solved') return after.reviews.filter((r) => r.doneOn);
  const done = after.reviews.filter((r) => r.doneOn);
  if (!before) return after.reviews.length ? after.reviews : scheduleReviews(after.solvedOn, newId);

  const reopened = before.status === 'solved';
  const redated = before.solvedOn !== after.solvedOn && done.length === 0;
  if (!reopened && !redated && after.reviews.length) return after.reviews;
  const stale = addDays(after.solvedOn, REVIEW_OFFSETS[0]) < today;
  return [...done, ...scheduleReviews(stale || done.length ? today : after.solvedOn, newId)];
}

export interface DueReview {
  problem: DsaProblem;
  review: Review;
  /** 0 = due today; negative = still in the future. */
  daysOverdue: number;
}

function pending(db: Database, today: ISODate): DueReview[] {
  return db.problems
    .flatMap((problem) =>
      problem.reviews
        .filter((r) => !r.doneOn)
        .map((review) => ({ problem, review, daysOverdue: daysBetween(review.dueOn, today) })),
    )
    .sort((a, b) => b.daysOverdue - a.daysOverdue);
}

/** Due today or earlier, most overdue first. */
export const dueReviews = (db: Database, today: ISODate) =>
  pending(db, today).filter((r) => r.daysOverdue >= 0);

/** Scheduled for a later day, soonest first. */
export const upcomingReviews = (db: Database, today: ISODate) =>
  pending(db, today).filter((r) => r.daysOverdue < 0);

/** All tags in use, alphabetical. */
export const allTags = (db: Database) =>
  [...new Set(db.problems.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b));

/** The URL if it is a plain web link, else undefined. Always use this for `href`. */
export function safeUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:' ? url : undefined;
  } catch {
    return undefined;
  }
}
