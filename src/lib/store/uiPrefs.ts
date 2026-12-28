'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Per-device interface preference (not part of the database or backups). */
const KEY = 'student-os:sidebar-collapsed';
const EVENT = 'student-os:ui-prefs';

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function useSidebarCollapsed(): [boolean, () => void] {
  const collapsed = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(KEY) === '1',
    () => false,
  );
  const toggle = useCallback(() => {
    window.localStorage.setItem(KEY, window.localStorage.getItem(KEY) === '1' ? '0' : '1');
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [collapsed, toggle];
}
