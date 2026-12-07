import { z } from 'zod';
import { AGE_GROUPS, CHECK_IN_STATUSES, LANGUAGES } from '../constants';
import { PhoneSchema } from './common';

/**
 * Residents never create a password or give an email (DESIGN §1). The phone makes its own id
 * (UUID) and a random secret; the server stores only a hash of the secret. Every request from
 * the phone then carries `X-Device-Token: <id>.<secret>`.
 */

export const MAX_HOUSEHOLD_MEMBERS = 30;

export const HouseholdMemberSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1, 'Enter a name').max(80),
  ageGroup: z.enum(AGE_GROUPS),
});
export type HouseholdMember = z.infer<typeof HouseholdMemberSchema>;

/** The whole profile, sent as a full replacement each time it changes. */
export const ResidentProfileSchema = z.object({
  id: z.uuid(),
  displayName: z.string().trim().min(1, 'Enter your name').max(80),
  barangayId: z.number().int().positive(),
  /** Optional. Lets responders call back and lets the LGU send SMS alerts. */
  phone: PhoneSchema.nullable(),
  language: z.enum(LANGUAGES),
  /** Which privacy notice the person accepted, and when (phone clock). */
  consentVersion: z.string().min(1).max(40),
  consentAt: z.iso.datetime(),
  smsAlerts: z.boolean(),
  household: z.array(HouseholdMemberSchema).max(MAX_HOUSEHOLD_MEMBERS),
});
export type ResidentProfile = z.output<typeof ResidentProfileSchema>;
export type ResidentProfileInput = z.input<typeof ResidentProfileSchema>;

/**
 * "I'm Safe" for one person. The phone sends one per person marked (self and/or household).
 * The server fills in the name, barangay and active incident.
 */
export const CheckInInputSchema = z.object({
  id: z.uuid(),
  /** Null = the resident themself. */
  memberId: z.uuid().nullable(),
  status: z.enum(CHECK_IN_STATUSES),
  /** The evacuation center they are at, when status is "evacuated". */
  facilityId: z.number().int().positive().nullable(),
  /** When the person pressed Send (phone clock). */
  at: z.iso.datetime(),
});
export type CheckInInput = z.infer<typeof CheckInInputSchema>;
