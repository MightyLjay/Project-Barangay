/**
 * Ask the browser not to wipe our offline data when the phone runs low on storage
 * (DESIGN §2). Chrome decides silently — installed PWAs are usually granted.
 * Returns whether storage is persistent; safe to call more than once.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
