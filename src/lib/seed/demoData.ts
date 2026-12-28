import { scheduleReviews } from '../dsa/spacedRepetition';
import { addDays, lastNDays, monthKey } from '../dates';
import { defaultProfile } from '../nutrition/targets';
import { emptyDb } from '../storage/schema';
import type {
  BossFight, Course, Database, DsaProblem, ExerciseEntry, FavouriteFood, FoodEntry, Habit, InterestTrack, ISODate, Meal,
} from '../types';

const HISTORY_DAYS = 21;
/** Days ago → habit indexes that were missed. Every other past day is complete. */
const MISSED: Record<number, number[]> = { 20: [3, 5], 19: [1, 4, 5], 17: [5], 16: [2, 3, 4, 5], 13: [4], 12: [0, 1, 2, 3, 4, 5], 11: [3, 5], 5: [2, 5] };
/** The miss a streak freeze covered. */
const FROZEN_DAY = 5;

/** Sample data for the first run. Everything is relative to `today` and the same every time. */
export function createDemoDb(today: ISODate): Database {
  const ago = (days: number) => addDays(today, -days);
  const base = emptyDb(today);
  const start = ago(HISTORY_DAYS);

  const habitSeeds: [string, Habit['slot'], string][] = [
    ['Make the bed', 'AM', '🛏️'],
    ['Drink 500 ml water', 'AM', '💧'],
    ['10 min stretch', 'AM', '🧘'],
    ['Pack bag for tomorrow', 'PM', '🎒'],
    ['Read 10 pages', 'PM', '📖'],
    ['Phone away by 11', 'PM', '🌙'],
  ];
  const habits: Habit[] = habitSeeds.map(([name, slot, icon], i) => ({
    id: `demo-habit-${i}`, name, slot, icon, order: i % 3, createdOn: start,
  }));
  const habitLogs: Database['habitLogs'] = { [today]: [habits[0].id, habits[1].id] };
  for (let d = 1; d <= HISTORY_DAYS; d++) {
    const done = habits.filter((_, i) => !MISSED[d]?.includes(i)).map((h) => h.id);
    if (done.length) habitLogs[ago(d)] = done;
  }

  const checks = ['Creatine', 'Multivitamin'].map((name, i) => ({ id: `demo-check-${i}`, name }));
  const nutritionLogs: Database['nutritionLogs'] = {};
  for (let d = 1; d <= 7; d++) nutritionLogs[ago(d)] = d % 3 === 0 ? [checks[0].id] : checks.map((c) => c.id);

  const weights = [74.6, 74.4, 74.5, 74.1, 74.0, 73.7, 73.8];
  const push = (bump: number): ExerciseEntry[] => [
    lift('Bench Press', 60 + bump, 8, 8, 7), lift('Overhead Press', 35 + bump, 8, 7, 6), lift('Tricep Pushdown', 25, 12, 12, 10),
  ];

  return {
    ...base,
    meta: { createdOn: start, isDemo: true },
    habits,
    habitLogs,
    semesters: [{ id: 'demo-sem-5', name: 'Semester 5', targetSgpa: 9, courses: demoCourses(today) }],
    activeSemesterId: 'demo-sem-5',
    workoutTemplates: [
      { id: 'demo-tpl-push', name: 'Push Day', kind: 'strength', exercises: ['Bench Press', 'Overhead Press', 'Tricep Pushdown'] },
      { id: 'demo-tpl-pull', name: 'Pull Day', kind: 'strength', exercises: ['Deadlift', 'Lat Pulldown', 'Barbell Row'] },
      { id: 'demo-tpl-legs', name: 'Leg Day', kind: 'strength', exercises: ['Squat', 'Romanian Deadlift', 'Calf Raise'] },
      { id: 'demo-tpl-cond', name: 'Conditioning', kind: 'conditioning', exercises: ['Sprints', 'Box Jumps', 'Football'] },
    ],
    workoutSessions: [
      { id: 'demo-ws-1', date: ago(6), templateId: 'demo-tpl-push', name: 'Push Day', kind: 'strength', exercises: push(0), drills: [] },
      { id: 'demo-ws-2', date: ago(5), templateId: 'demo-tpl-pull', name: 'Pull Day', kind: 'strength', drills: [],
        exercises: [lift('Deadlift', 100, 5, 5, 5), lift('Lat Pulldown', 50, 10, 10, 9), lift('Barbell Row', 50, 8, 8, 8)] },
      { id: 'demo-ws-3', date: ago(4), templateId: 'demo-tpl-legs', name: 'Leg Day', kind: 'strength', drills: [],
        exercises: [lift('Squat', 80, 8, 8, 6), lift('Romanian Deadlift', 70, 10, 10, 8), lift('Calf Raise', 40, 15, 15, 15)] },
      { id: 'demo-ws-4', date: ago(3), templateId: 'demo-tpl-cond', name: 'Conditioning', kind: 'conditioning', exercises: [],
        drills: [{ name: 'Sprints', durationMin: 12, detail: '8 × 60 m' }, { name: 'Box Jumps', detail: '4 × 6' }, { name: 'Football', durationMin: 40 }] },
      { id: 'demo-ws-5', date: ago(2), templateId: 'demo-tpl-push', name: 'Push Day', kind: 'strength', exercises: push(2.5), drills: [], notes: 'Bench felt light, go up next time.' },
      { id: 'demo-ws-6', date: ago(1), templateId: 'demo-tpl-pull', name: 'Pull Day', kind: 'strength', drills: [],
        exercises: [lift('Deadlift', 105, 5, 5, 4), lift('Lat Pulldown', 52.5, 10, 9, 8), lift('Barbell Row', 52.5, 8, 8, 7)] },
    ],
    bodyWeights: lastNDays(today, 7).map((date, i) => ({ date, kg: weights[i] })),
    nutritionChecks: checks,
    nutritionLogs,
    profile: { ...defaultProfile('cut'), birthYear: Number(today.slice(0, 4)) - 20, heightCm: 175 },
    foodEntries: demoFood(today),
    favourites: FAVOURITES,
    problems: demoProblems(today),
    tracks: demoTracks(start, ago),
    freezes: { balance: 1, lastGrantMonth: monthKey(today), usedOn: [ago(FROZEN_DAY)], lastRolloverOn: today },
  };
}

