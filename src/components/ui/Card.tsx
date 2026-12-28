import type { ComponentProps } from 'react';
import { cx } from './cx';
import { TONES, type Tone } from './tone';

export interface CardProps extends ComponentProps<'section'> {
  /** Tints the edge. */
  tone?: Tone;
  /** 'none' for lists that run edge to edge. */
  padding?: 'none' | 'sm' | 'md';
}

const PADDING = { none: '', sm: 'p-3', md: 'p-4 sm:p-5' };

export function Card({ tone, padding = 'md', className, ...rest }: CardProps) {
  return (
    <section
      className={cx('min-w-0 bg-card', padding === 'sm' ? 'rounded-panel' : 'rounded-card', tone ? cx('border border-transparent ring-1', TONES[tone].ring) : 'surface', PADDING[padding], className)}
      {...rest}
    />
  );
}
