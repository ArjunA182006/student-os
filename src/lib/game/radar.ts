import { addDays } from '../dates';
import { STATS, type ISODate, type Stat, type XpEvent } from '../types';

export const RADAR_DAYS = 30;
/** XP in the window that fills an axis. */
export const RADAR_FULL_XP = 600;

export interface RadarPoint {
  stat: Stat;
  /** 0–100 "current form". */
  value: number;
  recentXp: number;
}

export function computeRadar(events: readonly XpEvent[], today: ISODate): RadarPoint[] {
  const from = addDays(today, 1 - RADAR_DAYS);
  return STATS.map((stat) => {
    const recentXp = events
      .filter((e) => e.stat === stat && e.date >= from && e.date <= today)
      .reduce((s, e) => s + e.xp, 0);
    return { stat, recentXp, value: Math.min(100, (recentXp / RADAR_FULL_XP) * 100) };
  });
}
