import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Phone } from 'lucide-react';
import { effectiveFacilityStatus, type FacilityStatus } from '@barangay/shared';
import { useReference } from '../hooks/useReference';
import { formatClock, formatCount, telHref } from '../lib/format';
import { SectionHeading } from './SectionHeading';

/*
 * The home screen's information row on laptop-sized screens. A phone shows a list of links
 * instead; a wide screen has room to show the answers themselves: which centers still have
 * space, and the numbers to call.
 */

const STATUS_ORDER: Record<FacilityStatus, number> = { open: 0, full: 1, closed: 2 };
const SHOWN = 4;

const moreLink =
  'flex min-h-11 items-center gap-1 self-start text-base font-semibold text-info underline-offset-4 hover:underline';

/**
 * Evacuation centers as a bulletin table: space first, then full, then closed; most free places
 * first. Each count carries a bar and the time the numbers were saved on this phone.
 */
export function CentersTable() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { meta, facilities, barangays } = useReference();
  const barangayNames = new Map(barangays.map((b) => [b.id, b.name]));
  const centers = facilities
    .filter((f) => f.kind === 'evacuation_center')
    .map((facility) => ({
      facility,
      status: effectiveFacilityStatus(facility),
      free: facility.capacity == null ? -1 : facility.capacity - (facility.headcount ?? 0),
    }))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.free - a.free);
  if (centers.length === 0) return null;

  return (
    <section aria-labelledby="home-centers" className="flex flex-col">
      <SectionHeading
        id="home-centers"
        title={t('home.evacuationCenters')}
        stamp={meta && t('home.asOf', { time: formatClock(meta.fetchedAt, lang) })}
      />
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="type-label py-2 pr-4 text-muted">
              {t('home.centerColumn')}
            </th>
            <th scope="col" colSpan={2} className="type-label py-2 text-muted">
              {t('home.spaceColumn')}
            </th>
          </tr>
        </thead>
        <tbody>
          {centers.slice(0, SHOWN).map(({ facility, status }) => {
            const barangay = barangayNames.get(facility.barangayId);
            const { headcount, capacity } = facility;
            const known = capacity != null && capacity > 0;
            const share = known && headcount != null ? Math.min(1, headcount / capacity) : 0;
            return (
              <tr key={facility.id} className="border-b border-line align-top">
                <th scope="row" className="py-3 pr-4 font-normal">
                  <span className="block leading-snug font-semibold text-ink">{facility.name}</span>
                  {barangay && <span className="text-sm text-muted">Brgy. {barangay}</span>}
                </th>
                <td className="w-[34%] py-3 pr-4 align-middle">
                  {known && headcount != null && (
                    <svg aria-hidden="true" className="block h-2 w-full">
                      <rect width="100%" height="8" rx="4" className="fill-sea-ink" />
                      {share > 0 && (
                        <rect
                          width={`${Math.max(share * 100, 2)}%`}
                          height="8"
                          rx="4"
                          className={status === 'full' ? 'fill-ink' : 'fill-info'}
                        />
                      )}
                    </svg>
                  )}
                </td>
                <td className="py-3 text-right align-middle whitespace-nowrap tabular-nums">
                  <span className="text-base text-ink">
                    {!known
                      ? t('home.noCapacity')
                      : headcount == null
                        ? t('centers.capacity', { capacity: formatCount(capacity, lang) })
                        : `${formatCount(headcount, lang)} / ${formatCount(capacity, lang)}`}
                  </span>
                  <StatusFlag status={status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Link to="/centers" className={`${moreLink} mt-2`}>
        {t('home.seeAllCenters', { count: centers.length })}
        <ChevronRight aria-hidden="true" className="size-5" />
      </Link>
    </section>
  );
}

/** Only the exceptions get a flag: amber for full, a quiet outline for closed. */
function StatusFlag({ status }: { status: FacilityStatus }) {
  const { t } = useTranslation();
  if (status === 'open') return null;
  return (
    <span
      className={`type-label ml-2 inline-block rounded-[3px] px-1.5 py-0.5 align-[0.1em] ${
        status === 'full' ? 'bg-mark text-ink' : 'border border-field text-muted'
      }`}
    >
      {t(`centers.status.${status}`)}
    </span>
  );
}

/**
 * 911 and the LGU's own numbers as call rows: calling is the other urgent action. Barangay
 * numbers stay on the Hotlines page.
 */
export function HotlineButtons() {
  const { t } = useTranslation();
  const { hotlines } = useReference();
  const local = hotlines
    .filter((h) => h.barangayId === null && h.number.replace(/\D/g, '') !== '911')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
    .slice(0, 4);
  const rows = [{ id: 0, label: t('emergency.hotlineLabel'), number: '911' }, ...local];

  return (
    <section aria-labelledby="home-hotlines" className="flex flex-col">
      <SectionHeading
        id="home-hotlines"
        title={t('home.hotlines')}
        action={
          <Link to="/hotlines" className={moreLink}>
            {t('home.allHotlines')}
            <ChevronRight aria-hidden="true" className="size-5" />
          </Link>
        }
      />
      <ul className="flex flex-col">
        {rows.map((h) => {
          const emergency = h.number === '911';
          return (
            <li key={h.id} className="border-b border-line">
              <a
                href={telHref(h.number)}
                aria-label={t('hotlines.callAria', { label: h.label, number: h.number })}
                className="group flex min-h-16 items-center gap-4 py-2 pr-1"
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                    emergency ? 'bg-help text-white' : 'bg-ink text-white'
                  }`}
                >
                  <Phone aria-hidden="true" className="size-5" strokeWidth={2.25} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-base text-muted">{h.label}</span>
                  <span
                    className={`type-heading text-2xl tabular-nums ${emergency ? 'text-help' : 'text-ink'}`}
                  >
                    {h.number}
                  </span>
                </span>
                <span
                  className={`type-label rounded-md border-2 px-3 py-2 transition-colors duration-150 ease-out ${
                    emergency
                      ? 'border-help text-help group-hover:bg-help group-hover:text-white'
                      : 'border-ink text-ink group-hover:bg-ink group-hover:text-white'
                  }`}
                >
                  {t('common.call')}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
