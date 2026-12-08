import { useTranslation } from 'react-i18next';
import { CircleAlert, CircleCheck, CircleX, Navigation, Phone } from 'lucide-react';
import { effectiveFacilityStatus, type Facility, type FacilityStatus } from '@barangay/shared';
import { directionsUrl, formatDistance, formatRelativeTime, telHref } from '../lib/format';

// Red is reserved for Request Help and 911 (DESIGN §9), so "full" is amber, not red.
const STATUS_STYLE: Record<FacilityStatus, { className: string; icon: typeof CircleCheck }> = {
  open: { className: 'border-safe bg-green-50 text-safe', icon: CircleCheck },
  full: { className: 'border-amber-600 bg-amber-50 text-amber-800', icon: CircleAlert },
  closed: { className: 'border-slate-400 bg-slate-100 text-slate-700', icon: CircleX },
};

export function FacilityStatusBadge({ status }: { status: FacilityStatus }) {
  const { t } = useTranslation();
  const { className, icon: Icon } = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${className}`}
    >
      <Icon aria-hidden="true" className="size-4" strokeWidth={2.25} />
      {t(`centers.status.${status}`)}
    </span>
  );
}

function Occupancy({ headcount, capacity }: { headcount: number | null; capacity: number | null }) {
  const { t } = useTranslation();
  if (capacity == null || capacity <= 0) return null;
  if (headcount == null) {
    return <p className="text-base text-muted">{t('centers.capacity', { capacity })}</p>;
  }
  const percent = Math.min(100, Math.round((headcount / capacity) * 100));
  return (
    <div className="flex flex-col gap-1">
      <p className="text-base font-medium">{t('centers.occupancy', { headcount, capacity })}</p>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuenow={Math.min(headcount, capacity)}
        aria-label={t('centers.occupancy', { headcount, capacity })}
      >
        <div
          className={`h-full ${percent >= 80 ? 'bg-amber-500' : 'bg-safe'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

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
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg leading-snug font-semibold text-ink">{facility.name}</h3>
          {place && <p className="text-base text-muted">{place}</p>}
          {distanceKm != null && (
            <p className="text-base font-medium text-info">
              {t('centers.distance', { distance: formatDistance(distanceKm) })}
            </p>
          )}
        </div>
        <FacilityStatusBadge status={status} />
      </div>

      {facility.kind === 'evacuation_center' && (
        <Occupancy headcount={facility.headcount} capacity={facility.capacity} />
      )}
      {facility.scheduleText && (
        <p className="text-base">
          <span className="font-semibold">{t('centers.schedule')}:</span> {facility.scheduleText}
        </p>
      )}
      {facility.availableItemsText && (
        <p className="text-base">
          <span className="font-semibold">{t('centers.items')}:</span> {facility.availableItemsText}
        </p>
      )}

      {/* In a grid of cards, keep the buttons on one line at the bottom of every card. */}
      <div className="flex flex-wrap gap-2 lg:mt-auto">
        <a
          href={directionsUrl(facility)}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-ink px-4 text-base font-semibold text-white hover:bg-ink/90"
        >
          <Navigation aria-hidden="true" className="size-5" />
          {t('centers.directions')}
        </a>
        {facility.contactPhone && (
          <a
            href={telHref(facility.contactPhone)}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border-2 border-ink px-4 text-base font-semibold text-ink hover:bg-slate-50"
          >
            <Phone aria-hidden="true" className="size-5" />
            {t('common.call')}
          </a>
        )}
      </div>
      <p className="text-sm text-muted">
        {t('centers.updated', { time: formatRelativeTime(facility.updatedAt, i18n.language) })}
      </p>
    </li>
  );
}
