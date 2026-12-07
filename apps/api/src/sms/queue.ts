import { and, asc, eq, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { toGsm7 } from '@barangay/shared';
import type { Db, Tx } from '../db/client';
import { smsMessages } from '../db/schema';
import { SmsSendError, type SmsProvider } from './providers';

/**
 * Outgoing texts wait in `sms_messages` (DESIGN §7 traffic spikes): saving a reply is one INSERT,
 * and a single worker sends them at the pace the provider allows. No Redis or separate queue.
 *
 *   queued ──claim──▶ sending ──ok──▶ sent
 *     ▲                  │
 *     └──── retry ◀──────┤ (temporary failure, attempts < MAX)
 *                        └──────────▶ failed
 *
 * A claimed row gets a lease (next_attempt_at = now + LEASE). If the process dies mid-send, the
 * lease runs out and another tick picks the row up again.
 */

const MAX_ATTEMPTS = 5;
const LEASE_MS = 2 * 60_000;
const BATCH = 20;

/** 30 s, 1 min, 2 min, 4 min… */
function backoffMs(attempts: number): number {
  return 30_000 * 2 ** Math.max(0, attempts - 1);
}

export type QueuedSms = {
  orgId: number;
  phone: string;
  body: string;
  provider: string;
  relatedType?: string | null;
  relatedId?: string | null;
  broadcastId?: number | null;
};

/** Adds a text to the queue (inside the caller's transaction, so it's sent only if that commits). */
export async function queueSms(db: Db | Tx, sms: QueuedSms) {
  const [row] = await db
    .insert(smsMessages)
    .values({
      orgId: sms.orgId,
      direction: 'out',
      phone: sms.phone,
      body: toGsm7(sms.body),
      provider: sms.provider,
      status: 'queued',
      relatedType: sms.relatedType ?? null,
      relatedId: sms.relatedId ?? null,
      broadcastId: sms.broadcastId ?? null,
      nextAttemptAt: new Date(),
    })
    .returning();
  return row!;
}

/** Replies (not broadcasts) queued for this number in the last hour. */
export async function repliesInLastHour(db: Db | Tx, orgId: number, phone: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(smsMessages)
    .where(
      and(
        eq(smsMessages.orgId, orgId),
        eq(smsMessages.direction, 'out'),
        eq(smsMessages.phone, phone),
        isNull(smsMessages.broadcastId),
        gte(smsMessages.createdAt, new Date(Date.now() - 3_600_000)),
      ),
    );
  return row?.count ?? 0;
}

/**
 * Sends what is due, once. Returns how many rows it tried. The worker calls this on a timer;
 * tests call it directly.
 */
export async function drainSmsQueue(db: Db, providers: readonly SmsProvider[]): Promise<number> {
  const byName = new Map(providers.map((p) => [p.name, p]));
  if (byName.size === 0) return 0;
  const now = new Date();

  const due = db
    .select({ id: smsMessages.id })
    .from(smsMessages)
    .where(
      and(
        eq(smsMessages.direction, 'out'),
        or(eq(smsMessages.status, 'queued'), eq(smsMessages.status, 'sending')),
        lte(smsMessages.nextAttemptAt, now),
        inArray(smsMessages.provider, [...byName.keys()]),
      ),
    )
    .orderBy(asc(smsMessages.nextAttemptAt))
    .limit(BATCH)
    // Two API instances can share the queue: each skips rows the other has locked.
    .for('update', { skipLocked: true });
  const claimed = await db
    .update(smsMessages)
    .set({
      status: 'sending',
      attempts: sql`${smsMessages.attempts} + 1`,
      nextAttemptAt: new Date(now.getTime() + LEASE_MS),
    })
    .where(inArray(smsMessages.id, due))
    .returning();

  for (const row of claimed) {
    const provider = byName.get(row.provider)!;
    try {
      const { providerMsgId } = await provider.send({ id: row.id, to: row.phone, body: row.body });
      await db
        .update(smsMessages)
        .set({
          status: 'sent',
          providerMsgId,
          sentAt: new Date(),
          error: null,
          nextAttemptAt: null,
        })
        .where(eq(smsMessages.id, row.id));
    } catch (error) {
      const permanent = error instanceof SmsSendError && error.permanent;
      const giveUp = permanent || row.attempts >= MAX_ATTEMPTS;
      await db
        .update(smsMessages)
        .set({
          status: giveUp ? 'failed' : 'queued',
          error: (error as Error).message.slice(0, 500),
          nextAttemptAt: giveUp ? null : new Date(Date.now() + backoffMs(row.attempts)),
        })
        .where(eq(smsMessages.id, row.id));
    }
  }
  return claimed.length;
}

/**
 * Runs the queue every `intervalMs` in this process. One worker per instance is enough: a
 * gateway phone sends a few texts a second at most. Returns a function that stops it.
 */
export function startSmsWorker(
  db: Db,
  providers: readonly SmsProvider[],
  options: { intervalMs?: number; log?: (message: string) => void } = {},
) {
  const log = options.log ?? console.error;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      // Keep going while full batches come back, so a burst of replies isn't paced at 20 per tick.
      while ((await drainSmsQueue(db, providers)) === BATCH) {
        /* next batch */
      }
    } catch (error) {
      log(`SMS queue: ${(error as Error).message}`);
    } finally {
      running = false;
    }
  };
  const timer = setInterval(() => void tick(), options.intervalMs ?? 2000);
  void tick();
  return () => clearInterval(timer);
}

/** Delivery reports from the gateway: a reply we thought was sent may still fail at the network. */
export async function recordDeliveryReport(
  db: Db,
  report: { provider: string; providerMsgId: string; failed: boolean; reason?: string },
) {
  if (!report.failed) return; // sent/delivered: nothing to change, the row is already `sent`
  await db
    .update(smsMessages)
    .set({ status: 'failed', error: (report.reason ?? 'Not delivered').slice(0, 500) })
    .where(
      and(
        eq(smsMessages.provider, report.provider),
        eq(smsMessages.providerMsgId, report.providerMsgId),
        eq(smsMessages.direction, 'out'),
      ),
    );
}
