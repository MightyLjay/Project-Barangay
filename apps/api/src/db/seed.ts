import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Db } from './client';
import {
  barangays,
  facilities,
  hotlines,
  incidents,
  organizations,
  userBarangays,
  users,
} from './schema';
import { hashPassword } from '../auth/crypto';

export type SeedOptions = {
  orgSlug: string;
  adminEmail?: string;
  adminPassword?: string;
  responderEmail?: string;
  responderPassword?: string;
  log?: (message: string) => void;
};

/**
 * Demo data for development and tests: a fictional "Demo Municipality" with five barangays,
 * evacuation centers, relief points, the national 911 hotline, an active demo incident,
 * one admin and one responder. Does nothing if the organization already exists.
 *
 * Staff passwords come from SEED_* settings; if unset, random ones are generated and printed.
 */
export async function seedDemoData(db: Db, options: SeedOptions) {
  const log = options.log ?? (() => {});
  const [existing] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.slug, options.orgSlug));
  if (existing) return { orgId: existing.id, created: false };

  const generated = (value: string | undefined) => value ?? randomBytes(9).toString('base64url');
  const admin = {
    email: options.adminEmail ?? 'admin@demo.local',
    password: generated(options.adminPassword),
  };
  const responder = {
    email: options.responderEmail ?? 'responder@demo.local',
    password: generated(options.responderPassword),
  };

  const orgId = await db.transaction(async (tx) => {
    const [org] = await tx
      .insert(organizations)
      .values({ slug: options.orgSlug, name: 'Demo Municipality', type: 'lgu' })
      .returning();

    // A fictional town: names are common Philippine barangay names, coordinates are illustrative.
    const brgy = await tx
      .insert(barangays)
      .values(
        [
          ['Poblacion', 14.676, 121.0437],
          ['San Isidro', 14.6835, 121.0512],
          ['Santa Cruz', 14.6702, 121.0561],
          ['Bagong Silang', 14.6891, 121.0389],
          ['Mabini', 14.6644, 121.0398],
        ].map(([name, lat, lng]) => ({
          orgId: org!.id,
          name: name as string,
          centerLat: lat as number,
          centerLng: lng as number,
        })),
      )
      .returning();
    const id = (name: string) => brgy.find((b) => b.name === name)!.id;

    await tx.insert(facilities).values([
      {
        orgId: org!.id,
        barangayId: id('Poblacion'),
        kind: 'evacuation_center',
        name: 'Poblacion Elementary School',
        landmark: 'Beside the municipal hall',
        lat: 14.6766,
        lng: 121.0431,
        capacity: 300,
        headcount: 120,
        supplies: [
          { item: 'water', level: 'plenty' },
          { item: 'food_packs', level: 'low' },
          { item: 'blankets', level: 'plenty' },
          { item: 'medicine', level: 'low' },
        ],
      },
      {
        orgId: org!.id,
        barangayId: id('San Isidro'),
        kind: 'evacuation_center',
        name: 'San Isidro Covered Court',
        landmark: 'Across the chapel',
        lat: 14.6831,
        lng: 121.0519,
        capacity: 150,
        headcount: 150,
        status: 'full',
        supplies: [
          { item: 'water', level: 'out' },
          { item: 'food_packs', level: 'low' },
          { item: 'hygiene_kits', level: 'out' },
        ],
      },
      {
        orgId: org!.id,
        barangayId: id('Santa Cruz'),
        kind: 'evacuation_center',
        name: 'Santa Cruz National High School',
        landmark: 'Main road, near the market',
        lat: 14.6709,
        lng: 121.0566,
        capacity: 400,
        headcount: 35,
        supplies: [
          { item: 'water', level: 'plenty' },
          { item: 'food_packs', level: 'plenty' },
          { item: 'baby_supplies', level: 'low' },
        ],
      },
      {
        orgId: org!.id,
        barangayId: id('Bagong Silang'),
        kind: 'evacuation_center',
        name: 'Bagong Silang Barangay Hall',
        lat: 14.6887,
        lng: 121.0394,
        capacity: 80,
        headcount: 0,
      },
      {
        orgId: org!.id,
        barangayId: id('Poblacion'),
        kind: 'relief_point',
        name: 'Poblacion Plaza Relief Desk',
        landmark: 'Town plaza, under the stage',
        lat: 14.6758,
        lng: 121.0442,
        scheduleText: 'Daily, 8:00 AM to 5:00 PM',
        availableItemsText: 'Rice, canned goods, bottled water, hygiene kits',
        supplies: [
          { item: 'rice', level: 'plenty' },
          { item: 'food_packs', level: 'plenty' },
          { item: 'water', level: 'low' },
          { item: 'hygiene_kits', level: 'low' },
        ],
      },
      {
        orgId: org!.id,
        barangayId: id('Mabini'),
        kind: 'relief_point',
        name: 'Mabini Chapel Relief Point',
        lat: 14.6649,
        lng: 121.0405,
        scheduleText: 'Tuesday and Friday, 1:00 PM to 4:00 PM',
        availableItemsText: 'Drinking water, blankets',
        supplies: [
          { item: 'water', level: 'plenty' },
          { item: 'blankets', level: 'low' },
          { item: 'rice', level: 'out' },
        ],
      },
    ]);

    await tx
      .insert(hotlines)
      .values({ orgId: org!.id, label: 'National Emergency Hotline', number: '911', sortOrder: 0 });

    const [adminUser] = await tx
      .insert(users)
      .values({
        orgId: org!.id,
        name: 'Demo Admin',
        email: admin.email,
        role: 'admin',
        passwordHash: await hashPassword(admin.password),
      })
      .returning();
    const [responderUser] = await tx
      .insert(users)
      .values({
        orgId: org!.id,
        name: 'Demo Responder',
        email: responder.email,
        role: 'responder',
        passwordHash: await hashPassword(responder.password),
      })
      .returning();
    await tx.insert(userBarangays).values([
      { userId: responderUser!.id, barangayId: id('Poblacion') },
      { userId: responderUser!.id, barangayId: id('San Isidro') },
    ]);

    await tx.insert(incidents).values({
      orgId: org!.id,
      name: 'Demo Typhoon',
      type: 'typhoon',
      windSignal: 2,
      createdBy: adminUser!.id,
    });
    return org!.id;
  });

  log(`Seeded demo organization "${options.orgSlug}".`);
  if (!options.adminPassword) log(`  Demo admin:     ${admin.email} / ${admin.password}`);
  if (!options.responderPassword)
    log(`  Demo responder: ${responder.email} / ${responder.password}`);
  if (!options.adminPassword || !options.responderPassword) {
    log('  (Set SEED_* in apps/api/.env to choose these passwords yourself.)');
  }
  return { orgId, created: true };
}
