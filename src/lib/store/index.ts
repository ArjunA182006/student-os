/** One import for screens: hooks, actions, selectors and helpers. Types live in '@/lib/types'. */
export { useActions, useDb, useGame, useReady, useStoreError, useStudentOs, useToday } from './hooks';
export { DEFAULT_COMPONENTS } from './actions';
export type { ActionName, ActionPayload, Actions, ComponentInput } from './actions';

export * from '../academics/grading';
export * from '../academics/selectors';
export * from '../academics/solver';
export * from '../dsa/spacedRepetition';
export * from '../fitness/selectors';
export * from '../interests/selectors';
export * from '../nutrition/targets';
export * from '../game/habits';
export * from '../game/heatmap';
export * from '../game/radar';
export * from '../game/streak';
export * from '../game/xp';
export { getGame } from '../game';
export type { GameState } from '../game';
export * from '../dates';
export { newId } from '../ids';
export { backupFilename, downloadBackup, exportJson, importJson } from '../storage/backup';
export { DB_VERSION, DEFAULT_PLAYER_NAME, hasUserData } from '../storage/schema';
export type { ParseResult } from '../storage/schema';
