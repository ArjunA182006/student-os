'use client';

import { ActionQueue } from '@/components/home/ActionQueue';
import { BasicsCard } from '@/components/home/BasicsCard';
import { CalorieCard } from '@/components/home/CalorieCard';
import { HeatmapCard } from '@/components/home/HeatmapCard';
import { PlayerHeader } from '@/components/home/PlayerHeader';
import { StatRadar } from '@/components/home/StatRadar';
import { PageHeader, PageSkeleton } from '@/components/ui';
import { formatDate, useGame, useStudentOs } from '@/lib/store';

export default function HomePage() {
  const { ready, db, today, actions } = useStudentOs();
  const game = useGame();
  if (!ready) return <PageSkeleton title="Command Centre" />;

  return (
    <div className="space-y-4">
      <PageHeader title="Command Centre" subtitle={formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })} />
      <PlayerHeader name={db.settings.playerName} game={game} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <BasicsCard db={db} today={today} onToggle={actions.toggleHabit} />
        <div className="min-w-0 space-y-4">
          <CalorieCard db={db} today={today} />
          <StatRadar game={game} />
        </div>
        <HeatmapCard cells={game.heatmap} />
        <ActionQueue db={db} today={today} onReview={actions.completeReview} />
      </div>
    </div>
  );
}
