'use client';

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/components/ui/cx';
import { useSidebarCollapsed } from '@/lib/store/uiPrefs';
import { NAV_ICON_ACTIVE, NAV_ITEMS, SETTINGS_ITEM, isActive, type NavItem } from './nav';

/** Desktop navigation (md and up). */
export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, toggle] = useSidebarCollapsed();
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;

  const row = 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors';
  const link = (item: NavItem) => {
    const active = isActive(item.href, pathname);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          title={collapsed ? item.label : undefined}
          className={cx(row, active ? 'bg-raised text-ink' : 'text-muted hover:bg-raised/60 hover:text-ink')}
        >
          <item.icon size={20} aria-hidden className={cx('shrink-0', active && cx(item.active, NAV_ICON_ACTIVE))} />
          <span className={collapsed ? 'sr-only' : undefined}>{item.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <aside
      className={cx(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-card/40 p-3 transition-[width] md:flex',
        collapsed ? 'w-[4.75rem]' : 'w-60',
      )}
    >
      <p className={cx('px-3 py-3 font-semibold tracking-tight', collapsed && 'text-center')} aria-label="Student OS">
        {collapsed ? 'OS' : 'Student OS'}
      </p>
      <nav aria-label="Main" className="flex flex-1 flex-col justify-between">
        <ul className="space-y-1">{NAV_ITEMS.map(link)}</ul>
        <ul className="space-y-1">{link(SETTINGS_ITEM)}</ul>
      </nav>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : undefined}
        className={cx(row, 'mt-1 text-muted hover:bg-raised/60 hover:text-ink')}
      >
        <Toggle size={20} aria-hidden className="shrink-0" />
        {!collapsed && 'Collapse'}
      </button>
    </aside>
  );
}
