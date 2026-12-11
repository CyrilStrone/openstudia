import { logger } from '@local/core/logger';
import type { AppStorage } from '@local/features/storage/storage.collections';

import {
  type InstalledPack,
  type InstalledTestSet,
  type ManifestPack,
  ManifestSchema,
  PackConfigSchema,
  TestSetSchema,
} from './packs.schema';
import { sectionClozeOptionError } from './packs.validation';

const SOURCE_KEY = 'openstudia:content-source:v1';

export function defaultManifestUrl() {
  return new URL('content/manifest.json', new URL(import.meta.env.BASE_URL, window.location.origin)).toString();
}

export function readContentSource() {
  const saved = window.localStorage.getItem(SOURCE_KEY);
  return saved || defaultManifestUrl();
}

export function writeContentSource(url: string) {
  window.localStorage.setItem(SOURCE_KEY, url);
}

function resolveUrl(base: string, path: string) {
  return new URL(path, base).toString();
}

const FETCH_TIMEOUT_MS = 15_000;

function fetchErrorMessage(reason: unknown, url: string) {
  if (reason instanceof DOMException && (reason.name === 'TimeoutError' || reason.name === 'AbortError')) {
    return `Request timed out after ${FETCH_TIMEOUT_MS / 1000}s: ${url}`;
  }

  if (reason instanceof TypeError) {
    return `Network request failed: ${url}`;
  }

  return `Request failed: ${url} (${reason instanceof Error ? reason.message : String(reason)})`;
}

async function fetchText(url: string) {
  let response: Response;

  try {
    response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  } catch (reason) {
    const message = fetchErrorMessage(reason, url);
    logger.error(message, reason);
    throw new Error(message);
  }

  if (!response.ok) {
    const message = `HTTP ${response.status} ${response.statusText || 'error'}: ${url}`;
    logger.error(message);
    throw new Error(message);
  }

  return response.text();
}

async function fetchJson(url: string) {
  const text = await fetchText(url);

  try {
    return JSON.parse(text);
  } catch (reason) {
    const message = `Invalid JSON: ${url}`;
    logger.error(message, reason);
    throw new Error(message);
  }
}

export async function loadManifest(sourceUrl: string) {
  const manifest = ManifestSchema.parse(await fetchJson(sourceUrl));
  return manifest;
}

export async function installPack(storage: AppStorage, sourceUrl: string, entry: ManifestPack) {
  const packUrl = resolveUrl(sourceUrl, entry.packUrl);
  const config = PackConfigSchema.parse(await fetchJson(packUrl));
  if (config.id !== entry.id) throw new Error(`Manifest pack "${entry.id}" points to "${config.id}".`);
  if (config.version !== entry.version) {
    throw new Error(`Manifest version ${entry.version} does not match pack ${config.version}.`);
  }

  const theory: Record<string, string> = {};
  await Promise.all(
    config.catalog
      .filter((item) => item.theory)
      .map(async (item) => {
        theory[item.id] = await fetchText(resolveUrl(packUrl, item.theory));
      }),
  );

  const testSets: InstalledTestSet[] = await Promise.all(
    config.catalog.flatMap((item) =>
      item.testSets.map(async (ref) => {
        const data = TestSetSchema.parse(await fetchJson(resolveUrl(packUrl, ref.path)));
        for (const task of data.tasks) {
          if (task.type !== 'cloze') continue;
          for (const blank of task.blanks) {
            const groupError = sectionClozeOptionError(item, blank.options);
            if (groupError) throw new Error(`${data.id}: ${groupError}`);
          }
        }
        const withMode = { ...data, mode: ref.mode };
        return {
          key: `${config.id}:${data.id}`,
          packId: config.id,
          entryId: item.id,
          version: data.version,
          source: 'pack' as const,
          data: withMode,
        };
      }),
    ),
  );

  const existing = storage.packs.get(config.id);
  const now = new Date().toISOString();
  const installed: InstalledPack = {
    appearance: config.appearance,
    config,
    description: config.description,
    id: config.id,
    installedAt: existing?.installedAt ?? now,
    language: config.language,
    sourceUrl,
    tags: config.tags,
    theory,
    theoryLanguage: config.theoryLanguage,
    title: config.title,
    updatedAt: now,
    version: config.version,
  };

  const stalePackSets = storage.packTestSets.toArray.filter(
    (item) => item.packId === config.id && item.source === 'pack',
  );
  if (stalePackSets.length > 0) {
    await storage.packTestSets.delete(stalePackSets.map((item) => item.key)).when('settled');
  }
  if (testSets.length > 0) {
    await storage.packTestSets.insert(testSets).when('settled');
  }

  if (existing) {
    await storage.packs.update(config.id, (draft) => Object.assign(draft, installed)).when('settled');
  } else {
    await storage.packs.insert(installed).when('settled');
  }

  return installed;
}

export async function uninstallPack(storage: AppStorage, packId: string) {
  const testSets = storage.packTestSets.toArray.filter((item) => item.packId === packId);
  const attempts = storage.packAttempts.toArray.filter((item) => item.packId === packId);

  if (testSets.length > 0) await storage.packTestSets.delete(testSets.map((item) => item.key)).when('settled');
  if (attempts.length > 0) await storage.packAttempts.delete(attempts.map((item) => item.id)).when('settled');
  await storage.packs.delete(packId).when('settled');
}
