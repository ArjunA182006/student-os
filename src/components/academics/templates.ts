/** Ready-made semesters that can be added in one tap from the "Add semester" dialog. */
export interface SemesterTemplate {
  id: string;
  name: string;
  courses: { name: string; credits: number; lab?: boolean }[];
}

/** Labs: 50 marks internal assessment + 50 marks end-sem practical. */
export const LAB_COMPONENTS = [
  { name: 'Internal Assessment', maxMarks: 50, weight: 50 },
  { name: 'End-Sem Practical', maxMarks: 50, weight: 50 },
];
export const LAB_BOSSES = [{ name: 'End-Sem Practical' }];

export const SEMESTER_TEMPLATES: SemesterTemplate[] = [
  {
    id: 'sem-4',
    name: 'Semester 4',
    courses: [
      { name: 'Critical Thinking (Open Elective 1)', credits: 3 },
      { name: 'Design Thinking', credits: 1, lab: true },
      { name: 'Probability and Statistics Theory', credits: 3 },
      { name: 'Computer Organization and Architecture', credits: 4 },
      { name: 'Software Engineering', credits: 3 },
      { name: 'Software Engineering Laboratory', credits: 1, lab: true },
      { name: 'Theory of Computation', credits: 4 },
      { name: 'Design and Analysis of Algorithm', credits: 3 },
      { name: 'Design and Analysis of Algorithm Laboratory', credits: 1, lab: true },
    ],
  },
];

export function templateCredits(t: SemesterTemplate): number {
  return t.courses.reduce((sum, c) => sum + c.credits, 0);
}
