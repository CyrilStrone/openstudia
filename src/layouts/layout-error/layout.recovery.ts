const RECOVERY_FLAG = 'openstudia:cache-recovery';

/** Removes the service worker and its caches without touching IndexedDB or app data. */
export async function clearAppCache() {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.allSettled(registrations.map((registration) => registration.unregister()));
    }
  } catch {
    // A broken service worker must not stop the cache cleanup or the reload.
  }

  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.allSettled(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Cache storage can be unavailable in private windows.
  }
}

/** Reloads with a throwaway query param so the old document cache is skipped. */
function reloadWithCacheBust() {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('_reset', String(Date.now()));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
}

/**
 * Manual recovery from the error screen. The reload always runs, even when the
 * service worker or cache cleanup hangs, so the button never looks dead.
 */
export async function resetCacheAndReload() {
  try {
    sessionStorage.removeItem(RECOVERY_FLAG);
  } catch {
    // Storage can be blocked; the reload still clears the page.
  }

  try {
    await Promise.race([clearAppCache(), new Promise((resolve) => setTimeout(resolve, 1500))]);
  } finally {
    reloadWithCacheBust();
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
    reloadWithCacheBust();
  }
}
