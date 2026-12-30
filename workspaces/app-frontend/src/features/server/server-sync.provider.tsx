import { readStoredAppearance } from '@local/features/appearance/appearance.storage';
import { InstalledPackSchema, InstalledTestSetSchema, PackAttemptSchema } from '@local/features/packs/packs.schema';
import { PracticeSessionSchema } from '@local/features/practice/practice.schema';
import { subscribeStateChanges } from '@local/features/storage/state-events';
import { applyLocalState, syncMeta } from '@local/features/storage/storage.collections';
import { useStorage } from '@local/features/storage/storage.provider';

import { type AppState, AppStateSchema, type StateResponse } from '@openstudia/contracts';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { z } from 'zod';

import { ApiError, saveState } from '../api/api.client';

const SAVE_DELAY_MS = 1200;
const RETRY_DELAY_MS = 5000;

export interface StateConflict {
  local: AppState;
  remote: StateResponse;
}

interface ServerSyncContextValue {
  saving: boolean;
  error: string | null;
  conflict: StateConflict | null;
  retry: () => void;
  resolveUseRemote: () => Promise<void>;
  resolveUseLocal: () => Promise<void>;
}

const ServerSyncContext = createContext<ServerSyncContextValue | null>(null);

export function ProviderServerSync({ children }: PropsWithChildren) {
  const storage = useStorage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<StateConflict | null>(null);

  const timerRef = useRef<number | null>(null);
  const retryRef = useRef<number | null>(null);
  const savingRef = useRef(false);
  const pendingRef = useRef(false);
  const conflictRef = useRef<StateConflict | null>(null);
  conflictRef.current = conflict;

  const buildState = useCallback(
    () =>
      AppStateSchema.parse({
        settings: storage.settings.get('app'),
        appearance: readStoredAppearance(),
        packs: z.array(InstalledPackSchema).parse(storage.packs.toArray),
        packTestSets: z.array(InstalledTestSetSchema).parse(storage.packTestSets.toArray),
        packAttempts: z.array(PackAttemptSchema).parse(storage.packAttempts.toArray),
        practiceSessions: z.array(PracticeSessionSchema).parse(storage.practiceSessions.toArray),
      }),
    [storage],
  );

  const persist = useCallback(
    async (override?: { state: AppState; baseRevision: number }) => {
      if (savingRef.current) {
        pendingRef.current = true;
        return;
      }
      if (conflictRef.current) return;

      const state = override?.state ?? buildState();
      const baseRevision = override?.baseRevision ?? syncMeta.revision;

      savingRef.current = true;
      setSaving(true);
      try {
        const response = await saveState({ baseRevision, state });
        syncMeta.revision = response.revision;
        setError(null);
      } catch (reason) {
        if (reason instanceof ApiError && reason.code === 'STATE_CONFLICT') {
          const body = reason.body as { current?: StateResponse } | undefined;
          if (body?.current) {
            setConflict({ local: state, remote: body.current });
          } else {
            setError(reason.message);
          }
        } else {
          setError(reason instanceof Error ? reason.message : String(reason));
          if (retryRef.current !== null) window.clearTimeout(retryRef.current);
          retryRef.current = window.setTimeout(() => {
            retryRef.current = null;
            setError(null);
            void persist();
          }, RETRY_DELAY_MS);
        }
      } finally {
        savingRef.current = false;
        setSaving(false);
        if (pendingRef.current && !conflictRef.current) {
          pendingRef.current = false;
          void persist();
        }
      }
    },
    [buildState],
  );

  const schedule = useCallback(() => {
    if (syncMeta.applying) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void persist();
    }, SAVE_DELAY_MS);
  }, [persist]);

  useEffect(() => {
    const subscriptions = [
      storage.settings.subscribeChanges(() => schedule()),
      storage.packs.subscribeChanges(() => schedule()),
      storage.packTestSets.subscribeChanges(() => schedule()),
      storage.practiceSessions.subscribeChanges(() => schedule()),
      storage.packAttempts.subscribeChanges(() => schedule()),
    ];
    const unsubscribeEvents = subscribeStateChanges(schedule);
    return () => {
      for (const subscription of subscriptions) subscription.unsubscribe();
      unsubscribeEvents();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (retryRef.current !== null) window.clearTimeout(retryRef.current);
    };
  }, [schedule, storage]);

  useEffect(() => {
    if (syncMeta.revision === 0) schedule();
  }, [schedule]);

  const retry = useCallback(() => {
    setError(null);
    void persist();
  }, [persist]);

  const resolveUseRemote = useCallback(async () => {
    const current = conflictRef.current;
    if (!current) return;
    if (!current.remote.state) {
      setConflict(null);
      return;
    }
    await applyLocalState(current.remote.state);
    syncMeta.revision = current.remote.revision;
    setConflict(null);
  }, []);

  const resolveUseLocal = useCallback(async () => {
    const current = conflictRef.current;
    if (!current) return;
    setConflict(null);
    conflictRef.current = null;
    await persist({ state: current.local, baseRevision: current.remote.revision });
  }, [persist]);

  return (
    <ServerSyncContext.Provider value={{ saving, error, conflict, retry, resolveUseRemote, resolveUseLocal }}>
      {children}
    </ServerSyncContext.Provider>
  );
}

export function useServerSync() {
  const context = useContext(ServerSyncContext);
  if (!context) throw new Error('useServerSync must be used within ProviderServerSync');
  return context;
}
