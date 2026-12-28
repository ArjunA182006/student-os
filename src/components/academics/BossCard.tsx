'use client';

import { CalendarDays, ChevronDown, Pencil, Plus, Skull, Trophy } from 'lucide-react';
import { useId, useState } from 'react';
import { Badge, Button, Card, CheckRow, IconButton, TONES, Textarea, cx, type Tone } from '@/components/ui';
import { bossStatus, formatDate, relativeDay, useActions, type BossStatus } from '@/lib/store';
import type { ISODate } from '@/lib/types';
import { TopicDialog } from './BossForms';
import { parseTopics, type CourseBoss } from './helpers';

/** A full-strength boss is red; it cools to amber and then green as it weakens. */
const hpTone = (hp: number): Tone => (hp > 66 ? 'danger' : hp > 33 ? 'amber' : 'VIT');
/** Above this many topics the notches would only be noise. */
const MAX_NOTCHES = 15;

function HpBar({ status, name }: { status: BossStatus; name: string }) {
  const { hpPercent, total, done } = status;
  const tone = TONES[hpTone(hpPercent)];
  const hp = Math.round(hpPercent);
  return (
    <div>
      <div className="tabular mb-1.5 flex justify-between text-sm">
        <span className={cx('font-semibold', tone.text)}>HP {hp}%</span>
        <span className="text-muted">{total ? `${done} of ${total} topics done` : 'No topics yet'}</span>
      </div>
      <div
        role="progressbar" aria-label={`${name} HP`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={hp}
        className="relative h-4.5 overflow-hidden rounded-md border border-line-strong bg-raised"
      >
        <div className={cx('h-full transition-[width,background-color] duration-500', tone.bg)} style={{ width: `${hpPercent}%` }} />
        {total > 1 && total <= MAX_NOTCHES && (
          <div aria-hidden className="absolute inset-0 flex">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={cx('flex-1', i > 0 && 'border-l-2 border-card')} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AddTopics({ onAdd }: { onAdd: (titles: string[]) => void }) {
  const [text, setText] = useState('');
  const titles = parseTopics(text);
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!titles.length) return;
        onAdd(titles);
        setText('');
      }}
    >
      <Textarea label="Add topics" hint="One per line. You can paste a whole syllabus." rows={2} value={text} onValueChange={setText} />
      <Button type="submit" icon={Plus} disabled={!titles.length}>
        {titles.length > 1 ? `Add ${titles.length} topics` : 'Add topic'}
      </Button>
    </form>
  );
}

interface BossCardProps extends CourseBoss {
  today: ISODate;
  defaultOpen: boolean;
  onEdit: () => void;
}

export function BossCard({ course, boss, today, defaultOpen, onEdit }: BossCardProps) {
  const actions = useActions();
  const listId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [editingId, setEditingId] = useState<string | null>(null);
  const status = bossStatus(boss, today);
  const { defeated, daysLeft } = status;
  const ids = { courseId: course.id, bossId: boss.id };
  const dateTone: Tone = daysLeft === null || daysLeft < 0 || defeated ? 'neutral' : daysLeft <= 3 ? 'danger' : daysLeft <= 7 ? 'amber' : 'neutral';
  const Icon = defeated ? Trophy : Skull;
  const iconTone = TONES[defeated ? 'VIT' : hpTone(status.hpPercent)];

  return (
    <Card tone={defeated ? 'VIT' : undefined} className="space-y-3">
      <div className="flex items-start gap-3">
        <span className={cx('grid size-11 shrink-0 place-items-center rounded-control', iconTone.soft, iconTone.text)}>
          <Icon size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold">{boss.name}</h3>
          <p className="break-words text-sm text-muted">{course.name}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {defeated && <Badge tone="VIT" icon={Trophy}>Defeated</Badge>}
            <Badge tone={dateTone} icon={CalendarDays}>
              {boss.examDate ? `${formatDate(boss.examDate)} · ${relativeDay(boss.examDate, today)}` : 'No date set'}
            </Badge>
          </div>
        </div>
        <IconButton icon={Pencil} label={`Edit ${boss.name}, ${course.name}`} className="-mr-2 -mt-1" onClick={onEdit} />
      </div>

      {defeated ? (
        <p className="rounded-control bg-vit/12 px-3 py-2.5 text-sm text-vit">
          All {status.total} {status.total === 1 ? 'topic' : 'topics'} done. This boss is down.
        </p>
      ) : (
        <HpBar status={status} name={`${course.name} ${boss.name}`} />
      )}

      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center justify-between rounded-control px-3 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
      >
        <span>
          {open ? 'Hide topics' : status.total ? 'Show topics' : 'Add topics'}
          <span className="sr-only"> for {course.name} {boss.name}</span>
        </span>
        <ChevronDown size={16} aria-hidden className={cx('transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div id={listId} className="space-y-4">
          {boss.topics.length > 0 && (
            <ul>
              {boss.topics.map((t) => (
                <li key={t.id} className="flex items-center">
                  <CheckRow
                    plain tone="INT" className="flex-1" label={t.title} checked={!!t.doneOn}
                    onCheckedChange={(done) => actions.toggleTopic({ ...ids, topicId: t.id, done })}
                  />
                  <IconButton icon={Pencil} label={`Edit topic ${t.title}`} onClick={() => setEditingId(t.id)} />
                </li>
              ))}
            </ul>
          )}
          <AddTopics onAdd={(titles) => actions.addTopics({ ...ids, titles })} />
        </div>
      )}

      <TopicDialog
        topic={boss.topics.find((t) => t.id === editingId)}
        onClose={() => setEditingId(null)}
        onRename={(title) => {
          if (editingId) actions.renameTopic({ ...ids, topicId: editingId, title });
          setEditingId(null);
        }}
        onDelete={() => {
          if (editingId) actions.deleteTopic({ ...ids, topicId: editingId });
          setEditingId(null);
        }}
      />
    </Card>
  );
}
