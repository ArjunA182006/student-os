/**
 * Reverse SGPA solver: "I want 9.0, so what do I need in each remaining exam?"
 * The steps are numbered as in section 7 of the design doc.
 */
import type { Course, GradeBand } from '../types';
import { EPS, courseStanding, normaliseScale } from './grading';

/** Above this required average a course is called a stretch. */
export const STRETCH_PERCENT = 85;

export type CoursePlanStatus = 'secured' | 'on-track' | 'stretch' | 'capped' | 'fixed';

export interface SolverResult {
  status: 'reachable' | 'unreachable';
  requiredPoints: number;
  plannedPoints: number;
  plannedSgpa: number;
  maxAchievableSgpa: number;
  courses: CoursePlan[];
}

export interface CoursePlan {
  courseId: string;
  targetGrade: string;
  targetPoints: number;
  /** Cutoff of the target grade: the course total to reach. */
  targetPercent: number;
  lockedPercent: number;
  remainingWeight: number;
  /** Average needed across the remaining components, 0–100. */
  requiredRemainingPercent: number;
  /** The same requirement in weighted course points: "38.5 of the remaining 70". */
  requiredRemainingPoints: number;
  components: { componentId: string; name: string; minMarks: number; maxMarks: number }[];
  /** secured: nothing more needed · stretch: > 85% · capped: hit the guardrail · fixed: no exams left */
  status: CoursePlanStatus;
  flag?: { wantedGrade: string; wouldNeedPercent: number; message: string };
  /** The grade this course would have had if it were not covering for another one. */
  bumpedFrom?: string;
}

interface Row {
  course: Course;
  credits: number;
  locked: number;
  remaining: number;
  /** Highest rung still possible. */
  max: number;
  /** Highest rung already guaranteed by the marks entered. */
  floor: number;
  /** Rung in the naive plan after the guardrail. */
  start: number;
  /** Rung in the current plan. */
  rung: number;
  flagged: boolean;
}

