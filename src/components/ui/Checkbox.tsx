'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './cx';
import { TONES, type Tone } from './tone';

function Box({ checked, tone }: { checked: boolean; tone: Tone }) {
  return (
    <span
      aria-hidden
      className={cx(
        'grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors',
        checked ? cx(TONES[tone].bg, 'border-transparent text-bg') : 'border-line-strong',
      )}
    >
      {checked && <Check size={16} strokeWidth={2.5} />}
    </span>
  );
}

export interface CheckRowProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  /** Emoji or icon before the label. */
  leading?: ReactNode;
  /** Read-only content at the right, e.g. '+5 XP'. Put buttons next to the row, not in it. */
  trailing?: ReactNode;
  tone?: Tone;
  disabled?: boolean;
  /** Without the border and background, for rows inside a card. */
  plain?: boolean;
  className?: string;
}

/** Full-width row that toggles with one tap anywhere on it. */
export function CheckRow({
  checked, onCheckedChange, label, description, leading, trailing, tone = 'VIT', disabled, plain, className,
}: CheckRowProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cx(
        'flex min-h-12 w-full min-w-0 items-center gap-3 rounded-control px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        plain ? 'hover:bg-raised' : cx('border', checked ? cx(TONES[tone].soft, TONES[tone].border) : 'border-line bg-raised/50 hover:border-line-strong'),
        className,
      )}
    >
      <Box checked={checked} tone={tone} />
      {leading && <span aria-hidden className="shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className={cx('block text-sm font-medium', checked && 'text-muted line-through')}>{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
      {trailing && <span className="tabular shrink-0 text-xs text-muted">{trailing}</span>}
    </button>
  );
}

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
  tone?: Tone;
  disabled?: boolean;
  className?: string;
}

/** Plain checkbox for forms ("Save as favourite"). */
export function Checkbox({ checked, onCheckedChange, label, tone = 'INT', disabled, className }: CheckboxProps) {
  return (
    <label
      className={cx(
        'relative inline-flex min-h-11 items-center gap-3 rounded-lg text-sm has-focus-visible:outline-2 has-focus-visible:outline-int',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer', className,
      )}
    >
      <input
        type="checkbox" checked={checked} disabled={disabled}
        onChange={(e) => onCheckedChange(e.target.checked)} className="absolute opacity-0"
      />
      <Box checked={checked} tone={tone} />
      {label}
    </label>
  );
}
