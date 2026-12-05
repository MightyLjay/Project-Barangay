import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';

/**
 * Reference data saved on the phone. Re-renders automatically when a sync replaces it.
 * `loaded` is false only for the first instant while IndexedDB is being read.
 */
export function useReference() {
  const data = useLiveQuery(async () => {
    const [meta, barangays, facilities, hotlines] = await Promise.all([
      db.meta.get('reference'),
      db.barangays.orderBy('name').toArray(),
      db.facilities.toArray(),
      db.hotlines.toArray(),
    ]);
    return { meta, barangays, facilities, hotlines };
  });
  return {
    loaded: data !== undefined,
    meta: data?.meta,
    barangays: data?.barangays ?? [],
    facilities: data?.facilities ?? [],
    hotlines: data?.hotlines ?? [],
  };
}

/** The current time, updated every `intervalMs` — keeps "5 minutes ago" labels honest. */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
