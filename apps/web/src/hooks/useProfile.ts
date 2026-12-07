import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';

/** The person registered on this phone, if any. `loaded` is false while IndexedDB is read. */
export function useProfile() {
  const result = useLiveQuery(async () => ({ profile: await db.profile.get('me') }));
  return { loaded: result !== undefined, profile: result?.profile };
}

/** How many queued actions are still waiting to be sent, and since when. */
export function usePendingOutbox() {
  return (
    useLiveQuery(async () => {
      const pending = await db.outbox.where('state').equals('pending').sortBy('createdAt');
      return { count: pending.length, oldest: pending[0]?.createdAt ?? null };
    }) ?? { count: 0, oldest: null }
  );
}
