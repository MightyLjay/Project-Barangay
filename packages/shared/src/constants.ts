/**
 * Domain vocabulary shared by the web app, the API, and (later) the SMS parser.
 * Keep these in sync with docs/DESIGN.md §4. Changing a value here is a database
 * migration, so treat the strings as permanent once real data exists.
 */

/** Staff roles. Residents are not "users" — they are identified by a device token. */
export const STAFF_ROLES = ['admin', 'responder'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const HELP_REQUEST_TYPES = ['rescue', 'medical', 'food_water', 'shelter', 'other'] as const;
export type HelpRequestType = (typeof HELP_REQUEST_TYPES)[number];

/**
 * Help request status is a forward-only state machine (DESIGN §7):
 * new → acknowledged → en_route → resolved. `cancelled` is a side exit.
 * The array order is the progress order.
 */
export const HELP_REQUEST_STATUSES = [
  'new',
  'acknowledged',
  'en_route',
  'resolved',
  'cancelled',
] as const;
export type HelpRequestStatus = (typeof HELP_REQUEST_STATUSES)[number];

export const FACILITY_KINDS = ['evacuation_center', 'relief_point'] as const;
export type FacilityKind = (typeof FACILITY_KINDS)[number];

/** Where a record came from. */
export const RECORD_SOURCES = ['app', 'sms', 'staff'] as const;
export type RecordSource = (typeof RECORD_SOURCES)[number];

/**
 * Languages. `tl` = Tagalog/Filipino, `ceb` = Cebuano/Bisaya (third language still to be
 * confirmed — see docs/PROGRESS.md Q4). UI_LANGUAGES are the ones with finished translations.
 */
export const LANGUAGES = ['en', 'tl', 'ceb'] as const;
export type Language = (typeof LANGUAGES)[number];
export const UI_LANGUAGES = ['en', 'tl'] as const satisfies readonly Language[];
export type UiLanguage = (typeof UI_LANGUAGES)[number];

export const API_PREFIX = '/api/v1';
