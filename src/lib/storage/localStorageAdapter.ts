import type { Database } from '../types';
import type { StorageAdapter } from './adapter';
import { parseDatabase } from './schema';

export const STORAGE_KEY = 'student-os:v1';
/** Unreadable data is copied here before anything can overwrite it. */
export const RESCUE_KEY = 'student-os:v1:unreadable';

export class LocalStorageAdapter implements StorageAdapter {
  async load(): Promise<Database | null> {
    const text = window.localStorage.getItem(STORAGE_KEY);
    if (text === null) return null;
    let error = 'The saved data is not valid JSON.';
    try {
      const result = parseDatabase(JSON.parse(text));
      if (result.ok) return result.db;
      error = result.error;
    } catch {
      // fall through to the rescue copy
    }
    window.localStorage.setItem(RESCUE_KEY, text);
    throw new Error(error);
  }

  async save(db: Database): Promise<void> {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  async clear(): Promise<void> {
    window.localStorage.removeItem(STORAGE_KEY);
  }

  subscribe(onChange: () => void): () => void {
    const listener = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue !== null) onChange();
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }
}
