'use client';

import { Check, HeartPulse, Plus, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { BasicsStatus } from '@/components/basics/BasicsStatus';
import { HabitForm } from '@/components/basics/HabitForm';
import { HabitGroup, SLOTS } from '@/components/basics/HabitGroup';
import { HistoryCard } from '@/components/basics/HistoryCard';
import { ManageHabits } from '@/components/basics/ManageHabits';
import { RulesCard } from '@/components/basics/RulesCard';
import { Button, Card, EmptyState, Modal, PageHeader, PageSkeleton, SectionHeader } from '@/components/ui';
import { dayProgress, formatDate, useStudentOs } from '@/lib/store';

export default function BasicsPage() {
  const { ready, db, today, actions } = useStudentOs();
  const [managing, setManaging] = useState(false);
  const [adding, setAdding] = useState(false);
  if (!ready) return <PageSkeleton title="Daily Basics" />;

  const progress = dayProgress(db, today);
  const hasHabits = db.habits.length > 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Daily Basics"
        subtitle={formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}
        actions={
          <>
            {hasHabits && (
              <Button icon={managing ? Check : Settings2} onClick={() => setManaging(!managing)}>
                {managing ? 'Done' : 'Manage'}
              </Button>
            )}
            <Button variant="primary" tone="VIT" icon={Plus} onClick={() => setAdding(true)}>Add habit</Button>
          </>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {managing && hasHabits ? (
          <ManageHabits db={db} today={today} actions={actions} />
        ) : (
          <Card>
            <SectionHeader icon={HeartPulse} tone="VIT" title="Today" />
            {progress.total ? (
              <div className="space-y-5">
                <BasicsStatus progress={progress} />
                {SLOTS.map(({ slot }) => (
                  <HabitGroup key={slot} db={db} today={today} slot={slot} onToggle={actions.toggleHabit} showWeek />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={HeartPulse}
                title="No daily basics yet"
                description="Start with two or three small things you can do every day, like drinking water or packing your bag."
              />
            )}
          </Card>
        )}
        <div className="min-w-0 space-y-4">
          {progress.total > 0 && <HistoryCard db={db} today={today} />}
          <RulesCard />
        </div>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add habit" description="It counts from today, so today needs it ticked too.">
        <HabitForm
          onCancel={() => setAdding(false)}
          onSubmit={(values) => {
            actions.addHabit(values);
            setAdding(false);
          }}
        />
      </Modal>
    </div>
  );
}
