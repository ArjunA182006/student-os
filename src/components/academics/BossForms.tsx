'use client';

import { Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { useActions } from '@/lib/store';
import type { Course, SyllabusTopic } from '@/lib/types';
import { parseTopics, type CourseBoss } from './helpers';

function BossForm({ formId, courses, edit, onDone }: { formId: string; courses: Course[]; edit?: CourseBoss; onDone: () => void }) {
  const actions = useActions();
  const [courseId, setCourseId] = useState(edit?.course.id ?? courses[0]?.id ?? '');
  const [name, setName] = useState(edit?.boss.name ?? '');
  const [examDate, setExamDate] = useState(edit?.boss.examDate ?? '');
  const [topics, setTopics] = useState('');
  const [tried, setTried] = useState(false);

  return (
    <form
      id={formId}
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) {
          setTried(true);
          return;
        }
        if (edit) actions.updateBoss({ courseId, bossId: edit.boss.id, name, examDate: examDate || null });
        else actions.addBoss({ courseId, name, examDate: examDate || undefined, topics: parseTopics(topics) });
        onDone();
      }}
    >
      {!edit && (
        <Select
          label="Course" value={courseId} onValueChange={setCourseId}
          options={courses.map((c) => ({ value: c.id, label: c.name }))}
        />
      )}
      <Input
        label="Exam name" placeholder="End-Sem" value={name} onValueChange={setName}
        error={tried && !name.trim() ? 'Enter a name.' : undefined}
      />
      <Input label="Exam date (optional)" type="date" value={examDate} onValueChange={setExamDate} />
      {!edit && (
        <Textarea
          label="Syllabus topics (optional)" hint="One per line. You can paste the whole syllabus." rows={5}
          value={topics} onValueChange={setTopics}
        />
      )}
    </form>
  );
}

interface BossDialogProps {
  open: boolean;
  courses: Course[];
  /** Leave out to add a new boss. */
  edit?: CourseBoss;
  onClose: () => void;
  onDelete: () => void;
}

export function BossDialog({ open, courses, edit, onClose, onDelete }: BossDialogProps) {
  const formId = useId();
  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdrop={false}
      title={edit ? 'Edit boss' : 'Add boss'}
      description={edit ? edit.course.name : 'Each exam is a boss. Finish its topics to beat it.'}
      footer={
        <>
          {edit && <Button variant="ghost" icon={Trash2} className="mr-auto text-danger!" onClick={onDelete}>Delete</Button>}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form={formId}>{edit ? 'Save' : 'Add boss'}</Button>
        </>
      }
    >
      <BossForm formId={formId} courses={courses} edit={edit} onDone={onClose} />
    </Modal>
  );
}

function TopicForm({ formId, title, onSave }: { formId: string; title: string; onSave: (title: string) => void }) {
  const [value, setValue] = useState(title);
  return (
    <form
      id={formId}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(value);
      }}
    >
      <Input label="Topic" value={value} onValueChange={setValue} data-autofocus />
    </form>
  );
}

interface TopicDialogProps {
  topic: SyllabusTopic | undefined;
  onClose: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}

export function TopicDialog({ topic, onClose, onRename, onDelete }: TopicDialogProps) {
  const formId = useId();
  return (
    <Modal
      open={!!topic}
      onClose={onClose}
      size="sm"
      title="Edit topic"
      footer={
        <>
          <Button variant="ghost" icon={Trash2} className="mr-auto text-danger!" onClick={onDelete}>Delete</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form={formId}>Save</Button>
        </>
      }
    >
      <TopicForm formId={formId} title={topic?.title ?? ''} onSave={onRename} />
    </Modal>
  );
}
