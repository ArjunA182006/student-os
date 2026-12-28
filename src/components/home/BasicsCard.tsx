import { HeartPulse } from 'lucide-react';
import { BasicsStatus } from '@/components/basics/BasicsStatus';
import { HabitGroup, SLOTS } from '@/components/basics/HabitGroup';
import { Card, EmptyState, SectionHeader } from '@/components/ui';
import { dayProgress, type Actions } from '@/lib/store';
import type { Database, ISODate } from '@/lib/types';
import { CardLink } from './CardLink';

export function BasicsCard({ db, today, onToggle }: { db: Database; today: ISODate; onToggle: Actions['toggleHabit'] }) {
  const progress = dayProgress(db, today);
  return (
    <Card tone={progress.complete ? 'VIT' : undefined}>
      <SectionHeader icon={HeartPulse} tone="VIT" title="Daily Basics" action={<CardLink href="/basics">Open</CardLink>} />
      {progress.total ? (
        <div className="space-y-4">
          <BasicsStatus progress={progress} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {SLOTS.map(({ slot }) => (
              <HabitGroup key={slot} db={db} today={today} slot={slot} onToggle={onToggle} />
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={HeartPulse}
          title="No daily basics yet"
          description="Add a few small habits. Finishing them all boosts the rest of your day's XP."
          action={<CardLink href="/basics">Add your first habit</CardLink>}
        />
      )}
    </Card>
  );
}
