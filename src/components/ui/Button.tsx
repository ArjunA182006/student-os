import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cx } from './cx';
import type { Tone } from './tone';

const SOLID: Record<Tone, string> = {
  INT: 'bg-int text-bg hover:bg-int/85',
  STR: 'bg-str text-bg hover:bg-str/85',
  VIT: 'bg-vit text-bg hover:bg-vit/85',
  CRAFT: 'bg-craft text-bg hover:bg-craft/85',
  neutral: 'bg-ink text-bg hover:bg-ink/85',
  amber: 'bg-amber text-bg hover:bg-amber/85',
  danger: 'bg-danger text-bg hover:bg-danger/85',
};
const VARIANT = {
  secondary: 'border border-line-strong bg-raised text-ink hover:border-muted',
  ghost: 'text-muted hover:bg-raised hover:text-ink',
};
const BASE =
  'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-control font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'ghost';
  /** Colour of the primary variant. */
  tone?: Tone;
  icon?: LucideIcon;
  fullWidth?: boolean;
}

export function Button({
  variant = 'secondary', tone = 'INT', icon: Icon, fullWidth, className, children, type = 'button', ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(BASE, Icon ? 'pe-4 ps-3.5' : 'px-4', 'text-sm', variant === 'primary' ? SOLID[tone] : VARIANT[variant], fullWidth && 'w-full', className)}
      {...rest}
    >
      {Icon && <Icon size={16} aria-hidden />}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children' | 'aria-label'> {
  icon: LucideIcon;
  /** Read by screen readers and shown as the tooltip. */
  label: string;
  variant?: 'secondary' | 'ghost';
}

/** 44 × 44px. */
export function IconButton({
  icon: Icon, label, variant = 'ghost', className, type = 'button', ...rest
}: IconButtonProps) {
  return (
    <button type={type} aria-label={label} title={label} className={cx(BASE, 'min-w-11', VARIANT[variant], className)} {...rest}>
      <Icon size={18} aria-hidden />
    </button>
  );
}
