import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { PRIVACY_NOTICE_VERSION, type ResidentProfileInput } from '@barangay/shared';
import { checkIns, householdMembers, residents } from '../src/db/schema';
import { startTestApp, type TestApp } from './helpers';

let app: TestApp;
beforeAll(async () => {
  app = await startTestApp();
});
afterAll(() => app.close());

/** What a phone generates on first launch. */
function newDevice() {
  const id = randomUUID();
  const secret = randomBytes(32).toString('base64url');
  return { id, secret, token: `${id}.${secret}` };
}

function profile(id: string, overrides: Partial<ResidentProfileInput> = {}): ResidentProfileInput {
  return {
    id,
    displayName: 'Maria Santos',
    barangayId: 1,
    phone: '0917 555 0101',
    language: 'tl',
    consentVersion: PRIVACY_NOTICE_VERSION,
    consentAt: new Date().toISOString(),
    smsAlerts: true,
    household: [],
    ...overrides,
  };
}

function op(type: string, data: unknown) {
  return { opId: randomUUID(), type, data };
}

function checkIn(overrides: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    memberId: null,
    status: 'safe',
    facilityId: null,
    at: new Date().toISOString(),
    ...overrides,
  };
}

describe('registration and I am safe through the outbox', () => {
  it('registers a phone and records check-ins in the same batch', async () => {
    const device = newDevice();
    const child = { id: randomUUID(), name: 'Ana', ageGroup: 'child' as const };
    const ops = [
      op('resident.upsert', profile(device.id, { household: [child] })),
      op('check_in.create', checkIn()),
      op('check_in.create', checkIn({ memberId: child.id })),
    ];
    const res = await app.call('POST', '/sync/push', { device: device.token, body: { ops } });
    expect(res.status).toBe(200);
    expect(res.body.results.map((r: { status: string }) => r.status)).toEqual([
      'applied',
      'applied',
      'applied',
    ]);

    const [row] = await app.db.select().from(residents).where(eq(residents.id, device.id));
    expect(row).toMatchObject({ phone: '+639175550101', smsAlerts: true, language: 'tl' });
    expect(row!.deviceTokenHash).not.toContain(device.secret);

    const rows = await app.db.select().from(checkIns).where(eq(checkIns.residentId, device.id));
    expect(rows.map((r) => r.personName).sort()).toEqual(['Ana', 'Maria Santos']);
    expect(rows.every((r) => r.incidentId !== null && r.barangayId === 1)).toBe(true);
  });

  it('treats a retried batch as success without creating anything twice', async () => {
    const device = newDevice();
    const ops = [op('resident.upsert', profile(device.id)), op('check_in.create', checkIn())];
    await app.call('POST', '/sync/push', { device: device.token, body: { ops } });
    const retry = await app.call('POST', '/sync/push', { device: device.token, body: { ops } });
    expect(retry.body.results.map((r: { status: string }) => r.status)).toEqual([
      'applied',
      'duplicate',
    ]);
    const rows = await app.db.select().from(checkIns).where(eq(checkIns.residentId, device.id));
    expect(rows).toHaveLength(1);
  });

  it('rejects bad ops one by one without blocking the rest', async () => {
    const device = newDevice();
    const res = await app.call('POST', '/sync/push', {
      device: device.token,
      body: {
        ops: [
          op('check_in.create', checkIn()), // before registering
          op('resident.upsert', profile(device.id)),
          op('check_in.create', { id: 'not-a-uuid' }),
          op('teleport', {}),
          op('check_in.create', checkIn({ status: 'evacuated', facilityId: 9999 })),
          op('check_in.create', checkIn({ memberId: randomUUID() })),
          op('check_in.create', checkIn()),
        ],
      },
    });
    expect(
      res.body.results.map((r: { status: string; reason?: string }) => r.reason ?? r.status),
    ).toEqual([
      'not_registered',
      'applied',
      'invalid',
      'unknown_type',
      'unknown_facility',
      'unknown_member',
      'applied',
    ]);
  });

  it('does not let another phone take over a registered id', async () => {
    const device = newDevice();
    await app.call('POST', '/sync/push', {
      device: device.token,
      body: { ops: [op('resident.upsert', profile(device.id))] },
    });
    const impostor = `${device.id}.${randomBytes(32).toString('base64url')}`;
    const res = await app.call('POST', '/sync/push', {
      device: impostor,
      body: { ops: [op('resident.upsert', profile(device.id, { displayName: 'Hacker' }))] },
    });
    expect(res.body.results[0]).toMatchObject({ status: 'rejected', reason: 'device_mismatch' });
  });

  it('requires a device token, and limits batch size', async () => {
    const anonymous = await app.call('POST', '/sync/push', {
      body: { ops: [op('check_in.create', checkIn())] },
    });
    expect(anonymous.status).toBe(401);

    const device = newDevice();
    const tooMany = await app.call('POST', '/sync/push', {
      device: device.token,
      body: { ops: Array.from({ length: 26 }, () => op('check_in.create', checkIn())) },
    });
    expect(tooMany.status).toBe(400);
  });

  it('replaces the household, keeping member ids', async () => {
    const device = newDevice();
    const a = { id: randomUUID(), name: 'Lolo Ben', ageGroup: 'senior' as const };
    const b = { id: randomUUID(), name: 'Jun', ageGroup: 'child' as const };
    await app.call('POST', '/sync/push', {
      device: device.token,
      body: { ops: [op('resident.upsert', profile(device.id, { household: [a, b] }))] },
    });
    const res = await app.call('POST', '/sync/push', {
      device: device.token,
      body: {
        ops: [
          op('resident.upsert', profile(device.id, { household: [{ ...a, name: 'Lolo Benito' }] })),
          op('check_in.create', checkIn({ memberId: b.id })),
        ],
      },
    });
    expect(res.body.results[1]).toMatchObject({ reason: 'unknown_member' });
    const members = await app.db
      .select()
      .from(householdMembers)
      .where(eq(householdMembers.residentId, device.id));
    expect(members).toEqual([expect.objectContaining({ id: a.id, name: 'Lolo Benito' })]);
  });

  it('turns SMS alerts off when there is no phone number', async () => {
    const device = newDevice();
    await app.call('POST', '/sync/push', {
      device: device.token,
      body: { ops: [op('resident.upsert', profile(device.id, { phone: null, smsAlerts: true }))] },
    });
    const [row] = await app.db.select().from(residents).where(eq(residents.id, device.id));
    expect(row).toMatchObject({ phone: null, smsAlerts: false });
  });
});

