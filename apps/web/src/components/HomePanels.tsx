import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Phone } from 'lucide-react';
import { effectiveFacilityStatus, type FacilityStatus } from '@barangay/shared';
import { useReference } from '../hooks/useReference';
import { telHref } from '../lib/format';
import { FacilityStatusBadge } from './FacilityCard';

/*
 * The home screen's right-hand column on laptop-sized screens. A phone shows a list of links
 * instead; a wide screen has room to show the answers themselves: which centers still have
 * space, and the numbers to call.
 */

const STATUS_ORDER: Record<FacilityStatus, number> = { open: 0, full: 1, closed: 2 };
const SHOWN = 4;

function Panel({
  title,
  more,
  children,
}: {
  title: string;
  more: { to: string; label: string };
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-line bg-white">
      <h2 className="border-b border-line px-4 py-3 text-lg font-bold text-ink">{title}</h2>
      <ul className="divide-y divide-line">{children}</ul>
      <Link
        to={more.to}
        className="flex min-h-12 items-center justify-between gap-2 border-t border-line px-4 text-base font-semibold text-info hover:bg-slate-50"
      >
        {more.label}
        <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
      </Link>
    </section>
  );
}

/** Evacuation centers with space first, then full, then closed; most free places first. */
export function CentersPanel() {
  const { t } = useTranslation();
  const { facilities, barangays } = useReference();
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
    <Panel
      title={t('home.evacuationCenters')}
      more={{ to: '/centers', label: t('home.seeAllCenters', { count: centers.length }) }}
    >
      {centers.slice(0, SHOWN).map(({ facility, status }) => {
        const barangay = barangayNames.get(facility.barangayId);
        const space =
          facility.capacity == null || facility.capacity <= 0
            ? null
            : facility.headcount == null
              ? t('centers.capacity', { capacity: facility.capacity })
              : t('centers.occupancy', {
                  headcount: facility.headcount,
                  capacity: facility.capacity,
                });
        return (
          <li key={facility.id} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="leading-snug font-semibold text-ink">{facility.name}</p>
              <p className="text-base text-muted tabular-nums">
                {[barangay && `Brgy. ${barangay}`, space].filter(Boolean).join(' · ')}
              </p>
            </div>
            <FacilityStatusBadge status={status} />
          </li>
        );
      })}
    </Panel>
  );
}

/**
 * 911 and the LGU's own numbers as call buttons, right under "What do you need?": calling is the
 * other urgent action. Barangay numbers stay on the Hotlines page.
 */
export function HotlineButtons() {
  const { t } = useTranslation();
  const { hotlines } = useReference();
  const local = hotlines
    .filter((h) => h.barangayId === null && h.number.replace(/\D/g, '') !== '911')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label))
    .slice(0, 5);
  const rows = [{ id: 0, label: t('emergency.hotlineLabel'), number: '911' }, ...local];

  return (
    <section className="flex flex-col gap-3 lg:gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold text-ink lg:text-2xl">{t('home.hotlines')}</h2>
        <Link
          to="/hotlines"
          className="flex min-h-11 items-center gap-1 text-base font-semibold text-info underline-offset-4 hover:underline"
        >
          {t('home.allHotlines')}
          <ChevronRight aria-hidden="true" className="size-5" />
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {rows.map((h) => {
          const emergency = h.number === '911';
          return (
            <li key={h.id}>
              <a
                href={telHref(h.number)}
                aria-label={t('hotlines.callAria', { label: h.label, number: h.number })}
                className={`flex min-h-18 items-center gap-3 rounded-lg border bg-white px-4 py-3 ${
                  emergency ? 'border-help hover:bg-red-50' : 'border-line hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                    emergency ? 'bg-help text-white' : 'bg-slate-100 text-ink'
                  }`}
                >
                  <Phone aria-hidden="true" className="size-5" strokeWidth={2.25} />
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate text-base text-muted">{h.label}</span>
                  <span
                    className={`text-xl font-bold tabular-nums ${emergency ? 'text-help' : 'text-ink'}`}
                  >
                    {h.number}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
