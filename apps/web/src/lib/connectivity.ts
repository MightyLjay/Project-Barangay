import { pingServer } from './api';

/**
 * One shared answer to "can we reach our server right now?" for the whole app.
 *
 * navigator.onLine is only a hint: false means definitely offline, but true can be a lie
 * (Wi-Fi with no internet). So when it says true we confirm with a tiny /health request.
 * Checks happen on open, when the network comes back, when the app returns to the foreground,
 * and on a slow timer — never while hidden, to save battery and load. Any real API call also
 * reports what it saw, so the banner reacts as soon as a request fails or succeeds.
 */

const RECHECK_MS = 2 * 60 * 1000;

let online = typeof navigator === 'undefined' ? true : navigator.onLine;
const listeners = new Set<() => void>();
let started = false;

function setOnline(value: boolean) {
  if (value === online) return;
  online = value;
  for (const listener of listeners) listener();
}

export function isOnline(): boolean {
  return online;
}

export function subscribeConnectivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Called by API helpers: a response arrived (true) or the network failed (false). */
export function reportReachable(reachable: boolean) {
  setOnline(reachable && navigator.onLine);
}

export async function checkConnectivity(): Promise<boolean> {
  if (!navigator.onLine) {
    setOnline(false);
    return false;
  }
  const reachable = await pingServer();
  setOnline(reachable);
  return reachable;
}

export function startConnectivityMonitor() {
  if (started) return;
  started = true;
  const checkIfVisible = () => {
    if (document.visibilityState === 'visible') void checkConnectivity();
  };
  window.addEventListener('online', () => void checkConnectivity());
  window.addEventListener('offline', () => setOnline(false));
  document.addEventListener('visibilitychange', checkIfVisible);
  window.setInterval(checkIfVisible, RECHECK_MS);
  void checkConnectivity();
}
