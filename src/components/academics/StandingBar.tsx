import { cx } from '@/components/ui';
import { fmt, fmtUp } from './helpers';

interface StandingBarProps {
  /** Course points already earned. */
  locked: number;
  /** Weight not written yet. */
  remaining: number;
  /** Points still needed for the planned grade (solver only). */
  needed?: number;
}

function Key({ className, children }: { className: string; children: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden className={cx('size-2.5 rounded-sm', className)} />
      {children}
    </li>
  );
}

/** The course's 100 points: earned, (needed), still open, and lost. */
export function StandingBar({ locked, remaining, needed }: StandingBarProps) {
  const lost = Math.max(0, 100 - locked - remaining);
  const need = needed ?? 0;
  const segments = [
    { width: locked, className: 'bg-int' },
    { width: need, className: 'bg-amber' },
    { width: remaining - need, className: 'bg-int/25' },
  ];
  return (
    <div>
      <div aria-hidden className="flex h-2.5 overflow-hidden rounded-full bg-raised">
        {segments.map((s, i) => (
          <div key={i} className={cx('h-full transition-[width] duration-300', s.className)} style={{ width: `${s.width}%` }} />
        ))}
      </div>
      <ul className="tabular mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <Key className="bg-int">{`${fmt(locked)}% locked in`}</Key>
        {need > 0 && <Key className="bg-amber">{`${fmtUp(need)}% needed`}</Key>}
        <Key className="bg-int/25">{`${fmt(remaining)}% still to write`}</Key>
        {lost >= 0.05 && <Key className="border border-line-strong bg-raised">{`${fmt(lost)}% lost`}</Key>}
      </ul>
    </div>
  );
}
