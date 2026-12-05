import { z } from 'zod';

/** Every API error has this shape. `issues` is present for validation errors. */
export const ApiErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
  issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
});
export type ApiErrorBody = z.infer<typeof ApiErrorSchema>;

/** Philippine mobile number, normalised to E.164 (+639XXXXXXXXX). */
export const PH_MOBILE_REGEX = /^\+639\d{9}$/;

/**
 * Accepts the ways people actually type PH mobile numbers — 09171234567, 9171234567,
 * 639171234567, +63 917 123 4567 — and returns +639171234567, or null if it isn't one.
 */
export function normalizePhMobile(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, '');
  let rest: string;
  if (digits.startsWith('+63')) rest = digits.slice(3);
  else if (digits.startsWith('63')) rest = digits.slice(2);
  else if (digits.startsWith('0')) rest = digits.slice(1);
  else rest = digits;
  const e164 = `+63${rest}`;
  return PH_MOBILE_REGEX.test(e164) ? e164 : null;
}

export const PhoneSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const normalized = normalizePhMobile(value);
    if (!normalized) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a Philippine mobile number, e.g. 0917 123 4567',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const IdParamSchema = z.coerce.number().int().positive();
export const UuidSchema = z.uuid();
