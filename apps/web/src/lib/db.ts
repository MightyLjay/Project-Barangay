import Dexie, { type EntityTable } from 'dexie';
import type { Barangay, Facility, Hotline, Incident, Organization } from '@barangay/shared';

/**
 * Everything the app keeps on the phone, in IndexedDB (via Dexie).
 *
 * Reference data (barangays, facilities, hotlines) is a copy of the server's `/bootstrap`
 * response, replaced whole on every successful refresh. Screens read from here — never straight
 * from the network — so they look the same with or without signal.
 *
 * Schema changes: add a new `db.version(n)` block; never edit an old one once released.
 */

/** Single-row facts stored by key. */
export type MetaRecord = {
  key: 'reference';
  org: Organization;
  incident: Incident | null;
  /** When this phone last downloaded reference data (ms since epoch). */
  fetchedAt: number;
};

export const db = new Dexie('barangay') as Dexie & {
  meta: EntityTable<MetaRecord, 'key'>;
  barangays: EntityTable<Barangay, 'id'>;
  facilities: EntityTable<Facility, 'id'>;
  hotlines: EntityTable<Hotline, 'id'>;
};

// Only indexed fields are listed; every other field is stored too.
db.version(1).stores({
  meta: 'key',
  barangays: 'id, name',
  facilities: 'id, kind, barangayId',
  hotlines: 'id, barangayId',
});
