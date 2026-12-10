import { useSyncExternalStore } from 'react';
import { isNoSignal, isOnline, subscribeConnectivity } from '../lib/connectivity';

/** Whether we can reach our server right now (see lib/connectivity.ts for how it's decided). */
export function useConnectivity(): boolean {
  return useSyncExternalStore(subscribeConnectivity, isOnline);
}

/** Whether the public demo's "No signal" switch is on. */
export function useNoSignal(): boolean {
  return useSyncExternalStore(subscribeConnectivity, isNoSignal);
}
