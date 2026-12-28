/** Ready-made semesters that can be added in one tap from the "Add semester" dialog. */
export interface SemesterTemplate {
  id: string;
  name: string;
  courses: { name: string; credits: number }[];
}

export const SEMESTER_TEMPLATES: SemesterTemplate[] = [
  {
    id: 'sem-4',
    name: 'Semester 4',
    courses: [
      { name: 'Critical Thinking (Open Elective 1)', credits: 3 },
      { name: 'Design Thinking', credits: 1 },
      { name: 'Probability and Statistics Theory', credits: 3 },
      { name: 'Computer Organization and Architecture', credits: 4 },
      { name: 'Software Engineering', credits: 3 },
      { name: 'Software Engineering Laboratory', credits: 1 },
      { name: 'Theory of Computation', credits: 4 },
      { name: 'Design and Analysis of Algorithm', credits: 3 },
      { name: 'Design and Analysis of Algorithm Laboratory', credits: 1 },
    ],
  },
];

export function templateCredits(t: SemesterTemplate): number {
  return t.courses.reduce((sum, c) => sum + c.credits, 0);
}
