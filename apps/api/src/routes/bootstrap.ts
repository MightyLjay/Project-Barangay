import { Router } from 'express';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { BootstrapResponse } from '@barangay/shared';
import type { AppContext } from '../context';
import type { BootstrapCache } from '../cache';
import { barangays, facilities, hotlines, incidents, organizations } from '../db/schema';
import { toBarangay, toFacility, toHotline, toIncident } from '../mappers';
import { HttpError } from '../http';
import { recentAlerts } from '../broadcasts/broadcasts';

/**
 * Everything a resident's phone needs to work offline, in one response.
 * Public (no personal data inside) and the same for everyone in the organization, so it can be
 * cached by the browser, the CDN, and our own in-memory cache.
 */
export function bootstrapRouter(ctx: AppContext, cache: BootstrapCache): Router {
  const router = Router();

  router.get('/bootstrap', async (req, res) => {
    const slug = typeof req.query.org === 'string' ? req.query.org : null;
    const [org] = await ctx.db
      .select()
      .from(organizations)
      .where(slug ? eq(organizations.slug, slug) : eq(organizations.id, ctx.defaultOrgId));
    if (!org) throw new HttpError(404, 'not_found', 'No such organization');

    let body = cache.get(org.id) as BootstrapResponse | undefined;
    if (!body) {
      const [barangayRows, facilityRows, hotlineRows, [incident], alerts] = await Promise.all([
        ctx.db
          .select()
          .from(barangays)
          .where(and(eq(barangays.orgId, org.id), isNull(barangays.archivedAt)))
          .orderBy(asc(barangays.name)),
        ctx.db
          .select()
          .from(facilities)
          .where(and(eq(facilities.orgId, org.id), isNull(facilities.archivedAt)))
          .orderBy(asc(facilities.name)),
        ctx.db
          .select()
          .from(hotlines)
          .where(and(eq(hotlines.orgId, org.id), isNull(hotlines.archivedAt)))
          .orderBy(asc(hotlines.sortOrder), asc(hotlines.label)),
        ctx.db
          .select()
          .from(incidents)
          .where(and(eq(incidents.orgId, org.id), eq(incidents.status, 'active'))),
        recentAlerts(ctx.db, org.id),
      ]);
      body = {
        org: { slug: org.slug, name: org.name, smsNumber: org.smsNumber },
        barangays: barangayRows.map(toBarangay),
        facilities: facilityRows.map(toFacility),
        hotlines: hotlineRows.map(toHotline),
        incident: incident ? toIncident(incident) : null,
        alerts,
      };
      cache.set(org.id, body);
    }

    // Browsers and CDNs may reuse this for 60 s, and serve a stale copy for up to 10 minutes
    // while they fetch a fresh one. Express adds an ETag, so an unchanged list costs a 304.
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=600');
    res.json(body);
  });

  return router;
}
