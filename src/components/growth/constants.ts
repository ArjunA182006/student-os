import { TONES, type Tone } from '@/components/ui';
import type { Difficulty, DsaProblem, ProblemStatus, Review } from '@/lib/types';

export const DIFFICULTIES: readonly Difficulty[] = ['Easy', 'Medium', 'Hard'];
export const DIFFICULTY_TONE: Record<Difficulty, Tone> = { Easy: 'VIT', Medium: 'amber', Hard: 'danger' };

export const STATUSES: readonly ProblemStatus[] = ['solved', 'struggled', 'revisit'];
export const STATUS_LABEL: Record<ProblemStatus, string> = {
  solved: 'Solved', struggled: 'Struggled', revisit: 'Revisit',
};
export const STATUS_TONE: Record<ProblemStatus, Tone> = { solved: 'neutral', struggled: 'STR', revisit: 'INT' };

export const OTHER_PLATFORM = 'Other';
export const PLATFORMS: readonly string[] = [
  'LeetCode', 'Codeforces', 'CodeChef', 'GeeksforGeeks', 'AtCoder', OTHER_PLATFORM,
];

export const COMMON_TAGS: readonly string[] = [
  'Arrays', 'Strings', 'DP', 'Graphs', 'Trees', 'Greedy', 'Binary Search', 'Two Pointers', 'Stack/Queue', 'Heap',
  'Backtracking', 'Math',
];

/** Stored on the track as a plain CSS colour. */
export const TRACK_COLORS: readonly { name: string; value: string }[] = [
  { name: 'Violet', value: TONES.CRAFT.hex },
  { name: 'Cyan', value: TONES.INT.hex },
  { name: 'Green', value: TONES.VIT.hex },
  { name: 'Amber', value: TONES.amber.hex },
  { name: 'Rose', value: TONES.STR.hex },
  { name: 'Blue', value: '#60A5FA' },
];

/** Reviews are always scheduled in pairs, so the last two are the current schedule. */
export function reviewPass(problem: DsaProblem, review: Review): '1st' | '2nd' {
  const position = problem.reviews.indexOf(review) - Math.max(0, problem.reviews.length - 2);
  return position >= 1 ? '2nd' : '1st';
}

/** Adds https:// to a pasted 'leetcode.com/…'. The result still has to pass `safeUrl`. */
export function withProtocol(input: string): string {
  const url = input.trim();
  return url && !/^[a-z][a-z\d+.-]*:/i.test(url) ? `https://${url}` : url;
}
