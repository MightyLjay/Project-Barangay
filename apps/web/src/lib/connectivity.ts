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
/** After a failed check with the phone online: try again soon, then less often (10 s … 2 min). */
const RETRY_FIRST_MS = 10_000;

let online = typeof navigator === 'undefined' ? true : navigator.onLine;
const listeners = new Set<() => void>();
let started = false;
let retryDelay = RETRY_FIRST_MS;
let retryTimer: number | undefined;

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
  // A failed request with the phone online starts the quick re-checks too (unless they are
  // already running), so the app doesn't sit "offline" until the 2-minute timer.
  if (reachable) scheduleRetry(true);
  else if (navigator.onLine && retryTimer === undefined) scheduleRetry(false);
}

export async function checkConnectivity(): Promise<boolean> {
  if (!navigator.onLine) {
    setOnline(false);
    return false;
  }
  const reachable = await pingServer();
  setOnline(reachable);
  scheduleRetry(reachable);
  return reachable;
}

/**
 * Signal but no server (a weak connection, or a server still starting up): check again in 10 s,
 * 20 s, 40 s… instead of waiting for the 2-minute timer, so the app recovers by itself quickly.
 */
function scheduleRetry(reachable: boolean) {
  window.clearTimeout(retryTimer);
  retryTimer = undefined;
  if (reachable) {
    retryDelay = RETRY_FIRST_MS;
    return;
  }
  retryTimer = window.setTimeout(() => {
    retryTimer = undefined;
    if (document.visibilityState === 'visible') void checkConnectivity();
  }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, RECHECK_MS);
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