describe('remove my information', () => {
  it('erases names and phone numbers and retires the device token', async () => {
    const device = newDevice();
    const pedro = randomUUID();
    await app.call('POST', '/sync/push', {
      device: device.token,
      body: {
        ops: [
          op(
            'resident.upsert',
            profile(device.id, {
              household: [{ id: pedro, name: 'Pedro', ageGroup: 'adult' }],
            }),
          ),
          op('check_in.create', checkIn()),
          op('check_in.create', checkIn({ memberId: pedro })),
        ],
      },
    });

    expect((await app.call('DELETE', '/residents/me')).status).toBe(401);
    expect((await app.call('DELETE', '/residents/me', { device: device.token })).status).toBe(204);

    const [row] = await app.db.select().from(residents).where(eq(residents.id, device.id));
    expect(row).toMatchObject({ displayName: null, phone: null, deviceTokenHash: null });
    const rows = await app.db.select().from(checkIns).where(eq(checkIns.residentId, device.id));
    expect(rows).toHaveLength(2); // still counted…
    expect(rows.every((r) => r.personName === null)).toBe(true); // …but no longer named
    // …and still two people: the member id stays, so per-person totals don't merge them.
    expect(rows.map((r) => r.memberId).sort()).toEqual([pedro, null].sort());
    const members = await app.db
      .select()
      .from(householdMembers)
      .where(eq(householdMembers.residentId, device.id));
    expect(members.map((m) => m.name)).toEqual(['']);

    const after = await app.call('POST', '/sync/push', {
      device: device.token,
      body: { ops: [op('check_in.create', checkIn())] },
    });
    expect(after.body.results[0]).toMatchObject({ reason: 'not_registered' });
  });
});
