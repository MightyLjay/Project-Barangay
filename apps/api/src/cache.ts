/**
 * A tiny in-memory cache for `GET /bootstrap`. When a typhoon warning goes out, thousands of
 * phones ask for the same evacuation-center list within a minute; this answers them without
 * touching the database. Any staff edit to reference data calls `invalidate()`.
 *
 * In production a CDN in front of the API also caches the response for 60 s (DESIGN §7).
 */
export class BootstrapCache {
  private readonly entries = new Map<number, { body: unknown; expiresAt: number }>();
  /** Counts invalidations, so a body built from data read before an edit is never kept. */
  private readonly generations = new Map<number, number>();
  private readonly building = new Map<number, { generation: number; body: Promise<unknown> }>();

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
    this.generations.set(orgId, (this.generations.get(orgId) ?? 0) + 1);
  }

  /**
   * The cached body, or one build shared by every request that misses meanwhile (after an edit
   * during a reconnect storm, one set of queries instead of hundreds). A build that an edit
   * overtook still answers the requests that were waiting for it, but is not kept.
   */
  async getOrBuild<T>(orgId: number, build: () => Promise<T>): Promise<T> {
    const cached = this.get(orgId);
    if (cached !== undefined) return cached as T;
    const generation = this.generations.get(orgId) ?? 0;
    const running = this.building.get(orgId);
    if (running?.generation === generation) return running.body as Promise<T>;
    const body: Promise<T> = build()
      .then((value) => {
        if ((this.generations.get(orgId) ?? 0) === generation) this.set(orgId, value);
        return value;
      })
      .finally(() => {
        if (this.building.get(orgId)?.body === body) this.building.delete(orgId);
      });
    this.building.set(orgId, { generation, body });
    return body;
  }
}
