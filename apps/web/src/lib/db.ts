import Dexie, { type EntityTable } from 'dexie';
import type {
  Barangay,
  CheckInStatus,
  Facility,
  HouseholdMember,
  Hotline,
  Incident,
  Language,
  Organization,
} from '@barangay/shared';

/**
 * Everything the app keeps on the phone, in IndexedDB (via Dexie).
 *
 * Reference data (barangays, facilities, hotlines) is a copy of the server's `/bootstrap`
 * response, replaced whole on every successful refresh. Screens read from here — never straight
 * from the network — so they look the same with or without signal.
 *
 * Things the person does (profile, check-ins, help requests) are saved here first, together
 * with an `outbox` entry that the sync engine sends when it can (DESIGN §7).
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

/** The person using this phone. There is at most one, stored under key "me". */
export type LocalProfile = {
  key: 'me';
  /** Made on this phone; also the resident id on the server. */
  id: string;
  /** Random secret made on this phone. Only its hash is on the server. Never shown or logged. */
  secret: string;
  displayName: string;
  barangayId: number;
  phone: string | null;
  language: Language;
  consentVersion: string;
  consentAt: string;
  smsAlerts: boolean;
  household: HouseholdMember[];
  /** True once the server has accepted this profile at least once. */
  registered: boolean;
};

export type OutboxState = 'pending' | 'rejected';

export type OutboxOp = {
  opId: string;
  type: string;
  data: unknown;
  createdAt: number;
  state: OutboxState;
  attempts: number;
  /** Don't retry before this time (ms) — exponential backoff with jitter. */
  nextAttemptAt: number;
  /** Why the server refused it (state "rejected"). */
  reason?: string;
};

/** Delivery state shown next to anything the person sent. */
export type DeliveryState = 'queued' | 'sent' | 'rejected';

export type LocalCheckIn = {
  id: string;
  /** Check-ins sent together with one tap share a group. */
  groupId: string;
  memberId: string | null;
  personName: string;
  status: CheckInStatus;
  facilityId: number | null;
  createdAt: number;
  delivery: DeliveryState;
};

export const db = new Dexie('barangay') as Dexie & {
  meta: EntityTable<MetaRecord, 'key'>;
  barangays: EntityTable<Barangay, 'id'>;
  facilities: EntityTable<Facility, 'id'>;
  hotlines: EntityTable<Hotline, 'id'>;
  profile: EntityTable<LocalProfile, 'key'>;
  outbox: EntityTable<OutboxOp, 'opId'>;
  checkIns: EntityTable<LocalCheckIn, 'id'>;
};

// Only indexed fields are listed; every other field is stored too.
db.version(1).stores({
  meta: 'key',
  barangays: 'id, name',
  facilities: 'id, kind, barangayId',
  hotlines: 'id, barangayId',
});

// Step 4: the person's profile, the outbox, and their check-ins.
db.version(2).stores({
  profile: 'key',
  outbox: 'opId, createdAt, state, type',
  checkIns: 'id, groupId, createdAt',
});
