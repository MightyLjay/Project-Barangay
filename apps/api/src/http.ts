import type { z } from 'zod';

type Issue = { path: string; message: string };

/**
 * Throw this from any route to send a clean error response:
 *   throw new HttpError(404, 'not_found', 'No such facility');
 * The error handler turns it into { error: code, message, issues? }.
 */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues?: Issue[];

  constructor(status: number, code: string, message: string, issues?: Issue[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

/** Validates input against a shared Zod schema, or throws a 400 listing every invalid field. */
export function parseInput<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new HttpError(
      400,
      'validation_error',
      'Some fields are invalid',
      result.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

/** Parses a numeric :id route parameter. */
export function idParam(value: string | undefined): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'bad_id', 'Invalid id');
  return id;
}
