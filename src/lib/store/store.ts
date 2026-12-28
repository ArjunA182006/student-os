import { rolloverFreezes } from '../game/streak';
import type { StorageAdapter } from '../storage/adapter';
import { emptyDb } from '../storage/schema';
import { createDemoDb } from '../seed/demoData';
import type { Database, ISODate } from '../types';
import {
  REPLACING_ACTIONS,
  actionFns,
  defaultContext,
  type ActionContext,
  type ActionName,
  type Actions,
} from './actions';

export interface StoreState {
  /** False on the server and until saved data has loaded. Render a skeleton while false. */
  ready: boolean;
  db: Database;
  today: ISODate;
  /** Set when saved data could not be read or the last save failed. */
  error: string | null;
}

const EPOCH = '1970-01-01';
/** Used for the server render and the first client render, so both always match. */
export const INITIAL_STATE: StoreState = { ready: false, db: emptyDb(EPOCH), today: EPOCH, error: null };

const SAVE_DELAY_MS = 250;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export interface Store {
  getState(): StoreState;
  subscribe(listener: () => void): () => void;
  actions: Actions;
  load(): Promise<void>;
  /** Re-reads the clock; on a new day settles streak freezes. */
  refreshToday(): void;
  /** Writes any pending change now. */
  flush(): Promise<void>;
  /** Picks up changes made in another tab. */
  reload(): Promise<void>;
  dismissError(): void;
}

export function createStore(adapter: StorageAdapter, context: () => ActionContext = defaultContext): Store {
  let state = INITIAL_STATE;
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let loading: Promise<void> | null = null;
  let saveFailed = false;

  const setState = (patch: Partial<StoreState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };

  async function flush() {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    try {
      await adapter.save(state.db);
      if (saveFailed) setState({ error: null });
      saveFailed = false;
    } catch (e) {
      saveFailed = true;
      setState({ error: `Your latest changes could not be saved: ${message(e)}` });
    }
  }
  function scheduleSave() {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => void flush(), SAVE_DELAY_MS);
  }
  function commit(db: Database, today = state.today) {
    if (db === state.db && today === state.today) return;
    const dbChanged = db !== state.db;
    setState({ db, today });
    if (dbChanged) scheduleSave();
  }

  async function doLoad() {
    const { today } = context();
    let db: Database;
    let error: string | null = null;
    let saved: Database | null = null;
    try {
      saved = await adapter.load();
      db = saved ?? createDemoDb(today);
    } catch (e) {
      error = `Your saved data could not be read, so the app started empty. A copy of the old data was kept. (${message(e)})`;
      db = emptyDb(today);
    }
    const settled = rolloverFreezes(db, today);
    setState({ ready: true, db: settled, today, error });
    // After a read error nothing is written until the user changes something.
    if (!error && settled !== saved) scheduleSave();
  }

  const dispatch = (name: ActionName, payload: unknown) => {
    if (!state.ready) return;
    const ctx = context();
    // Settle a midnight that passed since the last tick before applying the change.
    const current = ctx.today === state.today ? state.db : rolloverFreezes(state.db, ctx.today);
    const fn = actionFns[name] as (db: Database, payload: unknown, ctx: ActionContext) => Database;
    let next = fn(current, payload, ctx);
    if (REPLACING_ACTIONS.has(name)) next = rolloverFreezes(next, ctx.today);
    else if (next !== current && !next.meta.touched) next = { ...next, meta: { ...next.meta, touched: true } };
    commit(next, ctx.today);
  };

  const actions = Object.fromEntries(
    (Object.keys(actionFns) as ActionName[]).map((name) => [name, (payload?: unknown) => dispatch(name, payload)]),
  ) as unknown as Actions;

  return {
    actions,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load: () => (loading ??= doLoad()),
    refreshToday() {
      if (!state.ready) return;
      const { today } = context();
      if (today !== state.today) commit(rolloverFreezes(state.db, today), today);
    },
    flush,
    dismissError: () => setState({ error: null }),
    async reload() {
      if (!state.ready) return;
      try {
        const db = await adapter.load();
        if (!db) return;
        if (timer !== null) clearTimeout(timer);
        timer = null;
        setState({ db });
      } catch {
        // Keep what is in memory; the next save replaces the unreadable copy.
      }
    },
  };
}
