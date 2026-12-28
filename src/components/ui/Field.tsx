'use client';

import { ChevronDown } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { cx } from './cx';

interface FieldProps {
  label: string;
  /** Keep the label for screen readers only (dense rows). */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string;
  className?: string;
}

// 16px text: iOS zooms the page when a smaller input gets focus.
const CONTROL =
  'min-h-11 w-full min-w-0 rounded-control border bg-bg px-3 text-base text-ink placeholder:text-faint disabled:opacity-50';
const borderFor = (error?: string) => (error ? 'border-danger' : 'border-line-strong hover:border-muted');

function Field({ id, label, hideLabel, hint, error, className, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm text-muted'}>{label}</label>
      {children}
      {error ? (
        <p id={`${id}-note`} role="alert" className="mt-1 text-sm text-danger">{error}</p>
      ) : (
        hint && <p id={`${id}-note`} className="mt-1 text-sm text-faint">{hint}</p>
      )}
    </div>
  );
}
const noteProps = (id: string, p: FieldProps) => ({
  'aria-describedby': p.error || p.hint ? `${id}-note` : undefined,
  'aria-invalid': p.error ? true : undefined,
});

type Native<T extends 'input' | 'textarea' | 'select', Own> = Omit<ComponentProps<T>, keyof Own | 'id' | 'onChange' | 'defaultValue'> & Own;

/** `onValueChange` receives the string. `type` may be text, date, time, url, search … */
export type InputProps = Native<'input', FieldProps & { value: string; onValueChange: (value: string) => void }>;

export function Input({ label, hideLabel, hint, error, className, value, onValueChange, ...rest }: InputProps) {
  const id = useId();
  const field = { label, hideLabel, hint, error, className };
  return (
    <Field id={id} {...field}>
      <input
        id={id} value={value} onChange={(e) => onValueChange(e.target.value)}
        className={cx(CONTROL, borderFor(error))} {...noteProps(id, field)} {...rest}
      />
    </Field>
  );
}

export type TextareaProps = Native<'textarea', FieldProps & { value: string; onValueChange: (value: string) => void }>;

export function Textarea({ label, hideLabel, hint, error, className, value, onValueChange, rows = 3, ...rest }: TextareaProps) {
  const id = useId();
  const field = { label, hideLabel, hint, error, className };
  return (
    <Field id={id} {...field}>
      <textarea
        id={id} rows={rows} value={value} onChange={(e) => onValueChange(e.target.value)}
        className={cx(CONTROL, 'py-2.5', borderFor(error))} {...noteProps(id, field)} {...rest}
      />
    </Field>
  );
}

export type NumberInputProps = Native<
  'input',
  FieldProps & {
    /** null = empty. */
    value: number | null;
    /** Called while typing for every in-range number, and with null when emptied. */
    onValueChange: (value: number | null) => void;
    min?: number;
    max?: number;
    /** Whole numbers only. */
    integer?: boolean;
    /** Unit shown inside the field, e.g. 'kg' or '/ 30'. */
    suffix?: string;
  }
>;

/** Numeric keypad on phones; out-of-range input is clamped on blur. */
export function NumberInput({
  label, hideLabel, hint, error, className, value, onValueChange, min = 0, max = Infinity, integer, suffix, onBlur, ...rest
}: NumberInputProps) {
  const id = useId();
  const field = { label, hideLabel, hint, error, className };
  // The raw text while editing, so "7." and an empty field survive re-renders.
  const [draft, setDraft] = useState<string | null>(null);

  const parse = (text: string): number | null => {
    const n = Number(text.replace(',', '.'));
    return text.trim() === '' || !Number.isFinite(n) ? null : integer ? Math.round(n) : n;
  };

  return (
    <Field id={id} {...field}>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={min < 0 ? 'text' : integer ? 'numeric' : 'decimal'}
          autoComplete="off"
          value={draft ?? (value === null ? '' : String(value))}
          onChange={(e) => {
            const text = e.target.value;
            if (!/^-?\d*[.,]?\d*$/.test(text)) return;
            setDraft(text);
            const n = parse(text);
            if (n === null) {
              if (text.trim() === '') onValueChange(null);
            } else if (n >= min && n <= max) onValueChange(n);
          }}
          onBlur={(e) => {
            const n = draft === null ? null : parse(draft);
            if (n !== null) {
              const clamped = Math.min(max, Math.max(min, n));
              if (clamped !== value) onValueChange(clamped);
            }
            setDraft(null);
            onBlur?.(e);
          }}
          className={cx(CONTROL, 'tabular', borderFor(error))}
          style={suffix ? { paddingRight: `${suffix.length * 0.6 + 1.25}rem` } : undefined}
          {...noteProps(id, field)}
          {...rest}
        />
        {suffix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-faint">{suffix}</span>
        )}
      </div>
    </Field>
  );
}

export type SelectProps<T extends string> = Native<
  'select',
  FieldProps & {
    value: T;
    onValueChange: (value: T) => void;
    options: readonly { value: T; label: string }[];
  }
>;

export function Select<T extends string>({
  label, hideLabel, hint, error, className, value, onValueChange, options, ...rest
}: SelectProps<T>) {
  const id = useId();
  const field = { label, hideLabel, hint, error, className };
  return (
    <Field id={id} {...field}>
      <div className="relative">
        <select
          id={id} value={value} onChange={(e) => onValueChange(e.target.value as T)}
          className={cx(CONTROL, 'appearance-none truncate pe-9!', borderFor(error))} {...noteProps(id, field)} {...rest}
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute inset-y-0 right-3 my-auto text-muted" />
      </div>
    </Field>
  );
}

export interface SegmentedProps<T extends string> {
  label: string;
  hideLabel?: boolean;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  className?: string;
}

/** Two to four short choices side by side (AM/PM, Easy/Medium/Hard). */
export function Segmented<T extends string>({ label, hideLabel, value, onValueChange, options, className }: SegmentedProps<T>) {
  const name = useId();
  return (
    <fieldset className={cx('min-w-0', className)}>
      <legend className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm text-muted'}>{label}</legend>
      <div className="flex gap-1 rounded-group border border-line-strong bg-bg p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={cx(
              'relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-control px-3 text-center text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-int',
              o.value === value ? 'bg-raised text-ink' : 'text-muted hover:text-ink',
            )}
          >
            <input
              type="radio" name={name} value={o.value} checked={o.value === value}
              onChange={() => onValueChange(o.value)} className="absolute opacity-0"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
