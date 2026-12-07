import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { SyncPushRequestSchema, type SyncOpResult, type SyncPushResponse } from '@barangay/shared';
import type { AppContext } from '../context';
import { HttpError, parseInput } from '../http';
import { checkInCreate, residentUpsert } from '../sync/resident-ops';
import { rejected, type OpContext, type OpHandler } from '../sync/types';

/** Op type → handler. Later steps add help-request ops here. */
export const OP_HANDLERS: Record<string, OpHandler> = {
  'resident.upsert': residentUpsert,
  'check_in.create': checkInCreate,
};

function parseDeviceClaim(header: string | undefined) {
  if (!header) return null;
  const [id, secret] = header.split('.');
  if (!id || !secret || !/^[0-9a-f-]{36}$/i.test(id) || secret.length < 20) return null;
  return { id: id.toLowerCase(), secret };
}

/**
 * The phone's outbox lands here (DESIGN §7). Ops run in order, one at a time, so a
 * registration earlier in the batch is in place before the check-ins that follow it.
 */
export function syncRouter(ctx: AppContext): Router {
  const router = Router();

  // Per device (or per IP when there's no device token). Generous: a phone that was offline for
  // a day may flush several batches in a row, but a stuck retry loop gets slowed down.
  const pushLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: ctx.env.NODE_ENV === 'test' ? 10_000 : 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) =>
      req.get('x-device-token')?.split('.')[0] ??
      req.staff?.id ??
      // groups IPv6 addresses by /56 so one phone can't dodge the limit by rotating addresses
      ipKeyGenerator(req.ip ?? 'unknown'),
    message: { error: 'too_many_requests', message: 'Too many sync requests. Try again shortly.' },
  });

  router.post('/sync/push', pushLimiter, async (req, res) => {
    const { ops } = parseInput(SyncPushRequestSchema, req.body);
    const deviceClaim = parseDeviceClaim(req.get('x-device-token'));
    if (!req.staff && !req.resident && !deviceClaim) {
      throw new HttpError(401, 'unknown_device', 'This phone is not registered yet');
    }

    const oc: OpContext = {
      ctx,
      req,
      staff: req.staff ?? null,
      resident: req.resident ?? null,
      deviceClaim,
    };
    const results: SyncOpResult[] = [];
    for (const op of ops) {
      const handler = OP_HANDLERS[op.type];
      const outcome = handler ? await handler(op.data, oc) : rejected('unknown_type');
      results.push({ opId: op.opId, ...outcome });
    }

    const body: SyncPushResponse = { results, serverTime: new Date().toISOString() };
    res.set('Cache-Control', 'no-store').json(body);
  });

  return router;
}
