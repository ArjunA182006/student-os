'use client';

import { TriangleAlert, X } from 'lucide-react';
import { IconButton } from '@/components/ui/Button';
import { useStoreError } from '@/lib/store';

/** Tells the user when data could not be loaded or saved. */
export function StoreBanner() {
  const [error, dismiss] = useStoreError();
  if (!error) return null;
  return (
    <div role="alert" className="mb-4 flex items-center gap-3 rounded-group border border-transparent bg-danger/12 py-1 pl-4 pr-1 ring-1 ring-danger/40 text-sm">
      <TriangleAlert size={16} strokeWidth={1.5} aria-hidden className="shrink-0 text-danger" />
      <p className="min-w-0 flex-1 py-2">{error}</p>
      <IconButton icon={X} label="Dismiss" onClick={dismiss} />
    </div>
  );
}
