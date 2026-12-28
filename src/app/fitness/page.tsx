'use client';

import { Suspense, useState } from 'react';
import { BodyTab } from '@/components/fitness/BodyTab';
import { NutritionTab } from '@/components/fitness/nutrition/NutritionTab';
import { draftFromTemplate, hasContent, toSession, type SessionDraft } from '@/components/fitness/session-draft';
import { SessionLogger } from '@/components/fitness/SessionLogger';
import { TemplatesTab } from '@/components/fitness/TemplatesTab';
import { TrainTab } from '@/components/fitness/TrainTab';
import { PageHeader, PageSkeleton, TabPanel, Tabs, useTabParam } from '@/components/ui';
import { useStudentOs } from '@/lib/store';

const TABS = [
  { id: 'train', label: 'Train' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'body', label: 'Body' },
  { id: 'templates', label: 'Templates' },
] as const;
const TAB_IDS = TABS.map((t) => t.id);

function Fitness() {
  const { ready, db, today, actions } = useStudentOs();
  const [tab, setTab] = useTabParam(TAB_IDS, 'train');
  // Kept here rather than in the Train tab, so checking another tab mid-workout loses nothing.
  const [draft, setDraft] = useState<SessionDraft | null>(null);
  const [finishedId, setFinishedId] = useState<string | null>(null);
  if (!ready) return <PageSkeleton title="Fitness" />;

  const open = (next: SessionDraft) => {
    setDraft(next);
    setFinishedId(null);
    setTab('train');
  };
  /** Saves on every change: phones often kill a backgrounded app in the middle of a workout. */
  const change = (next: SessionDraft) => {
    setDraft(next);
    const session = toSession(next);
    if (hasContent(session)) {
      if (db.workoutSessions.some((s) => s.id === session.id)) actions.updateSession(session);
      else actions.addSession(session);
    } else if (!next.original) actions.deleteSession({ id: next.id });
  };
  const discard = () => {
    if (draft?.original) actions.updateSession(draft.original);
    else if (draft) actions.deleteSession({ id: draft.id });
    setDraft(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Fitness" />
      <Tabs id="fitness" label="Fitness sections" tabs={TABS} value={tab} onValueChange={setTab} />
      <TabPanel tabsId="fitness" tab="train" value={tab}>
        {draft ? (
          <SessionLogger
            key={draft.id} db={db} today={today} draft={draft} onChange={change} onDiscard={discard}
            onFinish={() => {
              setFinishedId(draft.id);
              setDraft(null);
            }}
          />
        ) : (
          <TrainTab
            db={db} today={today} finishedId={finishedId} onDismissFinished={() => setFinishedId(null)}
            onStart={open} onDelete={(s) => actions.deleteSession({ id: s.id })}
          />
        )}
      </TabPanel>
      <TabPanel tabsId="fitness" tab="nutrition" value={tab}>
        <NutritionTab db={db} today={today} actions={actions} />
      </TabPanel>
      <TabPanel tabsId="fitness" tab="body" value={tab}>
        <BodyTab db={db} today={today} actions={actions} />
      </TabPanel>
      <TabPanel tabsId="fitness" tab="templates" value={tab}>
        <TemplatesTab
          db={db} actions={actions} sessionOpen={draft !== null}
          onStart={(t) => open(draftFromTemplate(db, t, today))}
        />
      </TabPanel>
    </div>
  );
}

export default function FitnessPage() {
  return (
    <Suspense fallback={<PageSkeleton title="Fitness" />}>
      <Fitness />
    </Suspense>
  );
}
