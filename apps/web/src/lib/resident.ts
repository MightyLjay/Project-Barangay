import {
  PRIVACY_NOTICE_VERSION,
  type CheckInInput,
  type CheckInStatus,
  type HouseholdMember,
  type Language,
  type ResidentProfileInput,
} from '@barangay/shared';
import { apiFetch, ApiError } from './api';
import { db, type LocalCheckIn, type LocalProfile } from './db';
import { enqueue, flushOutbox, onSettled } from './outbox';

/**
 * The resident's identity, profile and "I'm Safe" check-ins. Everything is saved on the phone
 * first and queued for the server, so it all works with no signal.
 */

/** 32 random bytes, base64url — the phone's half of the device token. */
function newSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

export type ProfileForm = {
  displayName: string;
  barangayId: number;
  phone: string | null;
  smsAlerts: boolean;
  household: HouseholdMember[];
  language: Language;
};

function toServerProfile(profile: LocalProfile): ResidentProfileInput {
  return {
    id: profile.id,
    displayName: profile.displayName,
    barangayId: profile.barangayId,
    phone: profile.phone,
    language: profile.language,
    consentVersion: profile.consentVersion,
    consentAt: profile.consentAt,
    smsAlerts: profile.smsAlerts,
    household: profile.household,
  };
}

/**
 * Creates or updates the profile. The first save also creates this phone's identity.
 * `consentAt` is set when the person accepted the privacy notice on the previous screen.
 */
export async function saveProfile(form: ProfileForm, consentAt?: string): Promise<void> {
  await db.transaction('rw', [db.profile, db.outbox], async () => {
    const existing = await db.profile.get('me');
    const profile: LocalProfile = {
      key: 'me',
      id: existing?.id ?? crypto.randomUUID(),
      secret: existing?.secret ?? newSecret(),
      consentVersion: consentAt ? PRIVACY_NOTICE_VERSION : (existing?.consentVersion ?? ''),
      consentAt: consentAt ?? existing?.consentAt ?? new Date().toISOString(),
      registered: existing?.registered ?? false,
      ...form,
    };
    await db.profile.put(profile);
    // Only the latest profile matters: drop older unsent copies (each one is a full replace).
    await db.outbox
      .where('type')
      .equals('resident.upsert')
      .and((op) => op.state === 'pending')
      .delete();
    await enqueue('resident.upsert', toServerProfile(profile));
  });
  void flushOutbox();
}

export type SafePerson = { memberId: string | null; personName: string };

/** "We are safe": one check-in per person ticked, sent together. */
export async function markSafe(options: {
  status: CheckInStatus;
  facilityId: number | null;
  people: SafePerson[];
}): Promise<string> {
  const groupId = crypto.randomUUID();
  const now = new Date();
  await db.transaction('rw', [db.checkIns, db.outbox], async () => {
    for (const person of options.people) {
      const local: LocalCheckIn = {
        id: crypto.randomUUID(),
        groupId,
        memberId: person.memberId,
        personName: person.personName,
        status: options.status,
        facilityId: options.status === 'evacuated' ? options.facilityId : null,
        createdAt: now.getTime(),
        delivery: 'queued',
      };
      await db.checkIns.put(local);
      const data: CheckInInput = {
        id: local.id,
        memberId: local.memberId,
        status: local.status,
        facilityId: local.facilityId,
        at: now.toISOString(),
      };
      await enqueue('check_in.create', data);
    }
  });
  void flushOutbox();
  return groupId;
}

onSettled('resident.upsert', async (_op, result) => {
  if (result.status !== 'rejected') await db.profile.update('me', { registered: true });
});

onSettled('check_in.create', async (op, result) => {
  const { id } = op.data as CheckInInput;
  await db.checkIns.update(id, { delivery: result.status === 'rejected' ? 'rejected' : 'sent' });
});

/**
 * "Remove my information": erase it on the server (if it ever got there), then on this phone.
 * Needs signal — the server must confirm before we forget the device token.
 */
export async function eraseMyData(): Promise<void> {
  const profile = await db.profile.get('me');
  if (!profile) return;
  try {
    await apiFetch('/residents/me', {
      method: 'DELETE',
      headers: { 'x-device-token': `${profile.id}.${profile.secret}` },
    });
  } catch (error) {
    // 401 = the server never got this profile; nothing to erase there.
    if (!(error instanceof ApiError && error.status === 401)) throw error;
  }
  await db.transaction('rw', [db.profile, db.checkIns, db.outbox], async () => {
    await Promise.all([db.profile.clear(), db.checkIns.clear(), db.outbox.clear()]);
  });
}
