import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import type { DashboardSummary, HelpRequestInput } from '@barangay/shared';
import { barangays, helpRequests } from '../src/db/schema';
import { ADMIN, RESPONDER, startTestApp, type TestApp } from './helpers';

let app: TestApp;
let responder: string;
let admin: string;
const brgy: Record<string, number> = {};

beforeAll(async () => {
  app = await startTestApp();
  responder = await app.login(RESPONDER);
  admin = await app.login(ADMIN);
  for (const b of await app.db.select().from(barangays)) brgy[b.name] = b.id;
});
afterAll(() => app.close());

function newDevice() {
  const id = randomUUID();
  return { id, token: `${id}.${randomBytes(32).toString('base64url')}` };
}

function op(type: string, data: unknown) {
  return { opId: randomUUID(), type, data };
}

let spot = 0;
function helpRequest(overrides: Partial<HelpRequestInput> = {}): HelpRequestInput {
  spot += 1;
  return {
    id: randomUUID(),
    type: 'rescue',
    peopleCount: 1,
    barangayId: brgy['Poblacion']!,
    landmark: null,
    lat: 15 + spot * 0.01,
    lng: 121 + spot * 0.01,
    accuracyM: 20,
    notes: null,
    reporterName: null,
    reporterPhone: null,
    at: new Date().toISOString(),
    ...overrides,
  };
}

async function residentRequest(overrides: Partial<HelpRequestInput> = {}) {
  const request = helpRequest(overrides);
  const res = await app.call('POST', '/sync/push', {
    device: newDevice().token,
    body: { ops: [op('help_request.create', request)] },
  });
  expect(res.body.results[0].status).toBe('applied');
  return request.id;
}

async function staffStatus(token: string, id: string, toStatus: string) {
  const res = await app.call('POST', '/sync/push', {
    token,
    body: {
      ops: [
        op('help_request.event', {
          eventId: randomUUID(),
          helpRequestId: id,
          kind: 'status',
          toStatus,
          note: null,
          at: new Date().toISOString(),
        }),
      ],
    },
  });
  expect(res.body.results[0].status).toBe('applied');
}

async function summary(token: string, query = ''): Promise<DashboardSummary> {
  const res = await app.call('GET', `/dashboard/summary${query}`, { token });
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toBe('no-store');
  return res.body;
}

const row = (s: DashboardSummary, name: string) =>
  s.barangays.find((b) => b.barangayId === brgy[name]);