const lift = (name: string, weightKg: number, ...reps: number[]): ExerciseEntry => ({
  name, sets: reps.map((r) => ({ reps: r, weightKg })),
});

function demoCourses(today: ISODate): Course[] {
  // id, name, code, credits, mid (of 25), internals (of 25), days to end-sem, topics done, topics
  const seeds: [string, string, string, number, number, number | null, number, number, string[]][] = [
    ['os', 'Operating Systems', 'CS301', 4, 22, 22, 16, 3, ['Process scheduling', 'Deadlocks', 'Memory management', 'Virtual memory', 'File systems', 'Disk scheduling']],
    ['dbms', 'Database Management Systems', 'CS302', 4, 23, 21, 19, 4, ['ER modelling', 'Relational algebra', 'Normalisation', 'Transactions', 'Indexing & B+ trees', 'Recovery']],
    ['cn', 'Computer Networks', 'CS303', 3, 4, null, 22, 1, ['Data link layer', 'Routing algorithms', 'TCP congestion control', 'DNS & HTTP', 'Network security']],
    ['daa', 'Design & Analysis of Algorithms', 'CS304', 4, 21, 22, 25, 2, ['Divide & conquer', 'Greedy', 'Dynamic programming', 'Graph algorithms', 'NP-completeness']],
    ['se', 'Software Engineering', 'CS305', 3, 20, null, 28, 0, ['SDLC models', 'Requirements & SRS', 'UML', 'Testing strategies']],
    ['lab', 'Networks & DBMS Lab', 'CS351', 2, 23, 24, 12, 2, ['SQL practice set', 'Socket programming', 'Viva prep']],
  ];
  return seeds.map(([key, name, code, credits, mid, internals, days, done, topics]) => {
    const id = `demo-course-${key}`;
    const bosses: BossFight[] = [
      {
        id: `${id}-mid`, name: 'Mid-Sem', examDate: addDays(today, -26),
        topics: ['Unit 1', 'Unit 2'].map((title, i) => ({ id: `${id}-mid-t${i}`, title, doneOn: addDays(today, -28 - i) })),
      },
      {
        id: `${id}-end`, name: 'End-Sem', examDate: addDays(today, days),
        topics: topics.map((title, i) => ({
          id: `${id}-end-t${i}`, title, ...(i < done ? { doneOn: addDays(today, -1 - ((i * 3 + credits) % 9)) } : {}),
        })),
      },
    ];
    return {
      id, name, code, credits, bosses,
      components: [
        { id: `${id}-c-mid`, name: 'Mid-Sem', maxMarks: 25, weight: 25, scored: mid, scoredOn: addDays(today, -18) },
        internals === null
          ? { id: `${id}-c-int`, name: 'Internals', maxMarks: 25, weight: 25, scored: null }
          : { id: `${id}-c-int`, name: 'Internals', maxMarks: 25, weight: 25, scored: internals, scoredOn: addDays(today, -6) },
        { id: `${id}-c-end`, name: 'End-Sem', maxMarks: 100, weight: 50, scored: null },
      ],
    };
  });
}

const FAVOURITES: FavouriteFood[] = [
  { id: 'demo-fav-0', name: 'Whey protein', portion: '1 scoop (30 g)', kcal: 120, proteinG: 24, carbsG: 3, fatG: 1.5 },
  { id: 'demo-fav-1', name: 'Paneer bhurji + 2 rotis', portion: '1 plate', kcal: 520, proteinG: 28, carbsG: 42, fatG: 26, fiberG: 6 },
  { id: 'demo-fav-2', name: 'Boiled eggs', portion: '3 eggs', kcal: 215, proteinG: 19, carbsG: 1.5, fatG: 14 },
];

