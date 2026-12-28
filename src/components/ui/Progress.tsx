import type { ReactNode } from 'react';
import { cx } from './cx';
import { TONES, type Tone } from './tone';

const percentOf = (value: number, max: number) => (max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0);

export interface ProgressBarProps {
  value: number;
  max?: number;
  /** Accessible name; shown above the bar when `showLabel` is set. */
  label: string;
  tone?: Tone;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  /** Text at the right of the label, e.g. '42 / 100 XP'. Also read by screen readers. */
  valueText?: string;
  className?: string;
}

export function ProgressBar({
  value, max = 100, label, tone = 'INT', size = 'md', showLabel, valueText, className,
}: ProgressBarProps) {
  const percent = percentOf(value, max);
  return (
    <div className={className}>
      {showLabel && (
        <div className="mb-1.5 flex justify-between gap-3 text-sm">
          <span className="min-w-0 truncate text-muted">{label}</span>
          {valueText && <span className="tabular shrink-0">{valueText}</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        aria-valuetext={valueText}
        className={cx('overflow-hidden rounded-full bg-raised', size === 'sm' ? 'h-1.5' : 'h-2.5')}
      >
        <div className={cx('h-full rounded-full transition-[width] duration-300', TONES[tone].bg)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export interface ProgressRingProps {
  value: number;
  max?: number;
  label: string;
  tone?: Tone;
  /** Diameter in px. */
  size?: number;
  stroke?: number;
  valueText?: string;
  /** Centre content. */
  children?: ReactNode;
  className?: string;
}

/** Used for the calorie ring on Home and Fitness. */
export function ProgressRing({
  value, max = 100, label, tone = 'STR', size = 120, stroke = 10, valueText, children, className,
}: ProgressRingProps) {
  const percent = percentOf(value, max);
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={valueText}
      className={cx('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-raised" />
        {percent > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
            stroke={TONES[tone].hex} strokeDasharray={length} strokeDashoffset={length * (1 - percent / 100)}
            className="transition-[stroke-dashoffset] duration-300"
          />
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}
