import type { FacilityStatus, HelpRequestStatus } from '@barangay/shared';

/**
 * Mark colors for help-request status (bars, map pins), the same as the status badges: the
 * bulletin's one-hue ramp, darker the more a request needs someone (new, acknowledged, on the
 * way), then grey for closed ones. Red stays reserved for Request Help and 911. The light steps
 * are below 3:1 on white, so a label and count always sit beside the mark — color is never the
 * only way to read it.
 */
export const STATUS_COLORS: Record<HelpRequestStatus, string> = {
  new: '#0f3466',
  acknowledged: '#2e6ab5',
  en_route: '#a9cbee',
  resolved: '#7d8a99',
  cancelled: '#c9d1db',
};

/** Evacuation centers as on the bulletin's map: ink squares, amber when full. */
export const FACILITY_COLORS: Record<FacilityStatus, string> = {
  open: '#0e1b2c',
  full: '#e2a23b',
  closed: '#c9d1db',
};
