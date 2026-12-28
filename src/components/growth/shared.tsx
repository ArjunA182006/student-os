import { ExternalLink, Zap } from 'lucide-react';
import { Badge, Button, cx } from '@/components/ui';
import { safeUrl } from '@/lib/store';
import type { DsaProblem } from '@/lib/types';

/** The problem title, linked when it has a valid web address. */
export function ProblemTitle({ problem }: { problem: DsaProblem }) {
  const href = safeUrl(problem.url);
  if (!href) return <p className="flex min-h-11 min-w-0 items-center font-medium wrap-anywhere">{problem.title}</p>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 min-w-0 items-center gap-1.5 font-medium underline-offset-4 hover:text-int hover:underline"
    >
      <span className="min-w-0 wrap-anywhere">{problem.title}</span>
      <ExternalLink size={14} aria-hidden className="shrink-0 text-muted" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** XP on this page is shown before the daily multiplier; this says when one applies. */
export function MultiplierBadge({ multiplier }: { multiplier: number }) {
  return multiplier > 1 ? <Badge tone="amber" icon={Zap}>{multiplier}× XP today</Badge> : null;
}

export interface ChipProps {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  /** Accessible name when the content alone is unclear. */
  label?: string;
}

export function Chip({ selected, onClick, children, label }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors',
        selected ? 'border-int/40 bg-int/12 text-int' : 'border-line-strong text-muted hover:border-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

/** Cancel + submit for a modal whose form has the given id. */
export function FormFooter({ formId, onCancel, submitLabel, tone }: {
  formId: string; onCancel: () => void; submitLabel: string; tone: 'INT' | 'CRAFT';
}) {
  return (
    <>
      <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      <Button variant="primary" tone={tone} type="submit" form={formId}>{submitLabel}</Button>
    </>
  );
}
