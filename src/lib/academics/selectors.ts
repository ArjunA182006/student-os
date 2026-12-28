import type { BossFight, Course, Database, ISODate, Semester } from '../types';
import { bossStatus, computeSgpa, type BossStatus, type SgpaResult } from './grading';
import { solveTargetSgpa, type SolverResult } from './solver';

export const activeSemester = (db: Database): Semester | null =>
  db.semesters.find((s) => s.id === db.activeSemesterId) ?? db.semesters[0] ?? null;

export const semesterSgpa = (db: Database, semester: Semester): SgpaResult =>
  computeSgpa(semester.courses, db.settings.gradingScale);

/** Uses the semester's saved target unless one is passed. null without a target or courses. */
export function solveSemester(
  db: Database,
  semester: Semester,
  target: number | undefined = semester.targetSgpa,
): SolverResult | null {
  if (target === undefined || !semester.courses.length) return null;
  return solveTargetSgpa(semester.courses, db.settings.gradingScale, target);
}

export interface UpcomingExam {
  course: Course;
  boss: BossFight;
  examDate: ISODate;
  daysLeft: number;
  status: BossStatus;
}

/** Dated exams of the active semester from today on, soonest first. */
export function upcomingExams(db: Database, today: ISODate, limit = Infinity): UpcomingExam[] {
  const exams: UpcomingExam[] = [];
  for (const course of activeSemester(db)?.courses ?? [])
    for (const boss of course.bosses) {
      if (!boss.examDate || boss.examDate < today) continue;
      const status = bossStatus(boss, today);
      exams.push({ course, boss, examDate: boss.examDate, daysLeft: status.daysLeft ?? 0, status });
    }
  return exams.sort((a, b) => a.examDate.localeCompare(b.examDate)).slice(0, limit);
}
