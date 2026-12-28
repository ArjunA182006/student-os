import { Flame, Snowflake, Star, Zap } from 'lucide-react';
import { Card, ProgressBar, StatChip } from '@/components/ui';
import { MAX_FREEZES, type GameState } from '@/lib/store';

export function PlayerHeader({ name, game }: { name: string; game: GameState }) {
  const { level, streak, freezes, multiplier, xpToday } = game;
  const boosted = multiplier > 1;
  return (
    <Card>
      <div className="flex items-center gap-4">
        <div className="grid size-16 shrink-0 place-items-center content-center rounded-control border border-transparent ring-1 ring-int/40 bg-linear-to-br from-int/20 to-craft/20">
          <span className="text-xs text-muted">Level</span>
          <span className="tabular text-2xl font-bold leading-7">{level.level}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold">{name}</h2>
          <ProgressBar
            className="mt-1.5"
            value={level.intoLevel} max={level.levelSize}
            label={`Level ${level.level} progress`}
            valueText={`${level.intoLevel} of ${level.levelSize} XP`}
          />
          <p aria-hidden className="tabular mt-1.5 flex flex-wrap justify-between gap-x-3 text-xs text-muted">
            <span>{level.intoLevel} / {level.levelSize} XP</span>
            <span>{level.toNext} to level {level.level + 1}</span>
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <StatChip
          icon={Flame} tone="amber" label="Streak" value={`${streak.days} ${streak.days === 1 ? 'day' : 'days'}`}
          hint={streak.todayComplete ? 'Today counted' : 'Today open'}
        />
        <StatChip icon={Snowflake} tone="INT" label="Freezes" value={freezes} hint={`Hold up to ${MAX_FREEZES}`} />
        <StatChip
          icon={Zap} tone={boosted ? 'VIT' : 'neutral'} label="Multiplier" value={`${multiplier.toFixed(1)}x`}
          hint={boosted ? 'Boost active' : 'Finish basics'}
          className={boosted ? 'ring-1! ring-vit/60' : undefined}
        />
        <StatChip icon={Star} tone="CRAFT" label="Today" value={`${xpToday} XP`} hint="Earned so far" />
      </div>
    </Card>
  );
}
