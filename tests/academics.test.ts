import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRADING_SCALE as SCALE, computeSgpa, courseStanding, gradeForPercent, normaliseScale, validateScale,
} from '@/lib/academics/grading';
import { solveTargetSgpa, type SolverResult } from '@/lib/academics/solver';
import type { Course, GradeBand } from '@/lib/types';
import { course } from './helpers';

const plan = (r: SolverResult, id: string) => r.courses.find((c) => c.courseId === id)!;

describe('grading', () => {
  it('uses inclusive cutoffs', () => {
    expect(gradeForPercent(90, SCALE).grade).toBe('O');
    expect(gradeForPercent(89.99, SCALE).grade).toBe('A+');
    expect(gradeForPercent(0, SCALE).grade).toBe('F');
  });
  it('is not thrown by floating point at a cutoff', () => {
    // 0.1 × 3 style sums land just under 80 without the tolerance.
    expect(courseStanding(course('x', 3, [33.3, 10, 8], [66.7, 10, 8]), SCALE).projectedGrade?.grade).toBe('A+');
  });
  it('projects from the marks entered', () => {
    const s = courseStanding(course('x', 4, [30, 30, 24], [20, 20, null], [50, 100, null]), SCALE);
    expect(s).toMatchObject({ lockedPercent: 24, remainingWeight: 70, bestPossiblePercent: 94, weightsValid: true });
    expect(s.projectedPercent).toBeCloseTo(80);
    expect(s.projectedGrade?.grade).toBe('A+');
  });
  it('has no projection without marks', () => {
    expect(courseStanding(course('x', 4, [100, 100, null]), SCALE).projectedGrade).toBeNull();
  });
  it('scales weights that do not add up to 100 and reports it', () => {
    const s = courseStanding(course('x', 4, [30, 30, 30], [50, 100, null]), SCALE);
    expect(s.weightsValid).toBe(false);
    expect(s.weightTotal).toBe(80);
    expect(s.lockedPercent + s.remainingWeight).toBeCloseTo(100);
  });
  it('weights SGPA by credits and skips courses without marks', () => {
    const r = computeSgpa([course('a', 4, [100, 100, 95]), course('b', 2, [100, 100, 72]), course('c', 3, [100, 100, null])], SCALE);
    expect(r.sgpa).toBeCloseTo((4 * 10 + 2 * 8) / 6);
    expect(r).toMatchObject({ countedCredits: 6, totalCredits: 9 });
    expect(computeSgpa([], SCALE).sgpa).toBeNull();
  });
  it('validates and normalises scales', () => {
    expect(validateScale(SCALE)).toEqual([]);
    expect(validateScale([{ grade: 'A', points: 5, minPercent: 50 }, { grade: 'B', points: 6, minPercent: 0 }])).toHaveLength(1);
    expect(normaliseScale([{ grade: 'P', points: 5, minPercent: 40 }]).at(-1)).toMatchObject({ points: 0, minPercent: 0 });
  });
});

