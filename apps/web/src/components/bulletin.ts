import { createContext, use } from 'react';

/**
 * True inside the residents' frame, which wears the "Typhoon Bulletin" look (apps/web/DESIGN.md).
 * Staff screens keep the older navy look until they move too, so components both sides share
 * (notices, for one) ask which frame they are in.
 */
export const BulletinContext = createContext(false);

export function useBulletin(): boolean {
  return use(BulletinContext);
}

/** Column heads, data labels and stamps: condensed capitals, tracked out. */
export const LABEL = 'font-display text-sm tracking-[0.08em] uppercase';

/** Table head row: a 2px ink rule under the column heads. */
export const TABLE_HEAD = `border-b-2 border-chart text-left text-chart-2 ${LABEL}`;
