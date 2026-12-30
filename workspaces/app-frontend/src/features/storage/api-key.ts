let cachedApiKey = '';

export function readApiKey() {
  return cachedApiKey;
}

export function setCachedApiKey(value: string) {
  cachedApiKey = value;
}

export function hasApiKey() {
  return cachedApiKey.length > 0;
}

/** Legacy key from the browser-only storage, used once to seed the server storage. */
export function readLegacyApiKey() {
  if (typeof window === 'undefined') return '';
  return (
    window.sessionStorage.getItem('openstudia:api-key:session') ??
    window.localStorage.getItem('openstudia:api-key:local') ??
    ''
  );
}

export function clearLegacyApiKey() {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem('openstudia:api-key:session');
  window.localStorage.removeItem('openstudia:api-key:local');
}
