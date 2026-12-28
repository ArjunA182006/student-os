import type { Database, ISODate } from '../types';
import { parseDatabase, type ParseResult } from './schema';

export const exportJson = (db: Database) => JSON.stringify(db, null, 2);

export const backupFilename = (today: ISODate) => `student-os-backup-${today}.json`;

/** Parses and validates a backup. Nothing is saved: confirm, then call `actions.importData`. */
export function importJson(text: string): ParseResult {
  try {
    return parseDatabase(JSON.parse(text));
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
}

/** Browser only. */
export function downloadBackup(db: Database, today: ISODate): void {
  const url = URL.createObjectURL(new Blob([exportJson(db)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFilename(today);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
