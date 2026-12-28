'use client';

import { CalendarClock, Check, CheckCircle2, Undo2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui';
import {
  REVIEW_OFFSETS, XP, dueReviews, formatDate, relativeDay, upcomingReviews, useGame, useStudentOs, type DueReview,
} from '@/lib/store';
import { DIFFICULTY_TONE, reviewPass } from './constants';
import { MultiplierBadge, ProblemTitle } from './shared';

const overdueText = (days: number) => (days === 0 ? 'Due today' : `${days} ${days === 1 ? 'day' : 'days'} overdue`);

export function RevisionQueue() {
  const { db, today, actions } = useStudentOs();
  const { multiplier } = useGame();
  const due = dueReviews(db, today);
  const upcoming = upcomingReviews(db, today);
  const doneToday = db.problems.flatMap((problem) =>
    problem.reviews.filter((r) => r.doneOn === today).map((review) => ({ problem, review })));

  return (
    <div className="space-y-4">
      <Card>
        <SectionHeader
          title="Due now" icon={CheckCircle2} tone="INT" action={<MultiplierBadge multiplier={multiplier} />}
          subtitle="Solve it again from scratch, then mark it revised."
        />
        {due.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Nothing due"
            description={
              upcoming.length
                ? `Next revision: ${upcoming[0].problem.title}, ${relativeDay(upcoming[0].review.dueOn, today).toLowerCase()}.`
                : `Mark a problem Struggled or Revisit and it comes back here after ${REVIEW_OFFSETS[0]} and ${REVIEW_OFFSETS[1]} days.`
            }
          />
        ) : (
          <ul className="space-y-3">
            {due.map((item) => (
              <DueItem
                key={item.review.id} item={item}
                onRevised={() => actions.completeReview({ problemId: item.problem.id, reviewId: item.review.id })}
              />
            ))}
          </ul>
        )}
      </Card>

      {doneToday.length > 0 && (
        <Card>
          <SectionHeader title="Revised today" icon={Check} tone="VIT" />
          <ul className="divide-y divide-line">
            {doneToday.map(({ problem, review }) => (
              <li key={review.id} className="flex items-center gap-3 py-1">
                <span className="min-w-0 flex-1 text-sm wrap-anywhere">{problem.title}</span>
                <Button
                  variant="ghost" icon={Undo2} aria-label={`Undo revision of ${problem.title}`}
                  onClick={() => actions.completeReview({ problemId: problem.id, reviewId: review.id, done: false })}
                >
                  Undo
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {upcoming.length > 0 && (
        <Card>
          <SectionHeader title="Coming up" icon={CalendarClock} />
          <ul className="divide-y divide-line">
            {upcoming.map(({ problem, review }) => (
              <li key={review.id} className="flex items-center gap-3 py-1">
                <div className="min-w-0 flex-1">
                  <ProblemTitle problem={problem} />
                  <p className="pb-1 text-xs text-muted">{reviewPass(problem, review)} revision</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular text-sm">{formatDate(review.dueOn)}</p>
                  <p className="text-xs text-muted">{relativeDay(review.dueOn, today)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function DueItem({ item: { problem, review, daysOverdue }, onRevised }: { item: DueReview; onRevised: () => void }) {
  return (
    <li className="surface rounded-panel bg-raised/50 p-3 sm:flex sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <ProblemTitle problem={problem} />
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={daysOverdue > 0 ? 'danger' : 'amber'}>{overdueText(daysOverdue)}</Badge>
          <Badge>{reviewPass(problem, review)} revision</Badge>
          <Badge tone={DIFFICULTY_TONE[problem.difficulty]}>{problem.difficulty}</Badge>
        </div>
        {problem.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-muted wrap-anywhere">{problem.notes}</p>}
      </div>
      <Button
        variant="primary" icon={Check} className="mt-3 w-full sm:mt-0 sm:w-auto" onClick={onRevised}
        aria-label={`Revised ${problem.title}, plus ${XP.review} XP`}
      >
        Revised · +{XP.review} XP
      </Button>
    </li>
  );
}
