'use client';

import { Database as DatabaseIcon, Download, FlaskConical, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Badge, Button, Card, ConfirmDialog, SectionHeader } from '@/components/ui';
import { backupFilename, downloadBackup, hasUserData, importJson, useStudentOs } from '@/lib/store';
import type { Database } from '@/lib/types';

type Dialog = { kind: 'import'; db: Database; fileName: string } | { kind: 'demo' } | { kind: 'clear' };
interface Message {
  tone: 'ok' | 'error';
  text: string;
}

const COUNTS: readonly { label: string; of: (db: Database) => number }[] = [
  { label: 'Habits', of: (db) => db.habits.length },
  { label: 'Courses', of: (db) => db.semesters.reduce((n, s) => n + s.courses.length, 0) },
  { label: 'Workouts', of: (db) => db.workoutSessions.length },
  { label: 'Body weights', of: (db) => db.bodyWeights.length },
  { label: 'Food entries', of: (db) => db.foodEntries.length },
  { label: 'DSA problems', of: (db) => db.problems.length },
  { label: 'Interest tracks', of: (db) => db.tracks.length },
];

export function DataCard() {
  const { db, today, actions } = useStudentOs();
  const picker = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const close = () => setDialog(null);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setMessage(null);
    try {
      const result = importJson(await file.text());
      if (result.ok) setDialog({ kind: 'import', db: result.db, fileName: file.name });
      else setMessage({ tone: 'error', text: `${file.name} was not imported. ${result.error}` });
    } catch {
      setMessage({ tone: 'error', text: `${file.name} could not be read.` });
    } finally {
      input.value = ''; // so the same file can be picked again
    }
  };

  const loadDemo = () => {
    actions.loadDemo();
    setMessage({ tone: 'ok', text: 'Demo data loaded.' });
  };

  return (
    <Card>
      <SectionHeader
        title="Your data" icon={DatabaseIcon} tone="VIT"
        action={<Badge tone={db.meta.isDemo ? 'amber' : 'VIT'}>{db.meta.isDemo ? 'Demo data' : 'Your own data'}</Badge>}
      />
      {db.meta.isDemo && (
        <p className="mb-3 text-sm text-muted">
          You are looking at sample data. Choose “Clear all data” to start fresh with your own.
        </p>
      )}
      <p className="mb-4 text-sm text-muted">
        Everything is stored only in this browser on this device. Clearing the browser’s site data deletes it, and it does
        not sync. Export a backup now and then and keep the file somewhere safe. To move to another device, import it there.
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          variant="primary" tone="VIT" icon={Download}
          onClick={() => {
            downloadBackup(db, today);
            setMessage({ tone: 'ok', text: `Backup created: ${backupFilename(today)}. Check your downloads.` });
          }}
        >
          Export backup
        </Button>
        <Button icon={Upload} onClick={() => picker.current?.click()}>Import backup</Button>
        <Button icon={FlaskConical} onClick={() => (hasUserData(db) ? setDialog({ kind: 'demo' }) : loadDemo())}>
          Load demo data
        </Button>
        <Button icon={Trash2} className="text-danger!" onClick={() => setDialog({ kind: 'clear' })}>Clear all data</Button>
      </div>
      <input
        ref={picker} type="file" accept=".json,application/json" className="hidden" aria-label="Backup file" onChange={onFile}
      />
      <div role="status">
        {message && (
          <p className={message.tone === 'error' ? 'mt-3 text-sm text-danger wrap-anywhere' : 'mt-3 text-sm text-vit wrap-anywhere'}>
            {message.text}
          </p>
        )}
      </div>

      <ConfirmDialog
        open={dialog?.kind === 'import'}
        onClose={close}
        onConfirm={() => {
          if (dialog?.kind !== 'import') return;
          actions.importData({ db: dialog.db });
          setMessage({ tone: 'ok', text: `Imported ${dialog.fileName}.` });
        }}
        title="Replace your data with this backup?"
        description={dialog?.kind === 'import' && <ImportSummary current={db} backup={dialog.db} fileName={dialog.fileName} />}
        confirmLabel="Replace my data"
      />
      <ConfirmDialog
        open={dialog?.kind === 'demo'}
        onClose={close}
        onConfirm={loadDemo}
        title="Replace your data with demo data?"
        description="Everything you have entered will be deleted. Export a backup first if you want to keep it."
        confirmLabel="Load demo data"
      />
      <ConfirmDialog
        open={dialog?.kind === 'clear'}
        onClose={close}
        onConfirm={() => {
          actions.clearAll();
          setMessage({ tone: 'ok', text: 'All data cleared.' });
        }}
        title="Clear all data?"
        description="Every habit, course, workout, meal, problem and track will be deleted, along with your XP, streak and settings. This cannot be undone unless you have a backup."
        confirmLabel="Clear everything"
      />
    </Card>
  );
}

function ImportSummary({ current, backup, fileName }: { current: Database; backup: Database; fileName: string }) {
  return (
    <>
      <p className="wrap-anywhere">
        {fileName} belongs to {backup.settings.playerName}{backup.meta.isDemo && ' and contains demo data'}. Everything in the
        app now, including settings, will be replaced.
      </p>
      <table className="tabular mt-3 w-full">
        <thead>
          <tr>
            <th scope="col" className="py-1 text-left font-normal"><span className="sr-only">Item</span></th>
            <th scope="col" className="py-1 text-right font-normal">Now</th>
            <th scope="col" className="py-1 text-right font-normal">Backup</th>
          </tr>
        </thead>
        <tbody>
          {COUNTS.map(({ label, of }) => (
            <tr key={label} className="border-t border-line">
              <th scope="row" className="py-1 text-left font-normal">{label}</th>
              <td className="py-1 text-right">{of(current)}</td>
              <td className="py-1 text-right text-ink">{of(backup)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
