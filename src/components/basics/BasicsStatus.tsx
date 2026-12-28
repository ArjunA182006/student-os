import { PartyPopper, Zap } from 'lucide-react';
import { Badge, ProgressBar } from '@/components/ui';
import { FULL_DAY_MULTIPLIER, type DayProgress } from '@/lib/store';

/** Today's "4/6" progress and what finishing the list does. */
export function BasicsStatus({ progress }: { progress: DayProgress }) {
  const { done, total, complete } = progress;
  const left = total - done;
  return (
    <div>
      <ProgressBar value={done} max={total} tone="VIT" label="Basics done today" valueText={`${done}/${total}`} showLabel />
      <div role="status" className="mt-3">
        {complete ? (
          <div
            key="active"
            className="flex items-center gap-3 rounded-control border border-transparent ring-1 ring-vit/40 bg-linear-to-r from-vit/20 to-int/10 px-3 py-2.5 transition duration-500 starting:scale-95 starting:opacity-0"
          >
            <PartyPopper size={22} aria-hidden className="shrink-0 text-vit" />
            <p className="min-w-0 flex-1 text-sm">
              <span className="block font-semibold text-vit">All basics done!</span>
              <span className="text-muted">Everything else you do today earns {FULL_DAY_MULTIPLIER}x XP.</span>
            </p>
            <Badge tone="VIT" icon={Zap}>{FULL_DAY_MULTIPLIER}x on</Badge>
          </div>
        ) : (
          <p key="pending" className="flex items-center gap-2 text-sm text-muted">
            <Zap size={16} strokeWidth={1.5} aria-hidden className="shrink-0 text-amber" />
            <span>
              <strong className="font-medium text-ink">{left} more</strong> to switch on {FULL_DAY_MULTIPLIER}x XP for today.
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
