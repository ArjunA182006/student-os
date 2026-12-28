'use client';

import { createContext, useEffect, useState, type ReactNode } from 'react';
import { msUntilNextMidnight } from '../dates';
import type { StorageAdapter } from '../storage/adapter';
import { LocalStorageAdapter } from '../storage/localStorageAdapter';
import { createStore, type Store } from './store';

export const StoreContext = createContext<Store | null>(null);

/** Swap `adapter` for a cloud-backed one to change where data lives. */
export function StoreProvider({ children, adapter }: { children: ReactNode; adapter?: StorageAdapter }) {
  const [{ store, storage }] = useState(() => {
    const storage = adapter ?? new LocalStorageAdapter();
    return { store: createStore(storage), storage };
  });

  useEffect(() => {
    void store.load();

    let midnight: ReturnType<typeof setTimeout>;
    const armMidnight = () => {
      midnight = setTimeout(() => {
        store.refreshToday();
        armMidnight();
      }, msUntilNextMidnight() + 500);
    };
    armMidnight();

    // Phones suspend timers in the background, so check again whenever the app is looked at.
    const onVisibility = () => {
      if (document.visibilityState === 'visible') store.refreshToday();
      else void store.flush();
    };
    const onFocus = () => store.refreshToday();
    const onLeave = () => void store.flush();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pagehide', onLeave);
    const unsubscribe = storage.subscribe?.(() => void store.reload());

    return () => {
      clearTimeout(midnight);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pagehide', onLeave);
      unsubscribe?.();
      void store.flush();
    };
  }, [store, storage]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
