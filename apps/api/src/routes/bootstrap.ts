import { createHash } from 'node:crypto';
import { Router } from 'express';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { BootstrapResponse } from '@barangay/shared';
import type { AppContext } from '../context';
import type { BootstrapCache } from '../cache';
import { barangays, facilities, hotlines, incidents, organizations } from '../db/schema';
import { toBarangay, toFacility, toHotline, toIncident } from '../mappers';
import { HttpError } from '../http';
import { recentAlerts } from '../broadcasts/broadcasts';

/** What the cache keeps: the response already serialized, and its ETag. */
type CachedBody = { json: string; etag: string };

/**
 * Everything a resident's phone needs to work offline, in one response.
 * Public (no personal data inside) and the same for everyone in the organization, so it can be
 * cached by the browser, the CDN, and our own in-memory cache.
 */
export function bootstrapRouter(ctx: AppContext, cache: BootstrapCache): Router {
  const router = Router();
  // Slugs never change, so look each one up once (only slugs that exist are remembered).
  const orgIds = new Map<string, number>();

  async function orgIdFor(slug: string | null): Promise<number> {
    if (!slug) return ctx.defaultOrgId;
    const known = orgIds.get(slug);
    if (known !== undefined) return known;
    const [org] = await ctx.db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.slug, slug));
    if (!org) throw new HttpError(404, 'not_found', 'No such organization');
    orgIds.set(slug, org.id);
    return org.id;
  }

  async function build(orgId: number): Promise<CachedBody> {
    const [[org], barangayRows, facilityRows, hotlineRows, [incident], alerts] = await Promise.all([
      ctx.db.select().from(organizations).where(eq(organizations.id, orgId)),
      ctx.db
        .select()
        .from(barangays)
        .where(and(eq(barangays.orgId, orgId), isNull(barangays.archivedAt)))
        .orderBy(asc(barangays.name)),
      ctx.db
        .select()
        .from(facilities)
        .where(and(eq(facilities.orgId, orgId), isNull(facilities.archivedAt)))
        .orderBy(asc(facilities.name)),
      ctx.db
        .select()
        .from(hotlines)
        .where(and(eq(hotlines.orgId, orgId), isNull(hotlines.archivedAt)))
        .orderBy(asc(hotlines.sortOrder), asc(hotlines.label)),
      ctx.db
        .select()
        .from(incidents)
        .where(and(eq(incidents.orgId, orgId), eq(incidents.status, 'active'))),
      recentAlerts(ctx.db, orgId),
    ]);
    if (!org) throw new HttpError(404, 'not_found', 'No such organization');
    const body: BootstrapResponse = {
      org: {
        slug: org.slug,
        name: org.name,
        smsNumber: org.smsNumber,
        privacyContact: org.privacyContact,
      },
      barangays: barangayRows.map(toBarangay),
      facilities: facilityRows.map(toFacility),
      hotlines: hotlineRows.map(toHotline),
      incident: incident ? toIncident(incident) : null,
      alerts,
    };
    const json = JSON.stringify(body);
    return { json, etag: `W/"${createHash('sha1').update(json).digest('base64url')}"` };
  }

  router.get('/bootstrap', async (req, res) => {
    const orgId = await orgIdFor(typeof req.query.org === 'string' ? req.query.org : null);
    let cached = cache.get(orgId) as CachedBody | undefined;
    if (!cached) {
      cached = await build(orgId);
      cache.set(orgId, cached);
    }

    // Browsers and CDNs may reuse this for 60 s, and serve a stale copy for up to 10 minutes
    // while they fetch a fresh one. A phone that already has this version gets a 304 — during a
    // reconnect storm most do, and that answer costs no database query and no hashing.
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=600');
    res.set('ETag', cached.etag);
    if (req.fresh) {
      res.status(304).end();
      return;
    }
    res.type('application/json').send(cached.json);
  });

  return router;
}
