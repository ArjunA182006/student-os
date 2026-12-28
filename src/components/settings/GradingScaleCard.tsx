'use client';

import { GraduationCap, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, ConfirmDialog, IconButton, Input, NumberInput, SectionHeader } from '@/components/ui';
import { DEFAULT_GRADING_SCALE, newId, useStudentOs, validateScale } from '@/lib/store';
import type { GradeBand } from '@/lib/types';

interface Row {
  id: string;
  grade: string;
  /** null while the box is empty. */
  points: number | null;
  minPercent: number | null;
}

const toRows = (scale: readonly GradeBand[]): Row[] => scale.map((band, i) => ({ id: `band-${i}`, ...band }));

/** The rows as a scale, or null while a number is missing. */
function toScale(rows: readonly Row[]): GradeBand[] | null {
  const scale: GradeBand[] = [];
  for (const { grade, points, minPercent } of rows) {
    if (points === null || minPercent === null) return null;
    scale.push({ grade: grade.trim(), points, minPercent });
  }
  return scale;
}

export function GradingScaleCard() {
  const { db, actions } = useStudentOs();
  const saved = db.settings.gradingScale;
  const [draft, setDraft] = useState<Row[] | null>(null);
  const [resetting, setResetting] = useState(false);

  const rows = draft ?? toRows(saved);
  const scale = toScale(rows);
  const errors = scale ? validateScale(scale) : ['Fill in the points and minimum % for every grade.'];
  const changed = draft !== null && JSON.stringify(scale) !== JSON.stringify(saved);
  const isDefault = !changed && JSON.stringify(saved) === JSON.stringify(DEFAULT_GRADING_SCALE);

  const update = (id: string, patch: Partial<Row>) =>
    setDraft(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const save = () => {
    if (!scale || errors.length) return;
    actions.setGradingScale({ scale });
    setDraft(null);
  };

  return (
    <Card>
      <SectionHeader
        title="Grading scale" icon={GraduationCap} tone="INT"
        subtitle="Sets your projected grades, SGPA and the target solver on the Academics tab. Match it to your college’s cutoffs."
      />
      <table className="w-full table-fixed">
        <thead>
          <tr className="text-left text-sm text-muted">
            <th scope="col" className="pb-1.5 font-normal">Grade</th>
            <th scope="col" className="pb-1.5 font-normal">Points</th>
            <th scope="col" className="pb-1.5 font-normal">Minimum %</th>
            <th scope="col" className="w-11 pb-1.5"><span className="sr-only">Remove</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const name = row.grade.trim() || `row ${i + 1}`;
            return (
              <tr key={row.id}>
                <td className="py-1 pr-2">
                  <Input
                    label={`Grade name, row ${i + 1}`} hideLabel value={row.grade} maxLength={6}
                    onValueChange={(grade) => update(row.id, { grade })}
                  />
                </td>
                <td className="py-1 pr-2">
                  <NumberInput
                    label={`Points for ${name}`} hideLabel value={row.points}
                    onValueChange={(points) => update(row.id, { points })}
                  />
                </td>
                <td className="py-1">
                  <NumberInput
                    label={`Minimum % for ${name}`} hideLabel value={row.minPercent} max={100} suffix="%"
                    onValueChange={(minPercent) => update(row.id, { minPercent })}
                  />
                </td>
                <td className="py-1">
                  <IconButton
                    icon={Trash2} label={`Remove ${name}`}
                    onClick={() => setDraft(rows.filter((r) => r.id !== row.id))}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Button
        variant="ghost" icon={Plus} className="-ml-3.5 mt-1"
        onClick={() => setDraft([...rows, { id: newId(), grade: '', points: null, minPercent: null }])}
      >
        Add grade
      </Button>

      <div role="status">
        {draft !== null && errors.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 rounded-control bg-danger/12 py-3 pl-8 pr-4 text-sm text-danger">
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        )}
        {changed && errors.length === 0 && <p className="mt-2 text-sm text-amber">You have unsaved changes.</p>}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" onClick={save} disabled={!changed || errors.length > 0}>Save scale</Button>
        {draft !== null && <Button variant="ghost" onClick={() => setDraft(null)}>Discard changes</Button>}
        <Button variant="ghost" icon={RotateCcw} onClick={() => setResetting(true)} disabled={isDefault}>
          Reset to default
        </Button>
      </div>
      <ConfirmDialog
        open={resetting}
        onClose={() => setResetting(false)}
        onConfirm={() => {
          actions.resetGradingScale();
          setDraft(null);
        }}
        title="Reset the grading scale?"
        description={`Your cutoffs will be replaced by the default: ${DEFAULT_GRADING_SCALE.map((b) => `${b.grade} ${b.minPercent}%`).join(', ')}.`}
        confirmLabel="Reset scale"
        tone="INT"
      />
    </Card>
  );
}
