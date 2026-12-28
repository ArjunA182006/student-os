'use client';

import { Check, ExternalLink, ListTodo, Skull, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, EmptyState, ProgressBar, SectionHeader } from '@/components/ui';
import {
  dueReviews, formatDate, relativeDay, safeUrl, upcomingExams, XP, type Actions, type DueReview, type UpcomingExam,
} from '@/lib/store';
import type { Database, ISODate } from '@/lib/types';
import { CardLink } from './CardLink';

const MAX_REVIEWS = 4;
const MAX_EXAMS = 3;

function ReviewRow({ item: { problem, daysOverdue }, onDone }: { item: DueReview; onDone: () => void }) {
  const url = safeUrl(problem.url);
  return (
    <li className="flex items-center gap-3 surface rounded-row bg-raised/50 py-2 pl-3 pr-2">
      <div className="min-w-0 flex-1">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-1.5 text-sm font-medium hover:text-int">
            <span className="min-w-0 break-words">{problem.title}</span>
            <ExternalLink size={14} aria-hidden className="shrink-0 text-muted" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <p className="break-words text-sm font-medium">{problem.title}</p>
        )}
        <p className="text-xs text-muted">
          {problem.difficulty} ·{' '}
          <span className={daysOverdue > 0 ? 'text-amber' : undefined}>
            {daysOverdue > 0 ? `${daysOverdue} ${daysOverdue === 1 ? 'day' : 'days'} overdue` : 'Due today'}
          </span>
        </p>
      </div>
      <Button icon={Check} aria-label={`Mark ${problem.title} revised`} onClick={onDone}>Done</Button>
    </li>
  );
}

function ExamRow({ exam: { course, boss, examDate, daysLeft, status }, today }: { exam: UpcomingExam; today: ISODate }) {
  const hp = Math.round(status.hpPercent);
  return (
    <li className="surface rounded-row bg-raised/50 p-3">
      <div className="mb-2 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-medium">{course.name}</p>
          <p className="text-xs text-muted">{boss.name} · {formatDate(examDate, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
        </div>
        <Badge tone={daysLeft <= 3 ? 'danger' : daysLeft <= 7 ? 'amber' : 'neutral'}>{relativeDay(examDate, today)}</Badge>
      </div>
      {status.defeated ? (
        <p className="flex items-center gap-1.5 text-sm text-vit"><Trophy size={16} strokeWidth={1.5} aria-hidden />Defeated. All {status.total} topics done.</p>
      ) : (
        <ProgressBar
          value={hp} tone="danger" size="sm" showLabel label="Boss HP"
          valueText={status.total ? `${hp}% · ${status.done}/${status.total} topics` : 'No topics added'}
        />
      )}
    </li>
  );
}

export function ActionQueue({ db, today, onReview }: { db: Database; today: ISODate; onReview: Actions['completeReview'] }) {
  const [last, setLast] = useState<{ problemId: string; reviewId: string; title: string } | null>(null);
  const reviews = dueReviews(db, today);
  const exams = upcomingExams(db, today, MAX_EXAMS);
  const more = reviews.length - MAX_REVIEWS;

  return (
    <Card>
      <SectionHeader icon={ListTodo} tone="amber" title="Action Queue" />
      <div role="status">
        {last && (
          <div className="mb-3 flex items-center gap-3 rounded-[calc(var(--radius-group)-1px)] bg-vit/12 py-1 pl-3 pr-1 text-sm">
            <p className="min-w-0 flex-1 break-words">Revised {last.title}</p>
            <Button
              variant="ghost"
              onClick={() => {
                onReview({ problemId: last.problemId, reviewId: last.reviewId, done: false });
                setLast(null);
              }}
            >
              Undo
            </Button>
          </div>
        )}
      </div>
      {!reviews.length && !exams.length ? (
        <EmptyState
          icon={Trophy}
          title="Nothing waiting"
          description="Problems due for revision and upcoming exams show up here."
          action={
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
              <CardLink href="/growth">Log a problem</CardLink>
              <CardLink href="/academics?tab=bosses">Add an exam</CardLink>
            </div>
          }
        />
      ) : (
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-sm font-medium text-muted">Revisions due{reviews.length > 0 && ` (${reviews.length})`}</h3>
              <CardLink href="/growth?tab=revision">Growth</CardLink>
            </div>
            {reviews.length ? (
              <ul className="space-y-2">
                {reviews.slice(0, MAX_REVIEWS).map((item) => (
                  <ReviewRow
                    key={item.review.id}
                    item={item}
                    onDone={() => {
                      const ref = { problemId: item.problem.id, reviewId: item.review.id };
                      onReview({ ...ref, done: true });
                      setLast({ ...ref, title: item.problem.title });
                    }}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-faint">All caught up.</p>
            )}
            {reviews.length > 0 && (
              <p className="mt-2 text-xs text-faint">
                +{XP.review} INT XP each{more > 0 && ` · ${more} more in Growth`}
              </p>
            )}
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-1.5 text-sm font-medium text-muted"><Skull size={16} aria-hidden />Next exams</h3>
              <CardLink href="/academics?tab=bosses">Academics</CardLink>
            </div>
            {exams.length ? (
              <ul className="space-y-2">
                {exams.map((e) => <ExamRow key={e.boss.id} exam={e} today={today} />)}
              </ul>
            ) : (
              <p className="text-sm text-faint">No exam dates set.</p>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
