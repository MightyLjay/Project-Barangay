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
import { deviceHeader, ensureDevice } from './device';
import { enqueue, flushOutbox, onSettled } from './outbox';

/**
 * The resident's identity, profile and "I'm Safe" check-ins. Everything is saved on the phone
 * first and queued for the server, so it all works with no signal.
 */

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
  await db.transaction('rw', [db.profile, db.outbox, db.device], async () => {
    const existing = await db.profile.get('me');
    // The same identity a help request may already have created: registering then upgrades
    // that quiet record on the server instead of making a second one.
    const device = await ensureDevice();
    const profile: LocalProfile = {
      key: 'me',
      id: device.id,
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

/** True when this person agreed to an older version of the privacy notice than the app shows. */
export function needsNewConsent(profile: LocalProfile | undefined): boolean {
  return Boolean(profile?.consentVersion) && profile?.consentVersion !== PRIVACY_NOTICE_VERSION;
}

/** "I agree" to a changed privacy notice: the profile is re-sent with the new version and time. */
export async function acceptPrivacyNotice(): Promise<void> {
  const existing = await db.profile.get('me');
  if (!existing) return;
  const { displayName, barangayId, phone, smsAlerts, household, language } = existing;
  await saveProfile(
    { displayName, barangayId, phone, smsAlerts, household, language },
    new Date().toISOString(),
  );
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
 * Help requests already received stay with responders, without the name and phone number.
 */
export async function eraseMyData(): Promise<void> {
  const headers = await deviceHeader();
  if (headers['x-device-token']) {
    try {
      await apiFetch('/residents/me', { method: 'DELETE', headers });
    } catch (error) {
      // 401 = the server never got anything from this phone; nothing to erase there.
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  }
  const tables = [db.profile, db.checkIns, db.outbox, db.device, db.helpRequests];
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((table) => table.clear()));
  });
}
