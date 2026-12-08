/**
 * The public demo is rebuilt every day at 3:00 AM Philippine time (UTC+8, no daylight saving),
 * when few visitors are around. A free host may be asleep at 3:00, so the API doesn't wait for
 * the clock: whenever it runs it asks "was the data made before the last 3:00 AM?".
 */
export const DEMO_RESET_HOUR_UTC = 19; // 3:00 AM in Manila

/** The most recent 3:00 AM Manila time at or before `now`. */
export function lastDemoReset(now: Date): Date {
  const boundary = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), DEMO_RESET_HOUR_UTC),
  );
  if (boundary.getTime() > now.getTime()) boundary.setUTCDate(boundary.getUTCDate() - 1);
  return boundary;
}

/** The first 3:00 AM Manila time after `now`. */
export function nextDemoReset(now: Date): Date {
  const next = lastDemoReset(now);
  next.setUTCDate(next.getUTCDate() + 1);
  return next;
}

/** True when there is no demo data yet, or it was made before the last scheduled reset. */
export function demoNeedsReset(createdAt: Date | null, now = new Date()): boolean {
  return !createdAt || createdAt.getTime() < lastDemoReset(now).getTime();
}
