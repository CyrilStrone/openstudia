import { DEFAULT_APPEARANCE, writeStoredAppearance } from '@local/features/appearance/appearance.storage';
import { InstalledPackSchema, InstalledTestSetSchema, PackAttemptSchema } from '@local/features/packs/packs.schema';
import { PracticeSessionSchema } from '@local/features/practice/practice.schema';
import type { AppSettings } from '@local/features/settings/settings.schema';

import type { AppState } from '@openstudia/contracts';
import {
  createCollection,
  createIndexedDB,
  type IndexedDBInstance,
  indexedDBCollectionOptions,
  localStorageCollectionOptions,
} from '@tanstack/react-db';

import { getState } from '../api/api.client';
import { AppSettingsSchema, createDefaultSettings } from '../settings/settings.schema';

function createSettingsCollection() {
  return createCollection(
    localStorageCollectionOptions({
      storageKey: 'openstudia:settings:v1',
      schema: AppSettingsSchema,
      getKey: (item) => item.id,
    }),
  );
}

function createPacksCollection(db: IndexedDBInstance) {
  return createCollection(
    indexedDBCollectionOptions({
      db,
      name: 'packs',
      schema: InstalledPackSchema,
      getKey: (item) => item.id,
    }),
  );
}

function createPackTestSetsCollection(db: IndexedDBInstance) {
  return createCollection(
    indexedDBCollectionOptions({
      db,
      name: 'pack-test-sets',
      schema: InstalledTestSetSchema,
      getKey: (item) => item.key,
    }),
  );
}

function createPackAttemptsCollection(db: IndexedDBInstance) {
  return createCollection(
    indexedDBCollectionOptions({
      db,
      name: 'pack-attempts',
      schema: PackAttemptSchema,
      getKey: (item) => item.id,
    }),
  );
}

function createPracticeSessionsCollection(db: IndexedDBInstance) {
  return createCollection(
    indexedDBCollectionOptions({
      db,
      name: 'practice-sessions',
      schema: PracticeSessionSchema,
      getKey: (item) => item.id,
    }),
  );
}

export type SettingsCollection = ReturnType<typeof createSettingsCollection>;
export type PacksCollection = ReturnType<typeof createPacksCollection>;
export type PackTestSetsCollection = ReturnType<typeof createPackTestSetsCollection>;
export type PackAttemptsCollection = ReturnType<typeof createPackAttemptsCollection>;
export type PracticeSessionsCollection = ReturnType<typeof createPracticeSessionsCollection>;

export interface AppStorage {
  db: IndexedDBInstance;
  settings: SettingsCollection;
  packs: PacksCollection;
  packTestSets: PackTestSetsCollection;
  packAttempts: PackAttemptsCollection;
  practiceSessions: PracticeSessionsCollection;
}

export const syncMeta = { revision: 0, applying: false };

let storagePromise: Promise<AppStorage> | null = null;

