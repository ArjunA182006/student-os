'use client';

import type { LucideIcon } from 'lucide-react';
import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  /** Small number after the label, e.g. reviews due. Hidden when 0. */
  count?: number;
}

export interface TabsProps<T extends string> {
  /** Unique on the page; ties the tabs to their <TabPanel>s. */
  id: string;
  label: string;
  tabs: readonly TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
  className?: string;
}

/** Arrow keys, Home and End move between tabs. Scrolls sideways when there are many. */
export function Tabs<T extends string>({ id, label, tabs, value, onValueChange, className }: TabsProps<T>) {
  const list = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === value);
    const last = tabs.length - 1;
    const next =
      e.key === 'ArrowRight' ? (i === last ? 0 : i + 1)
      : e.key === 'ArrowLeft' ? (i <= 0 ? last : i - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    onValueChange(tabs[next].id);
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  };

  return (
    <div
      ref={list}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cx('no-scrollbar flex gap-1 overflow-x-auto overscroll-x-contain surface rounded-group bg-card p-1', className)}
    >
      {tabs.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${id}-tab-${t.id}`}
            aria-selected={selected}
            aria-controls={selected ? `${id}-panel-${t.id}` : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(t.id)}
            className={cx(
              'flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-medium transition-colors focus-visible:-outline-offset-2',
              t.icon ? 'pe-3 ps-2.5' : 'px-3',
              selected ? 'bg-raised text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {t.icon && <t.icon size={16} aria-hidden />}
            {t.label}
            {!!t.count && <span className="tabular rounded-full bg-amber/15 px-1.5 text-xs text-amber">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export interface TabPanelProps {
  /** The same `id` as the <Tabs>. */
  tabsId: string;
  tab: string;
  /** The selected tab. Other panels render nothing. */
  value: string;
  children: ReactNode;
  className?: string;
}

export function TabPanel({ tabsId, tab, value, children, className }: TabPanelProps) {
  if (tab !== value) return null;
  return (
    <div role="tabpanel" id={`${tabsId}-panel-${tab}`} aria-labelledby={`${tabsId}-tab-${tab}`} className={className}>
      {children}
    </div>
  );
}
