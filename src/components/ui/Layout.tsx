import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './cx';
import { TONES, type Tone } from './tone';

export interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  /** Buttons at the right. */
  actions?: ReactNode;
}

/** The page's <h1>. One per page. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export interface SectionHeaderProps {
  title: string;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  action?: ReactNode;
  className?: string;
}

/** An <h2> for a card or page section. */
export function SectionHeader({ title, subtitle, icon: Icon, tone = 'neutral', action, className }: SectionHeaderProps) {
  return (
    <div className={cx('mb-3 flex items-center gap-2.5', className)}>
      {Icon && <Icon size={18} aria-hidden className={cx('shrink-0', TONES[tone].text)} />}
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-semibold">{title}</h2>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cx('flex flex-col items-center px-4 py-8 text-center', className)}>
      {Icon && <Icon size={28} aria-hidden className="mb-3 text-faint" />}
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Pulsing placeholder; size it with classes, e.g. `h-24 w-full`. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-card bg-card', className)} />;
}

/** What a page shows until the store is ready. */
export function PageSkeleton({ title }: { title: string }) {
  return (
    <div className="space-y-4" aria-busy="true">
      <PageHeader title={title} />
      <p className="sr-only" role="status">Loading…</p>
      <Skeleton className="h-28" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
      </div>
    </div>
  );
}
