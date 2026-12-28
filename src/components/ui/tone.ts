import { BookOpen, Dumbbell, HeartPulse, Sparkles, type LucideIcon } from 'lucide-react';
import type { Stat } from '@/lib/types';

/** A stat colour, or a general-purpose one. */
export type Tone = Stat | 'neutral' | 'amber' | 'danger';

interface ToneClasses {
  text: string;
  /** Solid fill. */
  bg: string;
  /** Tinted background for chips and selected rows. */
  soft: string;
  /** For controls and selected states. */
  border: string;
  /** The same colour as a ring, for static surfaces. Use with `border border-transparent ring-1`. */
  ring: string;
  /** For charts and SVG. */
  hex: string;
}

// Full class names, because Tailwind only generates classes it can find in the source.
export const TONES: Record<Tone, ToneClasses> = {
  INT: { text: 'text-int', bg: 'bg-int', soft: 'bg-int/12', border: 'border-int/40', ring: 'ring-int/40', hex: '#22D3EE' },
  STR: { text: 'text-str', bg: 'bg-str', soft: 'bg-str/12', border: 'border-str/40', ring: 'ring-str/40', hex: '#FB7185' },
  VIT: { text: 'text-vit', bg: 'bg-vit', soft: 'bg-vit/12', border: 'border-vit/40', ring: 'ring-vit/40', hex: '#34D399' },
  CRAFT: { text: 'text-craft', bg: 'bg-craft', soft: 'bg-craft/12', border: 'border-craft/40', ring: 'ring-craft/40', hex: '#A78BFA' },
  neutral: { text: 'text-ink', bg: 'bg-ink', soft: 'bg-raised', border: 'border-line-strong', ring: 'ring-line-strong', hex: '#E8EBF4' },
  amber: { text: 'text-amber', bg: 'bg-amber', soft: 'bg-amber/12', border: 'border-amber/40', ring: 'ring-amber/40', hex: '#FBBF24' },
  danger: { text: 'text-danger', bg: 'bg-danger', soft: 'bg-danger/12', border: 'border-danger/40', ring: 'ring-danger/40', hex: '#F87171' },
};

export const STAT_META: Record<Stat, { name: string; icon: LucideIcon }> = {
  INT: { name: 'Intellect', icon: BookOpen },
  STR: { name: 'Strength', icon: Dumbbell },
  VIT: { name: 'Vitality', icon: HeartPulse },
  CRAFT: { name: 'Craft', icon: Sparkles },
};

/** Shared Recharts styling: spread the objects onto the matching components. */
export const CHART = {
  grid: { stroke: '#1F2533', strokeDasharray: '3 3', vertical: false },
  axis: { stroke: '#39425A', tick: { fill: '#A0A8BD', fontSize: 12 }, tickLine: false, axisLine: false },
  tooltip: {
    contentStyle: { background: '#1A1F2D', border: '1px solid transparent', boxShadow: 'var(--shadow-border-hover)', borderRadius: 'var(--radius-control)', fontSize: 13 },
    labelStyle: { color: '#A0A8BD' },
    itemStyle: { color: '#E8EBF4' },
    cursor: { fill: '#FFFFFF0A', stroke: '#39425A' },
  },
} as const;
