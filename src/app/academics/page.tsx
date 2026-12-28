'use client';

import { GraduationCap, Plus } from 'lucide-react';
import { Suspense, useState } from 'react';
import { BossTab } from '@/components/academics/BossTab';
import { CoursesTab } from '@/components/academics/CoursesTab';
import { SemesterDialog, SemesterHeader } from '@/components/academics/SemesterHeader';
import { SolverTab } from '@/components/academics/SolverTab';
import { Button, Card, EmptyState, PageHeader, PageSkeleton, TabPanel, Tabs, useTabParam } from '@/components/ui';
import { activeSemester, useStudentOs } from '@/lib/store';

const TABS = [
  { id: 'courses', label: 'Courses' },
  { id: 'solver', label: 'Target Solver' },
  { id: 'bosses', label: 'Boss Fights' },
] as const;
const TAB_IDS = TABS.map((t) => t.id);

function Academics() {
  const { ready, db, today } = useStudentOs();
  const [tab, setTab] = useTabParam(TAB_IDS, 'courses');
  const [adding, setAdding] = useState(false);
  if (!ready) return <PageSkeleton title="Academics" />;

  const semester = activeSemester(db);
  const scale = db.settings.gradingScale;

  return (
    <div className="space-y-4">
      <PageHeader title="Academics" subtitle="Marks, targets and exam prep" />
      {semester ? (
        <>
          <SemesterHeader semesters={db.semesters} semester={semester} scale={scale} />
          <Tabs id="academics" label="Academics sections" tabs={TABS} value={tab} onValueChange={setTab} />
          {/* Keyed by semester, so nothing half-typed carries over when switching. */}
          <TabPanel tabsId="academics" tab="courses" value={tab}>
            <CoursesTab key={semester.id} semester={semester} scale={scale} />
          </TabPanel>
          <TabPanel tabsId="academics" tab="solver" value={tab}>
            <SolverTab key={semester.id} db={db} semester={semester} />
          </TabPanel>
          <TabPanel tabsId="academics" tab="bosses" value={tab}>
            <BossTab key={semester.id} semester={semester} today={today} />
          </TabPanel>
        </>
      ) : (
        <Card>
          <EmptyState
            icon={GraduationCap}
            title="No semester yet"
            description="Add a semester, then its courses, to track marks and plan your SGPA."
            action={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add semester</Button>}
          />
        </Card>
      )}
      <SemesterDialog mode={adding ? 'add' : null} count={db.semesters.length} onClose={() => setAdding(false)} />
    </div>
  );
}

export default function AcademicsPage() {
  return (
    <Suspense fallback={<PageSkeleton title="Academics" />}>
      <Academics />
    </Suspense>
  );
}
