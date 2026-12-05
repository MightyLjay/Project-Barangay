import type { Barangay, Facility, Hotline, Incident } from '@barangay/shared';
import type { barangays, facilities, hotlines, incidents } from './db/schema';

/**
 * Database rows → API shapes (the Zod schemas in @barangay/shared). Kept in one place so a
 * column added to a table is never leaked to residents by accident.
 */

export function toBarangay(row: typeof barangays.$inferSelect): Barangay {
  return {
    id: row.id,
    name: row.name,
    psgcCode: row.psgcCode,
    centerLat: row.centerLat,
    centerLng: row.centerLng,
    archived: row.archivedAt !== null,
  };
}

export function toFacility(row: typeof facilities.$inferSelect): Facility {
  return {
    id: row.id,
    barangayId: row.barangayId,
    kind: row.kind,
    name: row.name,
    landmark: row.landmark,
    lat: row.lat,
    lng: row.lng,
    capacity: row.capacity,
    headcount: row.headcount,
    status: row.status,
    scheduleText: row.scheduleText,
    availableItemsText: row.availableItemsText,
    contactPhone: row.contactPhone,
    version: row.version,
    archived: row.archivedAt !== null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toHotline(row: typeof hotlines.$inferSelect): Hotline {
  return {
    id: row.id,
    barangayId: row.barangayId,
    label: row.label,
    number: row.number,
    sortOrder: row.sortOrder,
    archived: row.archivedAt !== null,
  };
}

export function toIncident(row: typeof incidents.$inferSelect): Incident {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    closedAt: row.closedAt?.toISOString() ?? null,
  };
}

/** Turns an `archived: true/false` flag from a request into the archived_at column value. */
export function archivedAtFrom(
  archived: boolean | undefined,
  current: Date | null,
): Date | null | undefined {
  if (archived === undefined) return undefined; // not changing
  if (archived) return current ?? new Date();
  return null;
}
