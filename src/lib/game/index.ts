import { STATS, type Database, type ISODate, type Stat, type XpEvent } from '../types';
import { computeHeatmap, type HeatmapCell } from './heatmap';
import { computeRadar, type RadarPoint } from './radar';
import { computeStreak, type StreakInfo } from './streak';
import { computeXpEvents, levelFromXp, multiplierFor, statTotals, type LevelInfo } from './xp';

export interface GameState {
  events: XpEvent[];
  /** Overall level across all stats. */
  level: LevelInfo;
  stats: Record<Stat, LevelInfo>;
  xpToday: number;
  streak: StreakInfo;
  freezes: number;
  /** Today's multiplier: 1 or 1.5. */
  multiplier: number;
  heatmap: HeatmapCell[];
  radar: RadarPoint[];
}

function computeGame(db: Database, today: ISODate): GameState {
  const events = computeXpEvents(db, today);
  const totals = statTotals(events);
  const stats = Object.fromEntries(STATS.map((s) => [s, levelFromXp(totals[s])])) as Record<Stat, LevelInfo>;
  return {
    events,
    level: levelFromXp(STATS.reduce((sum, s) => sum + totals[s], 0)),
    stats,
    xpToday: events.reduce((sum, e) => sum + (e.date === today ? e.xp : 0), 0),
    streak: computeStreak(db, today),
    freezes: db.freezes.balance,
    multiplier: multiplierFor(db, today),
    heatmap: computeHeatmap(db, today),
    radar: computeRadar(events, today),
  };
}

const cache = new WeakMap<Database, { today: ISODate; value: GameState }>();

/** All derived game state. Cached per database object, so any number of components can ask. */
export function getGame(db: Database, today: ISODate): GameState {
  const hit = cache.get(db);
  if (hit?.today === today) return hit.value;
  const value = computeGame(db, today);
  cache.set(db, { today, value });
  return value;
}
