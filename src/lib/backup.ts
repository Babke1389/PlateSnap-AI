import { useEffect, useRef } from 'react';
import { downloadBackup, uploadBackup } from '../community/api';
import { useAuth } from './auth';
import { hydrate, snapshotState, useStore } from './store';
import { AppState } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

export async function backupNow(state: AppState): Promise<string> {
  return uploadBackup(snapshotState(state));
}

export async function fetchBackup(): Promise<{ state: AppState; updatedAt: string } | null> {
  const b = await downloadBackup();
  if (!b || !b.data || typeof b.data !== 'object') return null;
  return { state: hydrate(b.data as Partial<AppState>), updatedAt: b.updated_at };
}

// While signed in, back up at most once a day in the background.
export function useAutoBackup() {
  const { user } = useAuth();
  const store = useStore();
  const running = useRef(false);
  const last = store.lastBackupAt;

  useEffect(() => {
    if (!user || store.isLoading || running.current) return;
    if (last && Date.now() - new Date(last).getTime() < DAY_MS) return;
    if (!store.onboardingComplete) return;
    running.current = true;
    backupNow(store)
      .then((at) => store.update((s) => ({ ...s, lastBackupAt: at })))
      .catch(() => {})
      .finally(() => {
        running.current = false;
      });
    // Re-check when the user or the last backup time changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, last, store.isLoading]);
}
