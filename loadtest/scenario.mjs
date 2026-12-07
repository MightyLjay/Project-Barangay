/**
 * The "signal comes back after the typhoon" scenario (DESIGN §7), shared by the k6 script and the
 * Node runner so both send exactly the same traffic.
 *
 * Every simulated phone is new (its own device id), and does what the app does on reconnecting:
 *   1. GET /bootstrap — most phones already have a copy and send If-None-Match (→ 304).
 *   2. Flushes its outbox — 70 % register + "I'm Safe" (self, sometimes household too),
 *      10 % send a help request and then ask for its status (GET /sync/pull),
 *      20 % have nothing to send.
 */

export const SHARE = { safe: 0.7, help: 0.1 };
export const HAS_COPY = 0.8;

const HELP_TYPES = ['rescue', 'medical', 'food_water', 'shelter', 'other'];

export function uuid() {
  // Random v4 UUID without crypto APIs (k6 and Node both run this).
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function secret() {
  let s = '';
  while (s.length < 32) s += Math.random().toString(36).slice(2);
  return s.slice(0, 32);
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const op = (type, data) => ({ opId: uuid(), type, data });

/** One phone: its device header and the outbox it will flush (or null). */
export function newPhone(reference) {
  const id = uuid();
  const now = new Date().toISOString();
  const barangayId = pick(reference.barangayIds);
  const roll = Math.random();
  let kind = 'idle';
  let ops = null;
  if (roll < SHARE.safe) {
    kind = 'safe';
    const member = Math.random() < 0.5 ? { id: uuid(), name: 'Ana', ageGroup: 'child' } : null;
    ops = [
      op('resident.upsert', {
        id,
        displayName: 'Load Test',
        barangayId,
        phone: null,
        language: Math.random() < 0.6 ? 'tl' : 'en',
        consentVersion: reference.consentVersion,
        consentAt: now,
        smsAlerts: false,
        household: member ? [member] : [],
      }),
      op('check_in.create', {
        id: uuid(),
        memberId: null,
        status: 'safe',
        facilityId: null,
        at: now,
      }),
    ];
    if (member) {
      ops.push(
        op('check_in.create', {
          id: uuid(),
          memberId: member.id,
          status: 'safe',
          facilityId: null,
          at: now,
        }),
      );
    }
  } else if (roll < SHARE.safe + SHARE.help) {
    kind = 'help';
    ops = [
      op('help_request.create', {
        id: uuid(),
        type: pick(HELP_TYPES),
        peopleCount: 1 + Math.floor(Math.random() * 6),
        barangayId,
        landmark: 'near the chapel',
        lat: null,
        lng: null,
        accuracyM: null,
        notes: 'load test',
        reporterName: 'Load Test',
        reporterPhone: null,
        at: now,
      }),
    ];
  }
  return { kind, device: `${id}.${secret()}`, ops, hasCopy: Math.random() < HAS_COPY };
}
