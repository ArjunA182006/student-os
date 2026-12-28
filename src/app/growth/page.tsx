'use client';

import { Code2, RotateCcw, Sparkles } from 'lucide-react';
import { Suspense } from 'react';
import { DsaLog } from '@/components/growth/DsaLog';
import { InterestsBoard } from '@/components/growth/InterestsBoard';
import { RevisionQueue } from '@/components/growth/RevisionQueue';
import { PageHeader, PageSkeleton, TabPanel, Tabs, useTabParam } from '@/components/ui';
import { dueReviews, useStudentOs } from '@/lib/store';

const TAB_IDS = ['dsa', 'revision', 'interests'] as const;

function Growth() {
  const { ready, db, today } = useStudentOs();
  const [tab, setTab] = useTabParam(TAB_IDS, 'dsa');
  if (!ready) return <PageSkeleton title="Growth" />;

  return (
    <div className="space-y-4">
      <PageHeader title="Growth" subtitle="Problem solving, revision and side projects" />
      <Tabs
        id="growth"
        label="Growth sections"
        value={tab}
        onValueChange={setTab}
        tabs={[
          { id: 'dsa', label: 'DSA', icon: Code2 },
          { id: 'revision', label: 'Revision', icon: RotateCcw, count: dueReviews(db, today).length },
          { id: 'interests', label: 'Interests', icon: Sparkles },
        ]}
      />
      <TabPanel tabsId="growth" tab="dsa" value={tab}><DsaLog /></TabPanel>
      <TabPanel tabsId="growth" tab="revision" value={tab}><RevisionQueue /></TabPanel>
      <TabPanel tabsId="growth" tab="interests" value={tab}><InterestsBoard /></TabPanel>
    </div>
  );
}

export default function GrowthPage() {
  return (
    <Suspense fallback={<PageSkeleton title="Growth" />}>
      <Growth />
    </Suspense>
  );
}
