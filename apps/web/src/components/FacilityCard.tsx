import { useTranslation } from 'react-i18next';
import { Navigation, Phone } from 'lucide-react';
import { effectiveFacilityStatus, type Facility, type FacilityStatus } from '@barangay/shared';
import {
  directionsUrl,
  formatCount,
  formatDistance,
  formatRelativeTime,
  telHref,
} from '../lib/format';

// Red is reserved for Request Help and 911 (DESIGN §9), so "full" is the amber flag, not red.
const STATUS_STYLE: Record<Exclude<FacilityStatus, 'open'>, string> = {
  full: 'border border-mark bg-mark text-ink',
  closed: 'border border-field text-muted',
};

/** Only the exceptions get a flag: amber for full, a quiet outline for closed. */
export function FacilityStatusBadge({ status }: { status: FacilityStatus }) {
  const { t } = useTranslation();
  if (status === 'open') return null;
  return (
    <span
      className={`type-label inline-block shrink-0 rounded-[3px] px-1.5 py-0.5 ${STATUS_STYLE[status]}`}
    >
      {t(`centers.status.${status}`)}
    </span>
  );
}

function Occupancy({
  headcount,
  capacity,
  full,
}: {
  headcount: number | null;
  capacity: number | null;
  full: boolean;
}) {
  const { t, i18n } = useTranslation();
  if (capacity == null || capacity <= 0) return null;
  if (headcount == null) {
    return (
      <p className="text-base text-muted tabular-nums">
        {t('centers.capacity', { capacity: formatCount(capacity, i18n.language) })}
      </p>
    );
  }
  const share = Math.min(1, headcount / capacity);
  const label = t('centers.occupancy', {
    headcount: formatCount(headcount, i18n.language),
    capacity: formatCount(capacity, i18n.language),
  });
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-base text-ink tabular-nums">{label}</p>
      {/* Width set by an SVG attribute: the CSP forbids inline styles. */}
      <svg role="img" aria-label={label} className="block h-2 w-full max-w-72">
        <rect width="100%" height="8" rx="4" className="fill-sea-ink" />
        {share > 0 && (
          <rect
            width={`${Math.max(share * 100, 2)}%`}
            height="8"
            rx="4"
            className={full ? 'fill-ink' : 'fill-info'}
          />
        )}
      </svg>
    </div>
  );
}

/**
 * One evacuation center or relief point as a row of the bulletin list: where it is, how full it
 * is (or when and what it gives out), and the buttons to get there or call. Rows on a laptop,
 * stacked on a phone.
 */
export function FacilityCard({
  facility,
  barangayName,
  distanceKm,
}: {
  facility: Facility;
  barangayName: string | undefined;
  distanceKm: number | null;
}) {
  const { t, i18n } = useTranslation();
  const status = effectiveFacilityStatus(facility);
  const place = [barangayName && `Brgy. ${barangayName}`, facility.landmark]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className="grid gap-3 border-b border-line py-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,17rem)] lg:items-center lg:gap-8 lg:py-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-lg leading-snug font-semibold text-ink">{facility.name}</h3>
          <FacilityStatusBadge status={status} />
        </div>
        {place && <p className="text-base text-muted">{place}</p>}
        {distanceKm != null && (
          <p className="text-base font-semibold text-info tabular-nums">
            {t('centers.distance', { distance: formatDistance(distanceKm) })}
          </p>
        )}
        <p className="mt-1 text-sm text-muted">
          {t('centers.updated', { time: formatRelativeTime(facility.updatedAt, i18n.language) })}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-2 empty:hidden">
        {facility.kind === 'evacuation_center' && (
          <Occupancy
            headcount={facility.headcount}
            capacity={facility.capacity}
            full={status === 'full'}
          />
        )}
        {facility.scheduleText && (
          <p className="text-base">
            <span className="type-label mr-1 text-muted">{t('centers.schedule')}</span>{' '}
            {facility.scheduleText}
          </p>
        )}
        {facility.availableItemsText && (
          <p className="text-base">
            <span className="type-label mr-1 text-muted">{t('centers.items')}</span>{' '}
            {facility.availableItemsText}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 lg:justify-end">
        <a
          href={directionsUrl(facility)}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-ink px-4 text-base font-semibold text-white transition-colors duration-150 ease-out hover:bg-ink/85 lg:flex-none"
        >
          <Navigation aria-hidden="true" className="size-5" />
          {t('centers.directions')}
        </a>
        {facility.contactPhone && (
          <a
            href={telHref(facility.contactPhone)}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border-2 border-ink px-4 text-base font-semibold text-ink transition-colors duration-150 ease-out hover:bg-surface lg:flex-none"
          >
            <Phone aria-hidden="true" className="size-5" />
            {t('common.call')}
          </a>
        )}
      </div>
    </li>
  );
}
