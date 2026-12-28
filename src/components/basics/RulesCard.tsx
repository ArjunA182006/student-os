import { Flame, HeartPulse, Info, Zap } from 'lucide-react';
import { Card, SectionHeader } from '@/components/ui';
import { FREEZES_PER_MONTH, FULL_DAY_MULTIPLIER, MAX_FREEZES, XP } from '@/lib/store';

export function RulesCard() {
  return (
    <Card>
      <SectionHeader icon={Info} title="How basics pay off" />
      <ul className="space-y-3 text-sm text-muted">
        <li className="flex gap-3">
          <HeartPulse size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-vit" />
          <span>Each one you tick gives <strong className="font-medium text-ink">+{XP.habit} VIT XP</strong>, plus {XP.allHabits} more for finishing the list.</span>
        </li>
        <li className="flex gap-3">
          <Zap size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-amber" />
          <span>Finishing all of them turns on <strong className="font-medium text-ink">{FULL_DAY_MULTIPLIER}x XP</strong> for everything outside VIT that day, including what you already logged.</span>
        </li>
        <li className="flex gap-3">
          <Flame size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-amber" />
          <span>A full day keeps your streak alive. If you miss one, a streak freeze covers it. You get {FREEZES_PER_MONTH} a month and can hold {MAX_FREEZES}.</span>
        </li>
      </ul>
    </Card>
  );
}