describe('reverse SGPA solver', () => {
  it('all-empty semester: naive plan holds everywhere', () => {
    const r = solveTargetSgpa([course('a', 4, [30, 30, null], [70, 100, null]), course('b', 3, [100, 50, null])], SCALE, 9);
    expect(r.status).toBe('reachable');
    expect(r.courses.map((c) => c.targetGrade)).toEqual(['A+', 'A+']);
    expect(plan(r, 'a').requiredRemainingPercent).toBeCloseTo(80);
    expect(plan(r, 'a').components.map((c) => c.minMarks)).toEqual([24, 80]);
    expect(plan(r, 'b').components[0].minMarks).toBe(40);
  });

  it('fully-entered semester: everything is fixed', () => {
    const courses = [course('a', 4, [100, 100, 85]), course('b', 2, [100, 100, 91])];
    const ok = solveTargetSgpa(courses, SCALE, 9);
    expect(ok.status).toBe('reachable');
    expect(ok.courses.every((c) => c.status === 'fixed' && c.components.length === 0)).toBe(true);
    expect(ok.plannedSgpa).toBeCloseTo((36 + 20) / 6);
    const no = solveTargetSgpa(courses, SCALE, 9.5);
    expect(no.status).toBe('unreachable');
    expect(no.maxAchievableSgpa).toBeCloseTo((36 + 20) / 6);
  });

  it('flags an infeasible course and covers it with the higher-credit one', () => {
    // weak: 5/30 locked, so at most 75% → A (8), one point short per credit.
    const r = solveTargetSgpa(
      [course('weak', 2, [30, 30, 5], [70, 100, null]), course('big', 4, [30, 30, 27], [70, 100, null]), course('small', 2, [30, 30, 27], [70, 100, null])],
      SCALE, 9,
    );
    expect(r.status).toBe('reachable');
    const weak = plan(r, 'weak');
    expect(weak).toMatchObject({ status: 'capped', targetGrade: 'B+' });
    expect(weak.flag?.wantedGrade).toBe('A+');
    expect(weak.flag?.wouldNeedPercent).toBeCloseTo((75 / 70) * 100);
    // The higher-credit course gives more points for the same effort. It overshoots by 2 points,
    // which the trim step uses to ease the hardest requirement: the capped course, from A to B+.
    expect(plan(r, 'big')).toMatchObject({ targetGrade: 'O', bumpedFrom: 'A+' });
    expect(plan(r, 'small').bumpedFrom).toBeUndefined();
    expect(r.plannedPoints).toBeGreaterThanOrEqual(r.requiredPoints);
  });

  it('unreachable target: best case and the true maximum', () => {
    const r = solveTargetSgpa([course('a', 4, [50, 50, 20], [50, 100, null]), course('b', 3, [50, 50, 45], [50, 100, null])], SCALE, 9.5);
    expect(r.status).toBe('unreachable');
    expect(r.maxAchievableSgpa).toBeCloseTo((4 * 8 + 3 * 10) / 7); // a tops out at 70%, b at 95%
    expect(r.plannedSgpa).toBe(r.maxAchievableSgpa);
    expect(plan(r, 'a')).toMatchObject({ status: 'capped', targetGrade: 'A' });
  });

  it('handles fractional credits', () => {
    const r = solveTargetSgpa([course('a', 1.5, [100, 100, null]), course('b', 3.5, [100, 100, null])], SCALE, 8.7);
    expect(r.requiredPoints).toBeCloseTo(43.5);
    expect(r.plannedPoints).toBeGreaterThanOrEqual(43.5 - 1e-9);
    expect(r.courses.map((c) => c.targetGrade)).toEqual(['A', 'A+']); // trimmed: 12 + 31.5 = 43.5
  });

  it('target below current standing: secured, asking for nothing', () => {
    const r = solveTargetSgpa([course('a', 4, [80, 100, 100], [20, 100, null]), course('b', 3, [90, 100, 100], [10, 10, null])], SCALE, 6);
    expect(r.courses.map((c) => c.status)).toEqual(['secured', 'secured']);
    expect(r.courses.map((c) => c.targetGrade)).toEqual(['A+', 'O']); // guaranteed grades are kept
    expect(r.courses.flatMap((c) => c.components).every((c) => c.minMarks === 0)).toBe(true);
  });

  it('supports a custom scale and custom components', () => {
    const scale: GradeBand[] = [
      { grade: 'Pass', points: 2, minPercent: 50 }, { grade: 'Fail', points: 0, minPercent: 0 }, { grade: 'Distinction', points: 4, minPercent: 75 },
    ];
    const r = solveTargetSgpa([course('a', 3, [10, 5, 5], [15, 15, 12], [25, 40, null], [50, 60, null])], scale, 4);
    expect(plan(r, 'a')).toMatchObject({ targetGrade: 'Distinction', lockedPercent: 22 });
    expect(plan(r, 'a').requiredRemainingPoints).toBeCloseTo(53);
    expect(plan(r, 'a').components.map((c) => c.minMarks)).toEqual([Math.ceil((53 / 75) * 40), Math.ceil((53 / 75) * 60)]);
  });

  it('never plans to fail a course to trim overshoot', () => {
    const r = solveTargetSgpa([course('a', 4, [100, 100, null]), course('b', 1, [100, 100, null])], SCALE, 2);
    expect(r.courses.map((c) => c.targetGrade)).toEqual(['C', 'C']);
  });

  it('marks courses above 85% as a stretch', () => {
    expect(plan(solveTargetSgpa([course('a', 4, [100, 100, null])], SCALE, 10), 'a').status).toBe('stretch');
  });

  it('copes with empty and degenerate input', () => {
    expect(solveTargetSgpa([], SCALE, 9)).toMatchObject({ status: 'reachable', plannedSgpa: 0, courses: [] });
    expect(solveTargetSgpa([course('a', 0, [100, 100, null]), course('b', 4)], SCALE, 9).status).toBe('reachable');
    expect(solveTargetSgpa([course('a', 4, [100, 100, null])], SCALE, 11).status).toBe('unreachable');
  });

  it('invariants hold over random semesters, checked against brute force', () => {
    let seed = 42;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
    let reachable = 0;
    for (let i = 0; i < 1500; i++) {
      const courses: Course[] = Array.from({ length: 1 + Math.floor(rnd() * 5) }, (_, k) => {
        const parts = pick<[number, number][]>([[[30, 30], [20, 20], [50, 100]], [[100, 100]], [[40, 25], [60, 75]]]);
        return course(`c${k}`, pick([1, 1.5, 2, 3, 4]), ...parts.map(([w, m]): [number, number, number | null] =>
          [w, m, rnd() < 0.5 ? null : Math.round((0.3 + rnd() * 0.7) * m * 2) / 2]));
      });
      const target = Math.round((4 + rnd() * 6) * 10) / 10;
      const r = solveTargetSgpa(courses, SCALE, target);

      const credits = courses.reduce((s, c) => s + c.credits, 0);
      // Brute force the ceiling: full marks in everything left.
      const full = courses.map((c) => ({ ...c, components: c.components.map((x) => ({ ...x, scored: x.scored ?? x.maxMarks })) }));
      const best = computeSgpa(full, SCALE).sgpa!;
      expect(r.maxAchievableSgpa).toBeCloseTo(best);
      expect(r.status === 'reachable').toBe(best * credits + 1e-9 >= target * credits);

      for (const p of r.courses) {
        expect(p.requiredRemainingPercent).toBeLessThanOrEqual(100);
        for (const c of p.components) expect(c.minMarks).toBeLessThanOrEqual(c.maxMarks);
      }
      if (r.status === 'reachable') {
        reachable++;
        expect(r.plannedPoints + 1e-9).toBeGreaterThanOrEqual(r.requiredPoints);
      } else expect(r.plannedSgpa).toBeCloseTo(best);

      // Scoring exactly the minimum marks really delivers the plan.
      const asPlanned = courses.map((c, k) => ({
        ...c,
        components: c.components.map((x) => ({ ...x, scored: x.scored ?? r.courses[k].components.find((y) => y.componentId === x.id)!.minMarks })),
      }));
      expect(computeSgpa(asPlanned, SCALE).sgpa! + 1e-9).toBeGreaterThanOrEqual(r.plannedSgpa);
    }
    expect(reachable).toBeGreaterThan(300);
    expect(reachable).toBeLessThan(1400);
  });
});
