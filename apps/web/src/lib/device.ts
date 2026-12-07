import { db, type DeviceIdentity } from './db';

/** 32 random bytes, base64url — the phone's half of the device token. */
function newSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

/**
 * This phone's identity, created on first use. Call inside a transaction that includes
 * `db.device` when it is part of a larger write.
 */
export async function ensureDevice(): Promise<DeviceIdentity> {
  const existing = await db.device.get('me');
  if (existing) return existing;
  const device: DeviceIdentity = { key: 'me', id: crypto.randomUUID(), secret: newSecret() };
  await db.device.put(device);
  return device;
}

/** The `X-Device-Token` header, or nothing if this phone has never needed an identity. */
export async function deviceHeader(): Promise<Record<string, string>> {
  const device = await db.device.get('me');
  return device ? { 'x-device-token': `${device.id}.${device.secret}` } : {};
}
