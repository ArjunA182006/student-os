import type { InterestTrack } from '../types';

export interface TrackProgress {
  done: number;
  total: number;
  percent: number;
  complete: boolean;
}

export function trackProgress(track: InterestTrack): TrackProgress {
  const total = track.milestones.length;
  const done = track.milestones.filter((m) => m.doneOn).length;
  return { done, total, percent: total ? (done / total) * 100 : 0, complete: total > 0 && done === total };
}
