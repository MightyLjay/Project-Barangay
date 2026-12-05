export type Position = { lat: number; lng: number; accuracyM: number };

/**
 * One-shot location request. GPS works without mobile data, but a cold fix can take a while,
 * so we accept a reading up to 5 minutes old and give up after `timeoutMs`.
 * Only call this from a button press — never ask for location the moment a screen opens.
 */
export function getPosition(timeoutMs = 20_000): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Location is not supported on this phone'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: Math.round(pos.coords.accuracy),
        }),
      (error) => reject(new Error(error.message)),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 },
    );
  });
}
