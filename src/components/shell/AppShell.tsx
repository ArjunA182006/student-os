import { Settings } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { StoreBanner } from './StoreBanner';

/** Navigation around every page. Pages only render their content; spacing and max width are set here. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-raised focus:px-4 focus:py-3"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
          <div className="flex h-14 items-center justify-between pl-4 pr-2">
            <span className="font-semibold tracking-tight">Student OS</span>
            <Link
              href="/settings"
              aria-label="Settings"
              className="grid size-11 place-items-center rounded-control text-muted hover:bg-raised hover:text-ink"
            >
              <Settings size={20} aria-hidden />
            </Link>
          </div>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(var(--nav-height)+1.5rem)] pt-4 outline-none md:px-8 md:pb-10 md:pt-8"
        >
          <StoreBanner />
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
