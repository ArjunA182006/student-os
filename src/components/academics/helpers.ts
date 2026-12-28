import type { BossFight, Course, ISODate } from '@/lib/types';

const EPS = 1e-6;

/** Rounded, without trailing zeros: 38.50 → '38.5'. */
export const fmt = (n: number, digits = 1): string => String(Number(n.toFixed(digits)));
/** Requirements are rounded up, so that meeting the number shown is always enough. */
export const fmtUp = (n: number): string => String(Math.ceil(n * 10 - EPS) / 10);
/** Limits are rounded down: 8.996 must not read as a reachable 9.00. */
export const fmtSgpaDown = (n: number): string => (Math.floor(n * 100 + EPS) / 100).toFixed(2);
/** '9.0', but '8.75' when two decimals were typed. */
export const fmtTarget = (n: number): string =>
  Math.abs(n * 10 - Math.round(n * 10)) < EPS ? n.toFixed(1) : fmt(n, 2);

export const plural = (n: number, one: string, many = `${one}s`): string => `${fmt(n)} ${n === 1 ? one : many}`;

export const courseLabel = (c: Course): string => c.code ?? c.name;

/** A pasted syllabus, one topic per line, without its bullets or numbering. */
export const parseTopics = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, '').trim())
    .filter(Boolean);

export interface CourseBoss {
  course: Course;
  boss: BossFight;
}

/** Upcoming exams soonest first, then undated ones; past exams separately, latest first. */
export function sortBosses(courses: readonly Course[], today: ISODate): { current: CourseBoss[]; past: CourseBoss[] } {
  const all = courses.flatMap((course) => course.bosses.map((boss) => ({ course, boss })));
  const date = (x: CourseBoss) => x.boss.examDate ?? '9999-12-31';
  return {
    current: all.filter((x) => date(x) >= today).sort((a, b) => date(a).localeCompare(date(b))),
    past: all.filter((x) => date(x) < today).sort((a, b) => date(b).localeCompare(date(a))),
  };
}
