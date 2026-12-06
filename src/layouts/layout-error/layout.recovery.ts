const RECOVERY_FLAG = 'openstudia:cache-recovery';

/** Removes the service worker and its caches without touching IndexedDB or app data. */
export async function clearAppCache() {
  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));
  }

  if (typeof caches !== 'undefined') {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
}

export function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|error loading dynamically imported module/i.test(
    message,
  );
}

/**
 * A deployment replaces hashed chunks, so a cached page can fail to load its
 * next route chunk. Clear the stale cache once and reload; the flag prevents a
 * reload loop when the network or the build itself is broken.
 */
export async function recoverFromStaleCache() {
  try {
    if (sessionStorage.getItem(RECOVERY_FLAG)) return;
    sessionStorage.setItem(RECOVERY_FLAG, '1');
  } catch {
    // Storage can be blocked; still try one recovery.
  }

  try {
    await clearAppCache();
  } finally {
    window.location.reload();
  }
}
