'use client';

import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button, Input, Segmented, Select, Textarea } from '@/components/ui';
import { REVIEW_OFFSETS, allTags, isISODate, safeUrl, useStudentOs } from '@/lib/store';
import type { Difficulty, DsaProblem, ProblemStatus } from '@/lib/types';
import { COMMON_TAGS, DIFFICULTIES, OTHER_PLATFORM, PLATFORMS, STATUSES, STATUS_LABEL, withProtocol } from './constants';
import { Chip } from './shared';

const sameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Adds tags, reusing the spelling of a known tag and skipping duplicates. */
function addTags(current: readonly string[], added: readonly string[], known: readonly string[]): string[] {
  const next = [...current];
  for (const raw of added) {
    const tag = raw.trim();
    if (tag && !next.some((t) => sameTag(t, tag))) next.push(known.find((k) => sameTag(k, tag)) ?? tag);
  }
  return next;
}

export interface ProblemFormProps {
  formId: string;
  /** Omit to add a new problem. */
  problem?: DsaProblem;
  onDone: () => void;
}

/** Lives inside a Modal, which supplies the submit button through `formId`. */
export function ProblemForm({ formId, problem, onDone }: ProblemFormProps) {
  const { db, today, actions } = useStudentOs();
  const isPreset = !problem || PLATFORMS.includes(problem.platform);
  const [title, setTitle] = useState(problem?.title ?? '');
  const [platform, setPlatform] = useState(isPreset ? (problem?.platform ?? PLATFORMS[0]) : OTHER_PLATFORM);
  const [customPlatform, setCustomPlatform] = useState(isPreset ? '' : (problem?.platform ?? ''));
  const [url, setUrl] = useState(problem?.url ?? '');
  const [tags, setTags] = useState<string[]>(problem?.tags ?? []);
  const [tagText, setTagText] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>(problem?.difficulty ?? 'Medium');
  const [status, setStatus] = useState<ProblemStatus>(problem?.status ?? 'solved');
  const [solvedOn, setSolvedOn] = useState(problem?.solvedOn ?? today);
  const [notes, setNotes] = useState(problem?.notes ?? '');
  const [submitted, setSubmitted] = useState(false);

  const known = addTags(COMMON_TAGS, allTags(db), []);
  const choices = addTags(known, tags, []);
  const fullUrl = withProtocol(url);

  const errors = {
    title: title.trim() ? undefined : 'Give the problem a title.',
    url: !fullUrl || safeUrl(fullUrl) ? undefined : 'Enter a web address such as https://leetcode.com/problems/two-sum',
    date: !isISODate(solvedOn) ? 'Pick a date.' : solvedOn > today ? 'The date cannot be in the future.' : undefined,
  };
  const shown: Partial<typeof errors> = submitted ? errors : {};

  const addTyped = () => {
    setTags(addTags(tags, tagText.split(','), known));
    setTagText('');
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.title || errors.url || errors.date) return;
    const values = {
      title, url: fullUrl || undefined, difficulty, status, solvedOn, notes,
      platform: platform === OTHER_PLATFORM ? customPlatform.trim() || OTHER_PLATFORM : platform,
      tags: addTags(tags, tagText.split(','), known),
    };
    if (problem) actions.updateProblem({ id: problem.id, ...values });
    else actions.addProblem(values);
    onDone();
  };

  return (
    <form id={formId} noValidate onSubmit={onSubmit} className="space-y-4">
      <Input label="Title" value={title} onValueChange={setTitle} error={shown.title} placeholder="Two Sum" data-autofocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Platform" value={platform} onValueChange={setPlatform}
          options={PLATFORMS.map((p) => ({ value: p, label: p }))}
        />
        {platform === OTHER_PLATFORM && (
          <Input label="Platform name" value={customPlatform} onValueChange={setCustomPlatform} placeholder="HackerRank" />
        )}
      </div>
      <Input label="Link (optional)" type="url" value={url} onValueChange={setUrl} error={shown.url} placeholder="https://…" />
      <Segmented
        label="Difficulty" value={difficulty} onValueChange={setDifficulty}
        options={DIFFICULTIES.map((d) => ({ value: d, label: d }))}
      />
      <div>
        <Segmented
          label="How did it go?" value={status} onValueChange={setStatus}
          options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
        />
        <p className="mt-1.5 text-sm text-faint">
          Struggled and Revisit schedule two revisions, {REVIEW_OFFSETS[0]} and {REVIEW_OFFSETS[1]} days later.
          {problem && problem.status !== 'solved' && ' Changing to Solved cancels the ones still pending.'}
        </p>
      </div>
      <fieldset className="min-w-0">
        <legend className="mb-1.5 text-sm text-muted">Topics</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((tag) => {
            const selected = tags.some((t) => sameTag(t, tag));
            return (
              <Chip
                key={tag}
                selected={selected}
                onClick={() => setTags(selected ? tags.filter((t) => !sameTag(t, tag)) : [...tags, tag])}
              >
                <span className="truncate">{tag}</span>
              </Chip>
            );
          })}
        </div>
        <div className="mt-2 flex items-end gap-2">
          <Input
            label="Add another topic" hideLabel className="flex-1" value={tagText} onValueChange={setTagText}
            placeholder="Add another topic"
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || !tagText.trim()) return;
              e.preventDefault();
              addTyped();
            }}
          />
          <Button icon={Plus} onClick={addTyped} disabled={!tagText.trim()}>Add</Button>
        </div>
      </fieldset>
      <Input label="Date solved" type="date" max={today} value={solvedOn} onValueChange={setSolvedOn} error={shown.date} />
      <Textarea
        label="Takeaway (optional)" value={notes} onValueChange={setNotes}
        placeholder="The trick to remember next time"
      />
    </form>
  );
}
