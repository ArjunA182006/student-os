'use client';

import { useSearchParams } from 'next/navigation';

/**
 * The selected tab, kept in `?tab=` so screens can link straight to one and a reload stays put.
 * Needs a <Suspense> boundary above it, because the pages are prerendered without a query string.
 */
export function useTabParam<T extends string>(ids: readonly T[], fallback: T): [T, (tab: T) => void] {
  const param = useSearchParams().get('tab');
  const tab = ids.find((id) => id === param) ?? fallback;
  const setTab = (next: T) => {
    const url = new URL(window.location.href);
    if (next === fallback) url.searchParams.delete('tab');
    else url.searchParams.set('tab', next);
    window.history.replaceState(null, '', url);
  };
  return [tab, setTab];
}
