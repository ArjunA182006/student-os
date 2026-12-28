'use client';

import { TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Card, EmptyState, SectionHeader, Select } from '@/components/ui';
import { exerciseHistory, exerciseNames, recentSessions } from '@/lib/store';
import type { Database } from '@/lib/types';
import { TrendChart } from './TrendChart';

export function StrengthTrend({ db }: { db: Database }) {
  const [picked, setPicked] = useState<string | null>(null);
  const names = exerciseNames(db);
  const latest = recentSessions(db).find((s) => s.exercises.length)?.exercises[0].name;
  // Falls back when the picked exercise no longer has any sessions.
  const name = [picked, latest].find((n) => n && names.includes(n)) ?? names[0];
  const history = name ? exerciseHistory(db, name) : [];
  const weighted = history.some((p) => p.topWeightKg > 0);

  return (
    <Card>
      <SectionHeader title="Strength trend" icon={TrendingUp} tone="STR" />
      {!name ? (
        <EmptyState title="Nothing to chart yet" description="Log a strength session to see your lifts over time." className="py-4" />
      ) : (
        <div className="space-y-4">
          <Select label="Exercise" value={name} onValueChange={setPicked} options={names.map((n) => ({ value: n, label: n }))} />
          <TrendChart
            data={history} unit={weighted ? 'kg' : 'reps'} label={`${name} over time`}
            lines={weighted
              ? [
                  { key: 'topWeightKg', name: 'Top weight', tone: 'STR' },
                  { key: 'e1rmKg', name: 'Estimated 1RM', tone: 'amber', dashed: true },
                ]
              : [{ key: 'totalReps', name: 'Total reps', tone: 'STR' }]}
          />
          {history.length === 1 && <p className="text-sm text-muted">One session so far. The line starts with the next one.</p>}
        </div>
      )}
    </Card>
  );
}