describe('dashboard summary', () => {
  it('counts requests, people and check-ins for the active incident', async () => {
    const before = await summary(admin);
    expect(before.incident?.status).toBe('active');

    const family = await residentRequest({ peopleCount: 4, type: 'rescue' });
    const medical = await residentRequest({ type: 'medical' });
    await residentRequest({ barangayId: brgy['Mabini']!, type: 'food_water', peopleCount: 2 });
    await staffStatus(responder, medical, 'acknowledged');

    // A merged duplicate is the same emergency: it must not be counted twice.
    const dup = await residentRequest({ peopleCount: 4 });
    const merged = await app.call('POST', `/help-requests/${dup}/merge`, {
      token: admin,
      body: { intoId: family },
    });
    expect(merged.status).toBe(200);

    // One household: the resident marks safe, then evacuated (latest wins); their child is safe.
    const device = newDevice();
    const child = randomUUID();
    const checkIn = (memberId: string | null, status: string, minutesAgo: number) =>
      op('check_in.create', {
        id: randomUUID(),
        memberId,
        status,
        facilityId: null,
        at: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
      });
    const pushed = await app.call('POST', '/sync/push', {
      device: device.token,
      body: {
        ops: [
          op('resident.upsert', {
            id: device.id,
            displayName: 'Maria',
            barangayId: brgy['Poblacion'],
            phone: null,
            language: 'en',
            consentVersion: 'test',
            consentAt: new Date().toISOString(),
            smsAlerts: false,
            household: [{ id: child, name: 'Ana', ageGroup: 'child' }],
          }),
          checkIn(null, 'safe', 30),
          checkIn(null, 'evacuated', 5),
          checkIn(child, 'safe', 5),
        ],
      },
    });
    expect(pushed.body.results.every((r: { status: string }) => r.status === 'applied')).toBe(true);

    const after = await summary(admin);
    const h = after.helpRequests;
    expect(h.total - before.helpRequests.total).toBe(3);
    expect(h.byStatus.new - before.helpRequests.byStatus.new).toBe(2);
    expect(h.byStatus.acknowledged - before.helpRequests.byStatus.acknowledged).toBe(1);
    expect(h.peopleWaiting - before.helpRequests.peopleWaiting).toBe(7);
    expect(h.byType.find((t) => t.type === 'food_water')!.open).toBeGreaterThanOrEqual(1);
    expect(h.oldestWaitingAt).not.toBeNull();
    expect(h.medianAckMinutes).toBe(0);
    expect(after.checkIns.safe - before.checkIns.safe).toBe(1);
    expect(after.checkIns.evacuated - before.checkIns.evacuated).toBe(1);

    expect(row(after, 'Poblacion')!.open - row(before, 'Poblacion')!.open).toBe(2);
    expect(row(after, 'Poblacion')!.waiting - row(before, 'Poblacion')!.waiting).toBe(1);
    expect(row(after, 'Mabini')!.peopleWaiting - row(before, 'Mabini')!.peopleWaiting).toBe(2);
    expect(after.barangays).toHaveLength(5); // every barangay listed, quiet ones too

    // Seeded centers: three open (one at 0/80), one full.
    expect(after.evacuationCenters).toEqual({
      open: 3,
      full: 1,
      closed: 0,
      capacity: 930,
      headcount: 305,
    });
  });

  it('limits a responder to their barangays', async () => {
    await residentRequest({ barangayId: brgy['Mabini']! });
    const mine = await summary(responder);
    expect(mine.barangays.map((b) => b.barangayId).sort()).toEqual(
      [brgy['Poblacion'], brgy['San Isidro']].sort(),
    );
    const all = await summary(admin);
    expect(mine.helpRequests.total).toBeLessThan(all.helpRequests.total);
    expect(mine.evacuationCenters).toMatchObject({ open: 1, full: 1, capacity: 450 });
  });

  it('falls back to the last week without an incident; a new incident adopts open requests', async () => {
    const active = (await summary(admin)).incident!;
    const closed = await app.call('POST', `/incidents/${active.id}/close`, { token: admin });
    expect(closed.status).toBe(200);

    const orphan = await residentRequest({ barangayId: brgy['Santa Cruz']! });
    const fallback = await summary(admin);
    expect(fallback.incident).toBeNull();
    expect(row(fallback, 'Santa Cruz')!.open).toBeGreaterThanOrEqual(1);

    // The closed incident can still be looked at.
    const past = await summary(admin, `?incidentId=${active.id}`);
    expect(past.incident).toMatchObject({ id: active.id, status: 'closed' });

    const created = await app.call('POST', '/incidents', {
      token: admin,
      body: { name: 'Flash flood', type: 'flood' },
    });
    expect(created.status).toBe(201);
    const [adopted] = await app.db.select().from(helpRequests).where(eq(helpRequests.id, orphan));
    expect(adopted!.incidentId).toBe(created.body.id);
    const fresh = await summary(admin);
    expect(fresh.incident!.id).toBe(created.body.id);
    expect(row(fresh, 'Santa Cruz')!.open).toBeGreaterThanOrEqual(1);
  });

  it('needs a signed-in staff member and a real incident', async () => {
    expect((await app.call('GET', '/dashboard/summary')).status).toBe(401);
    expect(
      (await app.call('GET', '/dashboard/summary?incidentId=99999', { token: admin })).status,
    ).toBe(404);
    expect(
      (await app.call('GET', '/dashboard/summary?incidentId=abc', { token: admin })).status,
    ).toBe(400);
  });
});
