'use client';

import { Dumbbell, Timer, X } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, IconButton, Input, SectionHeader } from '@/components/ui';
import { FULL_DAY_MULTIPLIER, isISODate, multiplierFor, sessionBaseXp, targetForDate } from '@/lib/store';
import type { Database, ISODate, WorkoutSession, WorkoutTemplate } from '@/lib/types';
import { blankDraft, draftFromSession, draftFromTemplate, type SessionDraft } from './session-draft';
import { focusOnMount } from './SessionLogger';
import { SessionList } from './SessionList';
import { StrengthTrend } from './StrengthTrend';

const KIND_ICON = { strength: Dumbbell, conditioning: Timer };

export interface TrainTabProps {
  db: Database;
  today: ISODate;
  /** The session just finished, to show its XP. */
  finishedId: string | null;
  onDismissFinished: () => void;
  onStart: (draft: SessionDraft) => void;
  onDelete: (session: WorkoutSession) => void;
}

/** Train tab while no session is open. */
export function TrainTab({ db, today, finishedId, onDismissFinished, onStart, onDelete }: TrainTabProps) {
  // null follows today, also past midnight.
  const [picked, setPicked] = useState<ISODate | null>(null);
  const date = picked ?? today;
  const finished = db.workoutSessions.find((s) => s.id === finishedId);

  return (
    <div className="space-y-4">
      {finished && <FinishedCard key={finished.id} db={db} session={finished} onDismiss={onDismissFinished} />}
      <Card>
        <SectionHeader title="Start session" icon={Dumbbell} tone="STR" />
        <Input
          label="Date" type="date" max={today} value={date} className="mb-3 max-w-52"
          onValueChange={(d) => setPicked(isISODate(d) && d < today ? d : null)}
        />
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {db.workoutTemplates.map((t) => (
            <TemplateButton key={t.id} template={t} onClick={() => onStart(draftFromTemplate(db, t, date))} />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button className="px-2!" onClick={() => onStart(blankDraft(db, 'strength', date))}>Blank strength</Button>
          <Button className="px-2!" onClick={() => onStart(blankDraft(db, 'conditioning', date))}>Blank cardio / sport</Button>
        </div>
      </Card>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <SessionList db={db} today={today} onEdit={(s) => onStart(draftFromSession(db, s, today))} onDelete={onDelete} />
        <StrengthTrend db={db} />
      </div>
    </div>
  );
}

function TemplateButton({ template, onClick }: { template: WorkoutTemplate; onClick: () => void }) {
  const Icon = KIND_ICON[template.kind];
  return (
    <button
      type="button" onClick={onClick}
      className="flex min-h-16 min-w-0 items-center gap-3 rounded-control border border-str/40 bg-str/12 px-3 py-2 text-left transition-colors hover:bg-str/20"
    >
      <Icon size={20} aria-hidden className="shrink-0 text-str" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{template.name}</span>
        <span className="block truncate text-xs text-muted">{template.exercises.join(', ')}</span>
      </span>
    </button>
  );
}

function FinishedCard({ db, session, onDismiss }: { db: Database; session: WorkoutSession; onDismiss: () => void }) {
  const base = sessionBaseXp(session);
  const multiplier = multiplierFor(db, session.date);
  const bonus = targetForDate(db, session.date)?.workoutBonusKcal ?? 0;
  return (
    <Card tone="STR" className="flex items-start gap-2">
      <div ref={focusOnMount} tabIndex={-1} className="min-w-0 flex-1 scroll-mt-20 outline-none">
        <p className="font-semibold">{session.name} saved</p>
        <p className="tabular text-sm">
          <span className="font-semibold text-str">+{Math.round(base * multiplier)} XP</span>{' '}
          <span className="text-muted">
            {multiplier > 1
              ? `(${base} × ${multiplier}, all basics done)`
              : `(no multiplier yet: tick every basic for that day to make it ${Math.round(base * FULL_DAY_MULTIPLIER)})`}
          </span>
        </p>
        {bonus > 0 && <p className="text-sm text-muted">Calorie target for the day includes +{bonus} kcal for training.</p>}
      </div>
      <IconButton icon={X} label="Dismiss" onClick={onDismiss} />
    </Card>
  );
}
