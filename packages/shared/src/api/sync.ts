import { z } from 'zod';

/**
 * The outbox protocol (DESIGN §7). The phone queues every action as an "op" with its own UUID,
 * then sends queued ops in batches whenever it has signal:
 *
 *   POST /sync/push { ops: [{ opId, type, data }] }
 *   → { results: [{ opId, status, reason?, ref? }], serverTime }
 *
 * - `applied`   — saved now.
 * - `duplicate` — the server already had it (an earlier attempt got through but the answer was
 *                 lost). Treat exactly like applied.
 * - `rejected`  — will never succeed (invalid, not allowed). Show the person; don't retry.
 *
 * Each op is checked separately, so one bad op never blocks the others. If the server itself
 * fails (5xx) the phone keeps the whole batch and retries later — every op is idempotent.
 */

export const SYNC_OP_TYPES = [
  'resident.upsert',
  'check_in.create',
  'help_request.create',
  'help_request.cancel',
  'help_request.event',
  'help_request.log',
] as const;
export type SyncOpType = (typeof SYNC_OP_TYPES)[number];

/**
 * Ops only a signed-in staff member may send. The phone holds them back while nobody is signed
 * in (or the session expired) instead of letting the server reject them.
 */
export const STAFF_OP_TYPES = [
  'help_request.event',
  'help_request.log',
] as const satisfies readonly SyncOpType[];

export function isStaffOp(type: string): boolean {
  return (STAFF_OP_TYPES as readonly string[]).includes(type);
}

export const MAX_SYNC_BATCH = 25;

export const SyncOpEnvelopeSchema = z.object({
  opId: z.uuid(),
  // A plain string, not an enum: an older server answers "unknown_type" for a newer op
  // instead of rejecting the whole batch.
  type: z.string().max(40),
  data: z.unknown(),
});
export type SyncOpEnvelope = z.infer<typeof SyncOpEnvelopeSchema>;

export const SyncPushRequestSchema = z.object({
  ops: z.array(SyncOpEnvelopeSchema).min(1).max(MAX_SYNC_BATCH),
});
export type SyncPushRequest = z.infer<typeof SyncPushRequestSchema>;

export const SYNC_RESULT_STATUSES = ['applied', 'duplicate', 'rejected'] as const;

export const SyncOpResultSchema = z.object({
  opId: z.string(),
  status: z.enum(SYNC_RESULT_STATUSES),
  /** Machine-readable reason for a rejection, e.g. "invalid", "not_registered". */
  reason: z.string().optional(),
  /** Help-request reference code (e.g. 1042) once the server has it. */
  ref: z.number().int().optional(),
});
export type SyncOpResult = z.infer<typeof SyncOpResultSchema>;

export const SyncPushResponseSchema = z.object({
  results: z.array(SyncOpResultSchema),
  serverTime: z.iso.datetime(),
});
export type SyncPushResponse = z.infer<typeof SyncPushResponseSchema>;
