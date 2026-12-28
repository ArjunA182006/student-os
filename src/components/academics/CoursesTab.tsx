'use client';

import { BookOpen, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, ConfirmDialog, EmptyState } from '@/components/ui';
import { useActions } from '@/lib/store';
import type { GradeBand, Semester } from '@/lib/types';
import { CourseCard } from './CourseCard';
import { CourseDialog } from './CourseForm';
import { SgpaChart } from './SgpaChart';

type Dialog = { kind: 'add' } | { kind: 'edit' | 'delete'; courseId: string } | null;

export function CoursesTab({ semester, scale }: { semester: Semester; scale: GradeBand[] }) {
  const actions = useActions();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);
  const selected = dialog && dialog.kind !== 'add' ? semester.courses.find((c) => c.id === dialog.courseId) : undefined;
  const add = <Button variant="primary" icon={Plus} onClick={() => setDialog({ kind: 'add' })}>Add course</Button>;

  return (
    <div className="space-y-4">
      {semester.courses.length ? (
        <>
          <div className="flex justify-end">{add}</div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {semester.courses.map((c) => (
              <CourseCard key={c.id} course={c} scale={scale} onEdit={() => setDialog({ kind: 'edit', courseId: c.id })} />
            ))}
          </div>
          <SgpaChart semester={semester} scale={scale} />
        </>
      ) : (
        <Card>
          <EmptyState
            icon={BookOpen} title="No courses yet" action={add}
            description="Add the courses you are taking this semester, then enter marks as they come in."
          />
        </Card>
      )}

      <CourseDialog
        open={dialog?.kind === 'add' || (dialog?.kind === 'edit' && !!selected)}
        semesterId={semester.id}
        course={selected}
        onClose={close}
        onDelete={() => selected && setDialog({ kind: 'delete', courseId: selected.id })}
      />
      <ConfirmDialog
        open={dialog?.kind === 'delete' && !!selected}
        onClose={close}
        onConfirm={() => selected && actions.deleteCourse({ courseId: selected.id })}
        title={`Delete ${selected?.name ?? 'course'}?`}
        description="Its marks and boss fights are deleted too, along with the XP they earned. This cannot be undone."
        confirmLabel="Delete course"
      />
    </div>
  );
}
