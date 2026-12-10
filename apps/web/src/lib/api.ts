import { API_PREFIX, HealthResponseSchema } from '@barangay/shared';
// connectivity.ts also imports from this file; that's fine because neither uses the other
// while loading, only inside functions.
import { isNoSignal, reportReachable } from './connectivity';

/**
 * Empty in development (Vite proxies /api to the API on the same origin).
 * Set VITE_API_URL when the web app and the API are on different hosts.
 */
const API_BASE = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE}${API_PREFIX}${path}`;
}

/** 2G round trips can take seconds; give up after this so the app never hangs. */
export const REQUEST_TIMEOUT_MS = 20_000;

/** The request never reached the server (no signal, timeout). Safe to retry later. */
export class NetworkError extends Error {}

/** The server answered with an error. `code` is the `error` field of our error shape. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly body: unknown,
  ) {
    super(message);
  }
}

/**
 * fetch() for our API: JSON in/out, a timeout, and clear errors. Reports reachability to the
 * connectivity monitor so the offline banner reacts to real requests, not just timers.
 * `blob: true` returns a successful answer as a Blob (a photo) instead of reading it as text.
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit & { json?: unknown; timeoutMs?: number; blob?: boolean } = {},
): Promise<T> {
  const { json, timeoutMs = REQUEST_TIMEOUT_MS, headers, blob = false, ...rest } = init;
  if (isNoSignal()) {
    // The demo's "No signal" switch: fail exactly as a phone with no network would.
    reportReachable(false);
    throw new NetworkError('No signal');
  }
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      ...rest,
      headers: {
        ...(json === undefined ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
      body: json === undefined ? rest.body : JSON.stringify(json),
      signal: rest.signal ?? AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    reportReachable(false);
    throw new NetworkError(error instanceof Error ? error.message : 'Network error');
  }
  // 502/503/504 come from a proxy or load balancer in front of the API (Vite in development,
  // the host in production) when the API itself is down — that's "unreachable", not an answer.
  if (res.status >= 502 && res.status <= 504) {
    reportReachable(false);
    throw new NetworkError(`Server unavailable (${res.status})`);
  }
  reportReachable(true);

  if (blob && res.ok) return (await res.blob()) as T;
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    const err = (body ?? {}) as { error?: string; message?: string };
    throw new ApiError(res.status, err.error ?? 'http_error', err.message ?? res.statusText, body);
  }
  return body as T;
}

/**
 * True only if the API actually answered. This is our real "am I online?" signal —
 * navigator.onLine says true on Wi-Fi with no internet (DESIGN §2).
 */
export async function pingServer(timeoutMs = 8000): Promise<boolean> {
  if (isNoSignal()) return false;
  try {
    const res = await fetch(apiUrl('/health'), {
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return false;
    return HealthResponseSchema.safeParse(await res.json()).success;
  } catch {
    return false;
  }
}
