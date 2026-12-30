const STATE_EVENT = 'openstudia:state-change';

export function notifyStateChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(STATE_EVENT));
}

export function subscribeStateChanges(listener: () => void) {
  window.addEventListener(STATE_EVENT, listener);
  return () => window.removeEventListener(STATE_EVENT, listener);
}
