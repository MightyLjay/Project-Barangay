import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { isOpen } from '../lib/help';

/** Requests for help made on this phone that still need attention, newest first. */
export function useOpenHelpRequests() {
  return (
    useLiveQuery(async () => {
      const all = await db.helpRequests.orderBy('createdAt').reverse().toArray();
      return all.filter((r) => r.delivery !== 'rejected' && isOpen(r.status));
    }) ?? []
  );
}

/** One request, or null once loaded if it isn't on this phone. */
export function useHelpRequest(id: string | undefined) {
  const result = useLiveQuery(
    async () => ({ request: id ? ((await db.helpRequests.get(id)) ?? null) : null }),
    [id],
  );
  return { loaded: result !== undefined, request: result?.request ?? null };
}
