import type { FacilityStatus, HelpRequestStatus } from '@barangay/shared';

/**
 * Mark colors for help-request status (bars, map pins). The same meaning as the status badges:
 * New is the strongest neutral (navy) because red is reserved for Request Help and 911.
 * Checked with the dataviz validator: every adjacent pair stays apart under color blindness
 * (worst ΔE 10.3). Gray and amber are below 3:1 on white, so a label and count always sit
 * beside the mark — color is never the only way to read it.
 */
export const STATUS_COLORS: Record<HelpRequestStatus, string> = {
  new: '#0f2747',
  acknowledged: '#2e6bd9',
  en_route: '#d97706',
  resolved: '#067647',
  cancelled: '#98a2b3',
};

export const FACILITY_COLORS: Record<FacilityStatus, string> = {
  open: '#067647',
  full: '#d97706',
  closed: '#98a2b3',
};
