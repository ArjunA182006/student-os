'use client';

import { ChevronDown, Code2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, Input, Modal, SectionHeader, Select, StatChip,
} from '@/components/ui';
import { XP, addDays, allTags, formatDate, useStudentOs, weekdayIndex } from '@/lib/store';
import type { Difficulty, DsaProblem, ProblemStatus } from '@/lib/types';
import { DIFFICULTIES, DIFFICULTY_TONE, STATUSES, STATUS_LABEL, STATUS_TONE } from './constants';
import { ProblemForm } from './ProblemForm';
import { Chip, FormFooter, ProblemTitle } from './shared';

const PAGE_SIZE = 30;
const TOP_TAGS = 8;
const ALL = '';

const withAll = (label: string, values: readonly string[]) => [
  { value: ALL, label }, ...values.map((v) => ({ value: v, label: v })),
];

export function DsaLog() {
  const { db, today, actions } = useStudentOs();
  const formId = useId();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>(ALL);
  const [status, setStatus] = useState<ProblemStatus | ''>(ALL);
  const [tagChoice, setTag] = useState(ALL);
  const [platformChoice, setPlatform] = useState(ALL);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [editing, setEditing] = useState<DsaProblem | 'new' | null>(null);
  const [deleting, setDeleting] = useState<DsaProblem | null>(null);

  const tags = allTags(db);
  const platforms = [...new Set(db.problems.map((p) => p.platform))].sort((a, b) => a.localeCompare(b));
  // A filter whose last problem was edited or deleted stops applying.
  const tag = tags.includes(tagChoice) ? tagChoice : ALL;
  const platform = platforms.includes(platformChoice) ? platformChoice : ALL;

  const query = search.trim().toLowerCase();
  const filtered = Boolean(query || difficulty || status || tag || platform);
  const matches = db.problems
    .filter((p) =>
      (!difficulty || p.difficulty === difficulty) &&
      (!status || p.status === status) &&
      (!tag || p.tags.includes(tag)) &&
      (!platform || p.platform === platform) &&
      (!query || [p.title, p.notes ?? '', p.platform, ...p.tags].some((text) => text.toLowerCase().includes(query))))
    .sort((a, b) => b.solvedOn.localeCompare(a.solvedOn));

  const monday = addDays(today, -((weekdayIndex(today) + 6) % 7));
  const thisWeek = db.problems.filter((p) => p.solvedOn >= monday && p.solvedOn <= today).length;
  const tagCounts = tags
    .map((name) => ({ name, count: db.problems.filter((p) => p.tags.includes(name)).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_TAGS);

  const clearFilters = () => {
    setSearch('');
    setDifficulty(ALL);
    setStatus(ALL);
    setTag(ALL);
    setPlatform(ALL);
  };
  const addButton = (
    <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Log problem</Button>
  );

  return (
    <div className="space-y-4">
      {db.problems.length === 0 ? (
        <Card>
          <EmptyState
            icon={Code2}
            title="No problems logged yet"
            description={`Log a problem to earn INT XP: Easy ${XP.problem.Easy}, Medium ${XP.problem.Medium}, Hard ${XP.problem.Hard}.`}
            action={addButton}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatChip label="This week" value={thisWeek} tone="INT" hint={`${db.problems.length} in total`} />
            {DIFFICULTIES.map((d) => (
              <StatChip
                key={d} label={d} tone={DIFFICULTY_TONE[d]} hint={`+${XP.problem[d]} XP each`}
                value={db.problems.filter((p) => p.difficulty === d).length}
              />
            ))}
          </div>

          <Card>
            <SectionHeader title="Problems" icon={Code2} tone="INT" action={addButton} />
            {tagCounts.length > 0 && (
              <div role="group" aria-label="Most used topics" className="mb-4 flex flex-wrap gap-2">
                {tagCounts.map(({ name, count }) => (
                  <Chip
                    key={name} selected={tag === name} onClick={() => setTag(tag === name ? ALL : name)}
                    label={`${name}, ${count} ${count === 1 ? 'problem' : 'problems'}`}
                  >
                    <span className="truncate">{name}</span>
                    <span className="tabular text-xs text-faint">{count}</span>
                  </Chip>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-6">
              <Input
                className="col-span-2" label="Search problems" hideLabel type="search" placeholder="Search title, topic or notes"
                value={search} onValueChange={setSearch}
              />
              <Select
                label="Difficulty" hideLabel value={difficulty} onValueChange={setDifficulty}
                options={[{ value: ALL, label: 'Any difficulty' }, ...DIFFICULTIES.map((d) => ({ value: d, label: d }))]}
              />
              <Select
                label="Status" hideLabel value={status} onValueChange={setStatus}
                options={[{ value: ALL, label: 'Any status' }, ...STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))]}
              />
              <Select label="Topic" hideLabel value={tag} onValueChange={setTag} options={withAll('Any topic', tags)} />
              <Select
                label="Platform" hideLabel value={platform} onValueChange={setPlatform}
                options={withAll('Any platform', platforms)}
              />
            </div>
            <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
              <p role="status" className="text-sm text-muted">
                {filtered ? `${matches.length} of ${db.problems.length} problems` : 'Newest first'}
              </p>
              {filtered && <Button variant="ghost" onClick={clearFilters}>Clear filters</Button>}
            </div>

            {matches.length === 0 ? (
              <EmptyState icon={Search} title="No problems match" description="Try a different search or clear the filters." />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {matches.slice(0, limit).map((p) => (
                  <ProblemRow key={p.id} problem={p} onEdit={() => setEditing(p)} onDelete={() => setDeleting(p)} />
                ))}
              </ul>
            )}
            {matches.length > limit && (
              <Button fullWidth className="mt-3" onClick={() => setLimit(limit + PAGE_SIZE)}>
                Show more ({matches.length - limit} left)
              </Button>
            )}
          </Card>
        </>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Log a problem' : 'Edit problem'}
        closeOnBackdrop={false}
        footer={
          <FormFooter
            formId={formId} tone="INT" onCancel={() => setEditing(null)}
            submitLabel={editing === 'new' ? 'Log problem' : 'Save changes'}
          />
        }
      >
        <ProblemForm
          formId={formId} problem={editing === 'new' || !editing ? undefined : editing} onDone={() => setEditing(null)}
        />
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && actions.deleteProblem({ id: deleting.id })}
        title="Delete this problem?"
        description={`“${deleting?.title}”, its notes, its revisions and the XP they earned will be removed.`}
        confirmLabel="Delete problem"
      />
    </div>
  );
}

function ProblemRow({ problem: p, onEdit, onDelete }: { problem: DsaProblem; onEdit: () => void; onDelete: () => void }) {
  return (
    <li className="py-2">
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <ProblemTitle problem={p} />
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={DIFFICULTY_TONE[p.difficulty]}>{p.difficulty}</Badge>
            <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge>
            <span className="text-xs text-muted wrap-anywhere">
              {[p.platform, formatDate(p.solvedOn, { day: 'numeric', month: 'short', year: 'numeric' }), ...p.tags]
                .filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
        <IconButton icon={Pencil} label={`Edit ${p.title}`} onClick={onEdit} />
        <IconButton icon={Trash2} label={`Delete ${p.title}`} onClick={onDelete} />
      </div>
      {p.notes && (
        <details className="group">
          <summary className="flex min-h-11 w-fit list-none items-center gap-1.5 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            <ChevronDown size={16} strokeWidth={1.5} aria-hidden className="transition-transform group-open:rotate-180" />
            Takeaway
          </summary>
          <p className="whitespace-pre-wrap pb-2 text-sm wrap-anywhere">{p.notes}</p>
        </details>
      )}
    </li>
  );
}
