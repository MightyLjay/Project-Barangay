/**
 * Locale-aware formatting. Browsers know Filipino as "fil"; our UI code is "tl".
 */
export function intlLocale(language: string): string {
  return language === 'tl' ? 'fil-PH' : 'en-PH';
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

/** "5 minutes ago" / "5 minuto ang nakalipas". Under a minute reads as "now". */
export function formatRelativeTime(timestamp: number | string, language: string): string {
  const time = typeof timestamp === 'string' ? Date.parse(timestamp) : timestamp;
  const diff = time - Date.now();
  const rtf = new Intl.RelativeTimeFormat(intlLocale(language), { numeric: 'auto' });
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return rtf.format(0, 'second');
}

/** "850 m" under 1 km, otherwise "2.4 km". */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** tel: links must not contain spaces or brackets. */
export function telHref(number: string): string {
  return `tel:${number.replace(/[^\d+]/g, '')}`;
}

/** Opens turn-by-turn directions in Google Maps (the app on Android, the website elsewhere). */
export function directionsUrl(place: { lat: number | null; lng: number | null; name: string }) {
  if (place.lat != null && place.lng != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}`;
}
