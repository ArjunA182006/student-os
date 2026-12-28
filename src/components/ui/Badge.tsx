import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './cx';
import { TONES, type Tone } from './tone';

export interface BadgeProps {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}

/** Small non-interactive label. */
export function Badge({ tone = 'neutral', icon: Icon, children, className }: BadgeProps) {
  const t = TONES[tone];
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full py-0.5 text-xs font-medium', Icon ? 'pe-2 ps-1.5' : 'px-2', t.soft, t.text, className)}>
      {/* Lighter than the 2px default: detailed icons fill in at this size. */}
      {Icon && <Icon size={14} strokeWidth={1.5} aria-hidden />}
      {children}
    </span>
  );
}

export interface StatChipProps {
  label: string;
  value: ReactNode;
  tone?: Tone;
  icon?: LucideIcon;
  hint?: string;
  className?: string;
}

/** Labelled number, e.g. 'INT · Lv 4' or 'Streak · 9 days'. */
export function StatChip({ label, value, tone = 'neutral', icon: Icon, hint, className }: StatChipProps) {
  const t = TONES[tone];
  return (
    <div className={cx('flex min-w-0 items-center gap-2.5 surface rounded-control bg-card px-3 py-2', className)}>
      {Icon && (
        <span className={cx('grid size-8 shrink-0 place-items-center rounded-md', t.soft, t.text)}>
          <Icon size={16} aria-hidden />
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-xs text-muted">{label}</p>
        <p className="tabular truncate text-sm font-semibold">{value}</p>
        {hint && <p className="truncate text-xs text-faint">{hint}</p>}
      </div>
    </div>
  );
}
