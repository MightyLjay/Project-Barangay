import { API_PREFIX, HealthResponseSchema } from '@barangay/shared';

/**
 * Empty in development (Vite proxies /api to the API on the same origin).
 * Set VITE_API_URL when the web app and the API are on different hosts.
 */
const API_BASE = import.meta.env.VITE_API_URL ?? '';

export function apiUrl(path: string): string {
  return `${API_BASE}${API_PREFIX}${path}`;
}

/**
 * True only if the API actually answered. This is our real "am I online?" signal —
 * navigator.onLine says true on Wi-Fi with no internet (DESIGN §2).
 * The timeout is generous because 2G round trips can take seconds.
 */
export async function pingServer(timeoutMs = 8000): Promise<boolean> {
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
