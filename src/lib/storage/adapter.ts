import type { Database } from '../types';

/**
 * Persistence boundary. Async on purpose, so a cloud backend can replace localStorage without
 * touching the store or any component.
 */
export interface StorageAdapter {
  /** null when nothing has been saved yet. Rejects if saved data exists but cannot be read. */
  load(): Promise<Database | null>;
  save(db: Database): Promise<void>;
  clear(): Promise<void>;
  /** Optional: called when another tab or device changes the data. Returns an unsubscribe. */
  subscribe?(onChange: () => void): () => void;
}
