'use client';

import { useContext, useSyncExternalStore } from 'react';
import { getGame, type GameState } from '../game';
import type { Database, ISODate } from '../types';
import type { Actions } from './actions';
import { StoreContext } from './StoreProvider';
import { INITIAL_STATE, type StoreState } from './store';

function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('Store hooks must be used inside <StoreProvider>.');
  return store;
}

const getServerState = () => INITIAL_STATE;

function useStoreState(): StoreState {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getState, getServerState);
}

/** The usual entry point for a page: `const { ready, db, today, actions } = useStudentOs()`. */
export function useStudentOs(): StoreState & { actions: Actions } {
  const { actions } = useStore();
  return { ...useStoreState(), actions };
}

/** False until saved data has loaded; render a skeleton while false. */
export const useReady = (): boolean => useStoreState().ready;
/** An empty database until ready. */
export const useDb = (): Database => useStoreState().db;
/** Today's local date. Updates at midnight and when the tab regains focus. */
export const useToday = (): ISODate => useStoreState().today;
/** Stable object of bound actions. */
export const useActions = (): Actions => useStore().actions;
/** Load/save problem to show the user (the app shell already does). */
export function useStoreError(): [string | null, () => void] {
  return [useStoreState().error, useStore().dismissError];
}
/** Level, stats, streak, freezes, multiplier, heatmap and radar. */
export function useGame(): GameState {
  const { db, today } = useStoreState();
  return getGame(db, today);
}