export function solveTargetSgpa(
  courses: readonly Course[],
  scale: readonly GradeBand[],
  target: number,
): SolverResult {
  // Rungs from worst to best. A band that is harder to reach but worth no more is never a goal.
  const ladder: GradeBand[] = [];
  for (const band of normaliseScale(scale).reverse()) {
    if (!ladder.length || band.points > ladder[ladder.length - 1].points) ladder.push(band);
  }
  const top = ladder.length - 1;
  const lowestPass = Math.max(0, ladder.findIndex((b) => b.points > 0));

  const need = (row: Pick<Row, 'locked' | 'remaining'>, rung: number): number => {
    const gap = ladder[rung].minPercent - row.locked;
    if (gap <= EPS) return 0;
    return row.remaining > 0 ? gap / row.remaining : Infinity;
  };
  const highestWithin = (row: Pick<Row, 'locked' | 'remaining'>, limit: number): number => {
    let rung = 0;
    while (rung < top && need(row, rung + 1) <= limit) rung++;
    return rung;
  };

  // 3. The lowest grade whose points meet the target. A plan never aims for a fail.
  const goal = Number.isFinite(target) ? Math.max(0, target) : 0;
  const found = ladder.findIndex((b) => b.points + EPS >= goal);
  const wanted = Math.max(found === -1 ? top : found, lowestPass);

  const rows: Row[] = courses.map((course) => {
    const s = courseStanding(course, scale);
    const base = { locked: s.lockedPercent, remaining: s.remainingWeight };
    const max = highestWithin(base, 1 + EPS);
    const floor = highestWithin(base, 0);
    // 4. Guardrail: cap at the best feasible grade. Grades already guaranteed are kept, because
    // giving them up would save no effort.
    const start = Math.min(max, Math.max(wanted, floor));
    return {
      ...base,
      course,
      credits: Math.max(0, course.credits),
      max,
      floor,
      start,
      rung: start,
      flagged: base.remaining > 0 && max < wanted,
    };
  });

  const totalCredits = rows.reduce((s, r) => s + r.credits, 0);
  const pointsAt = (pick: (r: Row) => number) =>
    rows.reduce((s, r) => s + r.credits * ladder[pick(r)].points, 0);

  // 1–2. Required points and the ceiling.
  const requiredPoints = goal * totalCredits;
  const maxPoints = pointsAt((r) => r.max);
  const reachable = maxPoints + EPS >= requiredPoints;

  if (!reachable) {
    for (const r of rows) r.rung = r.max;
  } else {
    let planned = pointsAt((r) => r.rung);

    // 5. Cover a shortfall with the cheapest upgrades (effort per grade point gained).
    while (planned + EPS < requiredPoints) {
      let best: { row: Row; cost: number; next: number } | null = null;
      for (const row of rows) {
        if (row.rung >= row.max || row.credits <= 0) continue;
        const next = need(row, row.rung + 1);
        const gain = row.credits * (ladder[row.rung + 1].points - ladder[row.rung].points);
        const cost = ((next - need(row, row.rung)) * row.remaining) / gain;
        const better =
          !best ||
          cost < best.cost - EPS ||
          (Math.abs(cost - best.cost) <= EPS &&
            (row.credits > best.row.credits ||
              (row.credits === best.row.credits && next < best.next - EPS)));
        if (better) best = { row, cost, next };
      }
      if (!best) break; // cannot happen while reachable
      best.row.rung++;
      planned = pointsAt((r) => r.rung);
    }

    // 6. Trim overshoot, easing the hardest requirement first.
    for (;;) {
      let pick: Row | null = null;
      for (const row of rows) {
        if (row.rung <= Math.max(row.floor, lowestPass)) continue;
        const loss = row.credits * (ladder[row.rung].points - ladder[row.rung - 1].points);
        if (planned - loss + EPS < requiredPoints) continue;
        if (!pick) {
          pick = row;
          continue;
        }
        const diff = need(row, row.rung) - need(pick, pick.rung);
        if (diff > EPS || (Math.abs(diff) <= EPS && row.credits < pick.credits)) pick = row;
      }
      if (!pick) break;
      pick.rung--;
      planned = pointsAt((r) => r.rung);
    }
  }

  const plannedPoints = pointsAt((r) => r.rung);
  return {
    status: reachable ? 'reachable' : 'unreachable',
    requiredPoints,
    plannedPoints,
    plannedSgpa: totalCredits ? plannedPoints / totalCredits : 0,
    maxAchievableSgpa: totalCredits ? maxPoints / totalCredits : 0,
    courses: rows.map((row) => toPlan(row)),
  };

  // 7. Translate the grade into marks.
  function toPlan(row: Row): CoursePlan {
    const band = ladder[row.rung];
    const fixed = row.remaining <= 0;
    const fraction = fixed ? 0 : Math.min(1, need(row, row.rung));
    const plan: CoursePlan = {
      courseId: row.course.id,
      targetGrade: band.grade,
      targetPoints: band.points,
      targetPercent: band.minPercent,
      lockedPercent: row.locked,
      remainingWeight: row.remaining,
      requiredRemainingPercent: fraction * 100,
      requiredRemainingPoints: fraction * row.remaining,
      components: row.course.components
        .filter((c) => c.scored === null)
        .map((c) => ({
          componentId: c.id,
          name: c.name,
          minMarks: Math.min(c.maxMarks, Math.ceil(fraction * c.maxMarks - EPS)),
          maxMarks: c.maxMarks,
        })),
      status: fixed
        ? 'fixed'
        : row.flagged
          ? 'capped'
          : fraction <= EPS
            ? 'secured'
            : fraction * 100 > STRETCH_PERCENT + EPS
              ? 'stretch'
              : 'on-track',
    };
    if (row.flagged) {
      const wouldNeedPercent = need(row, wanted) * 100;
      const grade = ladder[wanted].grade;
      plan.flag = {
        wantedGrade: grade,
        wouldNeedPercent,
        message: `${grade} is out of reach: it would take ${Math.ceil(wouldNeedPercent - EPS)}% in what's left. Best still possible is ${ladder[row.max].grade}.`,
      };
    }
    if (reachable && row.rung > row.start) plan.bumpedFrom = ladder[row.start].grade;
    return plan;
  }
}
