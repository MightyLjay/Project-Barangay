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
import { LABEL } from './bulletin';
import { SupplyList } from './Supplies';

/*
 * Evacuation centers and relief points as the bulletin's ruled rows (apps/web/DESIGN.md): a 2px
 * ink head rule with condensed column heads on laptops, 1px hairlines between rows, tabular
 * counts over a space bar, and an amber FULL flag (amber marks the exception).
 */

/** People over capacity as a 6px bar. Width by SVG attribute: the CSP forbids inline styles. */
export function SpaceBar({
  headcount,
  capacity,
  full,
}: {
  headcount: number;
  capacity: number;
  full: boolean;
}) {
  const share = capacity > 0 ? Math.min(100, (headcount / capacity) * 100) : 0;
  return (
    <svg aria-hidden="true" className="h-1.5 w-full">
      <rect width="100%" height="6" rx="3" className="fill-rule" />
      <rect
        width={`${share > 0 ? Math.max(share, 2) : 0}%`}
        height="6"
        rx="3"
        className={full ? 'fill-chart' : 'fill-sea'}
      />
    </svg>
  );
}

/** Open in plain text; full on the amber flag; closed in quiet ink. */
export function FacilityStatusFlag({ status }: { status: FacilityStatus }) {
  const { t } = useTranslation();
  const label = t(`centers.status.${status}`);
  if (status === 'full') {
    return (
      <span className="inline-block rounded-[3px] bg-signal-amber px-1.5 pt-0.5 pb-px font-display text-base leading-tight tracking-[0.06em] uppercase">
        {label}
      </span>
    );
  }
  return (
    <span className={`font-semibold ${status === 'open' ? 'text-chart' : 'text-chart-2'}`}>
      {label}
    </span>
  );
}

function Occupancy({ facility, status }: { facility: Facility; status: FacilityStatus }) {
  const { t, i18n } = useTranslation();
  const { headcount, capacity } = facility;
  if (capacity == null || capacity <= 0) return <span className="text-chart-2">—</span>;
  if (headcount == null) {
    return <span className="tabular-nums">{t('centers.capacity', { capacity })}</span>;
  }
  return (
    <span className="flex flex-col gap-1.5">
      <span className="tabular-nums">
        {t('centers.occupancy', {
          headcount: formatCount(headcount, i18n.language),
          capacity: formatCount(capacity, i18n.language),
        })}
      </span>
      <SpaceBar headcount={headcount} capacity={capacity} full={status === 'full'} />
    </span>
  );
}

/** A small label shown above a value on phones, where there are no column heads. */
function CellLabel({ children }: { children: string }) {
  return <span className={`${LABEL} block text-chart-2 lg:hidden`}>{children}</span>;
}

// The actions column has a fixed width, so the head row and every row share the same columns.
// Both lists share the columns: the place (with its supplies under it), people or schedule,
// status, actions.
const CENTER_COLS = 'lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_6rem_15rem]';
const RELIEF_COLS = CENTER_COLS;

export function FacilityRows({
  rows,
  kind,
  barangayNames,
}: {
  rows: { facility: Facility; distance: number | null }[];
  kind: Facility['kind'];
  barangayNames: Map<number, string>;
}) {
  const { t, i18n } = useTranslation();
  const center = kind === 'evacuation_center';
  const cols = center ? CENTER_COLS : RELIEF_COLS;

  return (
    <div>
      {/* Laptops: column heads, as in the bulletin's tables. Each row reads on its own too. */}
      <div
        aria-hidden="true"
        className={`hidden gap-x-6 border-b-2 border-chart pb-2 text-chart-2 lg:grid ${cols} ${LABEL}`}
      >
        <span>{center ? t('bulletin.colCenter') : t('centers.colPoint')}</span>
        <span>{center ? t('bulletin.colPeople') : t('centers.schedule')}</span>
        <span>{t('bulletin.colStatus')}</span>
        <span />
      </div>
      <ul className="border-t-2 border-chart lg:border-t-0">
        {rows.map(({ facility, distance }) => {
          const status = effectiveFacilityStatus(facility);
          const barangay = barangayNames.get(facility.barangayId);
          const place = [barangay && `Brgy. ${barangay}`, facility.landmark]
            .filter(Boolean)
            .join(' · ');
          return (
            <li
              key={facility.id}
              className={`grid gap-x-6 gap-y-3 border-b border-rule py-4 lg:items-start ${cols}`}
            >
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg leading-snug font-semibold">{facility.name}</h3>
                  {place && <p className="text-base text-chart-2">{place}</p>}
                  {distance != null && (
                    <p className="text-base font-semibold text-sea">
                      {t('centers.distance', { distance: formatDistance(distance) })}
                    </p>
                  )}
                  {(facility.supplies?.length ?? 0) > 0 ? (
                    <div className="mt-2.5">
                      <SupplyList supplies={facility.supplies} />
                    </div>
                  ) : (
                    facility.availableItemsText && (
                      <p className="mt-1 text-base">
                        <span className="font-semibold">{t('centers.items')}:</span>{' '}
                        {facility.availableItemsText}
                      </p>
                    )
                  )}
                </div>
                <span className="shrink-0 pt-0.5 lg:hidden">
                  <FacilityStatusFlag status={status} />
                </span>
              </div>

              {center ? (
                <div className="lg:pt-1">
                  <CellLabel>{t('bulletin.colPeople')}</CellLabel>
                  <Occupancy facility={facility} status={status} />
                </div>
              ) : (
                <div className="lg:pt-1">
                  <CellLabel>{t('centers.schedule')}</CellLabel>
                  <span>{facility.scheduleText || '—'}</span>
                </div>
              )}

              <div className="hidden lg:block lg:pt-1">
                <FacilityStatusFlag status={status} />
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <a
                  href={directionsUrl(facility)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-chart px-3.5 text-base font-semibold text-white transition-colors duration-150 ease-out hover:bg-chart-2 lg:flex-none"
                >
                  <Navigation aria-hidden="true" className="size-5" />
                  {t('centers.directions')}
                </a>
                {facility.contactPhone && (
                  <a
                    href={telHref(facility.contactPhone)}
                    aria-label={t('hotlines.callAria', {
                      label: facility.name,
                      number: facility.contactPhone,
                    })}
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border-2 border-chart px-3.5 text-base font-semibold transition-colors duration-150 ease-out hover:bg-white lg:flex-none"
                  >
                    <Phone aria-hidden="true" className="size-5" />
                    {t('common.call')}
                  </a>
                )}
                <p className="basis-full text-sm text-chart-2 lg:text-right">
                  {t('centers.updated', {
                    time: formatRelativeTime(facility.updatedAt, i18n.language),
                  })}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
