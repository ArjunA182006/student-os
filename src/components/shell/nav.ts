import { Dumbbell, GraduationCap, HeartPulse, House, Settings, Sprout, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Icon colour when active. */
  active: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Home', icon: House, active: 'text-ink' },
  { href: '/basics', label: 'Basics', icon: HeartPulse, active: 'text-vit' },
  { href: '/academics', label: 'Academics', icon: GraduationCap, active: 'text-int' },
  { href: '/fitness', label: 'Fitness', icon: Dumbbell, active: 'text-str' },
  { href: '/growth', label: 'Growth', icon: Sprout, active: 'text-craft' },
];
export const SETTINGS_ITEM: NavItem = { href: '/settings', label: 'Settings', icon: Settings, active: 'text-ink' };

/** Outline by default, filled when active. Tinted, so the line work inside the icon still reads. */
export const NAV_ICON_ACTIVE = 'fill-current/25';

export const isActive = (href: string, pathname: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
