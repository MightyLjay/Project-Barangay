import { z } from 'zod';
import { STAFF_ROLES } from '../constants';

export const LoginRequestSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(200),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const StaffUserSchema = z.object({
  id: z.uuid(),
  orgId: z.number().int(),
  name: z.string(),
  email: z.string(),
  role: z.enum(STAFF_ROLES),
  barangayIds: z.array(z.number().int()),
  isActive: z.boolean(),
});
export type StaffUser = z.infer<typeof StaffUserSchema>;

export const LoginResponseSchema = z.object({
  token: z.string(),
  expiresAt: z.iso.datetime(),
  user: StaffUserSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

/** Minimum 10 characters: long enough to resist guessing, short enough for barangay staff. */
export const PasswordSchema = z.string().min(10, 'Use at least 10 characters').max(200);

export const CreateUserRequestSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().trim().toLowerCase(),
  password: PasswordSchema,
  role: z.enum(STAFF_ROLES),
  barangayIds: z.array(z.number().int().positive()).default([]),
});
export type CreateUserRequest = z.input<typeof CreateUserRequestSchema>;

export const UpdateUserRequestSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  role: z.enum(STAFF_ROLES).optional(),
  barangayIds: z.array(z.number().int().positive()).optional(),
  isActive: z.boolean().optional(),
  password: PasswordSchema.optional(),
});
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;

export const AuditLogEntrySchema = z.object({
  id: z.number(),
  actorUserId: z.string().nullable(),
  actorName: z.string().nullable(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().nullable(),
  before: z.unknown().nullable(),
  after: z.unknown().nullable(),
  ip: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;
