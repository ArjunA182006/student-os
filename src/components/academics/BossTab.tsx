'use client';

import { ChevronDown, Plus, Swords } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, ConfirmDialog, EmptyState, cx } from '@/components/ui';
import { useActions } from '@/lib/store';
import type { ISODate, Semester } from '@/lib/types';
import { BossCard } from './BossCard';
import { BossDialog } from './BossForms';
import { sortBosses, type CourseBoss } from './helpers';

type Dialog = { kind: 'add' } | { kind: 'edit' | 'delete'; bossId: string } | null;

export function BossTab({ semester, today }: { semester: Semester; today: ISODate }) {
  const actions = useActions();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [showPast, setShowPast] = useState(false);
  const { current, past } = sortBosses(semester.courses, today);
  // Fixed on arrival, so cards do not open or close when a date changes the order.
  const [firstId] = useState(current[0]?.boss.id);
  const close = () => setDialog(null);

  if (!semester.courses.length) {
    return (
      <Card>
        <EmptyState icon={Swords} title="No bosses to fight yet" description="Add a course in the Courses tab. Its exams show up here as bosses." />
      </Card>
    );
  }

  const selected = dialog && dialog.kind !== 'add' ? [...current, ...past].find((x) => x.boss.id === dialog.bossId) : undefined;
  const add = <Button variant="primary" icon={Plus} onClick={() => setDialog({ kind: 'add' })}>Add boss</Button>;
  const cards = (list: CourseBoss[]) => (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {list.map(({ course, boss }) => (
        <BossCard
          key={boss.id} course={course} boss={boss} today={today} defaultOpen={boss.id === firstId}
          onEdit={() => setDialog({ kind: 'edit', bossId: boss.id })}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {current.length > 0 ? (
        <>
          <div className="flex justify-end">{add}</div>
          {cards(current)}
        </>
      ) : (
        <Card>
          <EmptyState
            icon={Swords} title="No upcoming exams" action={add}
            description="Add an exam with its syllabus, then tick off topics to drain its HP."
          />
        </Card>
      )}

      {past.length > 0 && (
        <section className="space-y-4">
          <h2>
            <button
              type="button" aria-expanded={showPast} onClick={() => setShowPast(!showPast)}
              className="flex min-h-11 w-full items-center gap-2 rounded-control px-1 text-base font-semibold"
            >
              Past exams <span className="tabular text-sm font-normal text-muted">{past.length}</span>
              <ChevronDown size={18} aria-hidden className={cx('ml-auto text-muted transition-transform', showPast && 'rotate-180')} />
            </button>
          </h2>
          {showPast && cards(past)}
        </section>
      )}

      <BossDialog
        open={dialog?.kind === 'add' || (dialog?.kind === 'edit' && !!selected)}
        courses={semester.courses}
        edit={selected}
        onClose={close}
        onDelete={() => selected && setDialog({ kind: 'delete', bossId: selected.boss.id })}
      />
      <ConfirmDialog
        open={dialog?.kind === 'delete' && !!selected}
        onClose={close}
        onConfirm={() => selected && actions.deleteBoss({ courseId: selected.course.id, bossId: selected.boss.id })}
        title={`Delete ${selected?.boss.name ?? 'boss'}?`}
        description={`Its topics are deleted from ${selected?.course.name ?? 'the course'}, along with the XP they earned. Your marks are kept.`}
        confirmLabel="Delete boss"
      />
    </div>
  );
}