function readLegacySettings() {
  try {
    const raw = window.localStorage.getItem('english-coach:settings:v1');
    if (!raw) return null;

    const parsed = JSON.parse(raw) as { 's:app'?: { data?: Record<string, unknown> } };
    const data = parsed['s:app']?.data;
    if (!data) return null;

    const result = AppSettingsSchema.safeParse({
      ...createDefaultSettings(),
      ...data,
      id: 'app',
    });

    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

async function replaceRows<T extends { id: string }>(
  collection: {
    delete(keys: string[]): { when(state: 'settled'): Promise<unknown> };
    insert(values: T[]): { when(state: 'settled'): Promise<unknown> };
    toArray: T[];
  },
  next: T[],
) {
  const current = collection.toArray;
  if (current.length > 0) await collection.delete(current.map((row) => row.id)).when('settled');
  if (next.length > 0) await collection.insert(next).when('settled');
}

async function replaceTestSets(storage: AppStorage, next: AppState['packTestSets']) {
  const current = storage.packTestSets.toArray;
  if (current.length > 0) {
    await storage.packTestSets.delete(current.map((row) => row.key)).when('settled');
  }
  if (next.length > 0) await storage.packTestSets.insert(next).when('settled');
}

async function replaceSettings(storage: AppStorage, next: AppSettings) {
  const existing = storage.settings.get('app');
  if (existing) {
    await storage.settings
      .update('app', (draft) => {
        Object.assign(draft, next);
      })
      .when('settled');
  } else {
    await storage.settings.insert(next).when('settled');
  }
}

async function clearCollections(storage: AppStorage) {
  await replaceRows(storage.packs, []);
  await replaceTestSets(storage, []);
  await replaceRows(storage.packAttempts, []);
  await replaceRows(storage.practiceSessions, []);
}

async function applyState(storage: AppStorage, state: AppState) {
  await replaceSettings(storage, state.settings);
  await replaceRows(storage.packs, state.packs);
  await replaceTestSets(storage, state.packTestSets);
  await replaceRows(storage.packAttempts, state.packAttempts);
  await replaceRows(storage.practiceSessions, state.practiceSessions);
  writeStoredAppearance(state.appearance);
}

async function resetToDefaults(storage: AppStorage) {
  await clearCollections(storage);
  await replaceSettings(storage, createDefaultSettings());
  writeStoredAppearance(DEFAULT_APPEARANCE);
}

async function initStorage(): Promise<AppStorage> {
  const db = await createIndexedDB({
    name: 'openstudia',
    version: 2,
    stores: ['packs', 'pack-test-sets', 'pack-attempts', 'practice-sessions'],
  });

  const settings = createSettingsCollection();
  const packs = createPacksCollection(db);
  const packTestSets = createPackTestSetsCollection(db);
  const packAttempts = createPackAttemptsCollection(db);
  const practiceSessions = createPracticeSessionsCollection(db);

  await Promise.all([
    settings.preload(),
    packs.preload(),
    packTestSets.preload(),
    packAttempts.preload(),
    practiceSessions.preload(),
  ]);

  const legacyAttempts = packAttempts.toArray.filter((row) => !PackAttemptSchema.safeParse(row).success);
  if (legacyAttempts.length > 0) {
    await packAttempts.delete(legacyAttempts.map((row) => row.id)).when('settled');
  }

  if (!settings.get('app')) {
    await settings.insert(readLegacySettings() ?? createDefaultSettings()).when('settled');
  }

  window.localStorage.removeItem('english-coach:settings:v1');

  const storage: AppStorage = { db, packAttempts, packs, packTestSets, practiceSessions, settings };
  const server = await getState();
  syncMeta.revision = server.revision;
  if (server.state) {
    await applyState(storage, server.state);
  } else {
    await resetToDefaults(storage);
  }

  return storage;
}

export function getAppStorage(): Promise<AppStorage> {
  if (!storagePromise) {
    storagePromise = initStorage().catch((error) => {
      storagePromise = null;
      throw error;
    });
  }

  return storagePromise;
}

export async function applyLocalState(state: AppState) {
  const storage = await getAppStorage();
  syncMeta.applying = true;
  try {
    await applyState(storage, state);
  } finally {
    syncMeta.applying = false;
  }
}

export async function clearLocalAppData() {
  try {
    const storage = await getAppStorage();
    await clearCollections(storage).catch(() => undefined);
    storage.settings.utils.clearStorage();
  } catch {
    // Ignore storage cleanup errors on logout.
  }
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (
        key.startsWith('openstudia:git-sync') ||
        key.startsWith('english-coach:git-sync') ||
        key === 'openstudia:settings:v1' ||
        key === 'openstudia:active-subject' ||
        key === 'openstudia:theme' ||
        key === 'openstudia:primary' ||
        key === 'openstudia:ui-preferences:v1' ||
        key === 'openstudia:content-source:v1'
      ) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore.
  }
  await new Promise<void>((resolve) => {
    const request = window.indexedDB.deleteDatabase('openstudia');
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

export type { AppSettings };