function demoFood(today: ISODate): FoodEntry[] {
  // days ago, time, meal, name, portion, kcal, protein, carbs, fat, fibre
  const rows: [number, string, Meal, string, string, number, number, number, number, number][] = [
    [2, '08:30', 'breakfast', 'Oats with milk & banana', '1 bowl (~350 g)', 430, 17, 68, 10, 8],
    [2, '13:15', 'lunch', 'Chicken curry, rice & salad', '1 mess plate', 720, 48, 82, 20, 7],
    [2, '17:30', 'snack', 'Whey protein', '2 scoops (60 g)', 240, 48, 6, 3, 0],
    [2, '20:45', 'dinner', 'Paneer bhurji + 2 rotis', '1 plate', 520, 28, 42, 26, 6],
    [2, '22:00', 'snack', 'Greek yoghurt', '1 cup (200 g)', 150, 18, 8, 4, 0],
    [1, '08:45', 'breakfast', 'Boiled eggs & toast', '4 eggs, 2 slices', 440, 32, 30, 21, 4],
    [1, '13:00', 'lunch', 'Rajma chawal', '1 large plate', 650, 23, 108, 12, 16],
    [1, '17:45', 'snack', 'Whey protein', '1 scoop (30 g)', 120, 24, 3, 1.5, 0],
    [1, '21:00', 'dinner', 'Grilled chicken + 2 rotis', '200 g + 2 rotis', 560, 66, 40, 13, 6],
    [0, '08:30', 'breakfast', 'Masala omelette & toast', '3 eggs, 2 slices', 420, 25, 30, 22, 4],
    [0, '10:30', 'snack', 'Whey protein', '1 scoop (30 g)', 120, 24, 3, 1.5, 0],
  ];
  return rows.map(([d, time, meal, name, portion, kcal, proteinG, carbsG, fatG, fiberG], i) => ({
    id: `demo-food-${i}`, date: addDays(today, -d), time, meal, name, portion, kcal, proteinG, carbsG, fatG, fiberG, source: 'manual',
  }));
}

function demoProblems(today: ISODate): DsaProblem[] {
  const reviews = (key: string, daysAgo: number) => {
    let n = 0;
    return scheduleReviews(addDays(today, -daysAgo), () => `demo-rev-${key}-${n++}`);
  };
  const lc = 'https://leetcode.com/problems/';
  return [
    { id: 'demo-p-0', title: 'Two Sum', platform: 'LeetCode', url: `${lc}two-sum/`, tags: ['Arrays', 'Hash Table'], difficulty: 'Easy', status: 'solved', solvedOn: addDays(today, -9), reviews: [] },
    { id: 'demo-p-1', title: 'LRU Cache', platform: 'LeetCode', url: `${lc}lru-cache/`, tags: ['Design', 'Linked List'], difficulty: 'Medium', status: 'struggled', solvedOn: addDays(today, -7), notes: 'Forgot to move the node to the front on get().', reviews: reviews('lru', 7) },
    { id: 'demo-p-2', title: 'Number of Islands', platform: 'LeetCode', url: `${lc}number-of-islands/`, tags: ['Graphs', 'BFS/DFS'], difficulty: 'Medium', status: 'solved', solvedOn: addDays(today, -4), reviews: [] },
    { id: 'demo-p-3', title: 'Trapping Rain Water', platform: 'LeetCode', url: `${lc}trapping-rain-water/`, tags: ['Two Pointers', 'Stack/Queue'], difficulty: 'Hard', status: 'revisit', solvedOn: addDays(today, -3), notes: 'Redo with two pointers instead of prefix arrays.', reviews: reviews('rain', 3) },
    { id: 'demo-p-4', title: 'Coin Change', platform: 'LeetCode', url: `${lc}coin-change/`, tags: ['DP'], difficulty: 'Medium', status: 'solved', solvedOn: addDays(today, -1), reviews: [] },
  ];
}

function demoTracks(createdOn: ISODate, ago: (days: number) => ISODate): InterestTrack[] {
  // name, colour, [title, xp, days ago it was done]
  const seeds: [string, string, [string, number, number?][]][] = [
    ['Portfolio website', '#A78BFA', [['Sketch the layout', 25, 15], ['Build the landing page', 40, 8], ['Write two project pages', 40, 2], ['Deploy it', 25]]],
    ['Learn guitar', '#FBBF24', [['Open chords', 25, 18], ['First full song', 50, 6], ['Barre chords', 50]]],
    ['Line-following robot', '#22D3EE', [['Order parts', 15, 10], ['Assemble the chassis', 30], ['Tune the PID loop', 60]]],
  ];
  return seeds.map(([name, color, milestones], i) => ({
    id: `demo-track-${i}`, name, color, createdOn,
    milestones: milestones.map(([title, xp, done], j) => ({
      id: `demo-ms-${i}-${j}`, title, xp, ...(done === undefined ? {} : { doneOn: ago(done) }),
    })),
  }));
}
