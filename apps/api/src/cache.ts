/**
 * A tiny in-memory cache for `GET /bootstrap`. When a typhoon warning goes out, thousands of
 * phones ask for the same evacuation-center list within a minute; this answers them without
 * touching the database. Any staff edit to reference data calls `invalidate()`.
 *
 * In production a CDN in front of the API also caches the response for 60 s (DESIGN §7).
 */
export class BootstrapCache {
  private readonly entries = new Map<number, { body: unknown; expiresAt: number }>();

  constructor(private readonly ttlMs = 30_000) {}

  get(orgId: number): unknown | undefined {
    const entry = this.entries.get(orgId);
    if (!entry || entry.expiresAt < Date.now()) return undefined;
    return entry.body;
  }

  set(orgId: number, body: unknown): void {
    this.entries.set(orgId, { body, expiresAt: Date.now() + this.ttlMs });
  }

  invalidate(orgId: number): void {
    this.entries.delete(orgId);
  }
}
