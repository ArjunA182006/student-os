'use client';

import { ArrowRight, User } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Button, Card, Input, SectionHeader } from '@/components/ui';
import { useStudentOs } from '@/lib/store';

export function ProfileCard() {
  const { db, actions } = useStudentOs();
  const saved = db.settings.playerName;
  // null = not being edited, so an import or reset shows straight away.
  const [draft, setDraft] = useState<string | null>(null);
  const name = draft ?? saved;
  const changed = name.trim() !== saved && name.trim() !== '';

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (changed) actions.setPlayerName({ name });
    setDraft(null);
  };

  return (
    <Card>
      <SectionHeader title="Profile" icon={User} tone="INT" />
      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <Input
          label="Player name" className="flex-1" value={name} onValueChange={setDraft} maxLength={40} autoComplete="nickname"
        />
        <Button type="submit" variant="primary" disabled={!changed}>Save</Button>
      </form>
      <Link
        href="/fitness?tab=nutrition"
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
      >
        Height, goal and calorie targets are in Fitness, under Nutrition
        <ArrowRight size={16} strokeWidth={1.5} aria-hidden className="shrink-0" />
      </Link>
    </Card>
  );
}
