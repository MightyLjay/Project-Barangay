import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  CopyPlus,
  FileBarChart,
  RefreshCw,
  ShieldQuestion,
  Timer,
  TriangleAlert,
  WifiOff,
} from 'lucide-react';
import { TABLE_HEAD } from '../../components/bulletin';
import { FacilityStatusFlag } from '../../components/Facilities';
import { SEA_BUTTON } from '../../components/ResidentPage';
import { WindSignalTag } from '../../components/WindSignal';
import {
  FACILITY_STATUSES,
  HELP_REQUEST_STATUSES,
  OPEN_HELP_STATUSES,
  effectiveFacilityStatus,
  type DashboardSummary,
  type Facility,
} from '@barangay/shared';
import { Alert } from '../../components/Alert';
import { inputClass } from '../../components/formStyles';
import { useConnectivity } from '../../hooks/useConnectivity';
import { useNow, useReference } from '../../hooks/useReference';
import { fetchFacilities, fetchIncidents, fetchSummary } from '../../lib/admin';
import { formatCount, formatDateTime, formatElapsed, formatRelativeTime } from '../../lib/format';
import { refreshStaffList } from '../../lib/staff';
import { useStaffRequests, useStaffSession } from '../hooks';
import { useErrorMessage, usePolling, useServerData } from '../ui';
import { FACILITY_COLORS, STATUS_COLORS } from './colors';
import type { MapPin } from './DashboardMap';

const DashboardMap = lazy(() => import('./DashboardMap'));
const POLL_MS = 30_000;
const OPEN: readonly string[] = OPEN_HELP_STATUSES;

/**
 * The coordinator's overview: what is waiting, where, and how full the evacuation centers are.
 * Online only, refreshed every 30 s. Responders see the same view for their barangays.
 */
export default function StaffDashboard() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();
  const online = useConnectivity();
  const errorMessage = useErrorMessage();
  const { session } = useStaffSession();
  const { barangays } = useReference();
  const requests = useStaffRequests();
  useNow(POLL_MS);

  const [incidentId, setIncidentId] = useState<number | ''>('');
  const incidents = useServerData(fetchIncidents, []);
  const summary = useServerData(() => fetchSummary(incidentId || undefined), [incidentId]);
  const facilities = useServerData(fetchFacilities, []);

  function refreshAll() {
    void summary.reload();
    void facilities.reload();
    void refreshStaffList().catch(() => {});
  }
  usePolling(refreshAll, POLL_MS, online);
  // The map's request pins come from the request list on this phone: bring it up to date now.
  useEffect(() => {
    if (online) void refreshStaffList().catch(() => {});
  }, [online]);

  // Responders see the centers of their own barangays; admins see every center.
  const centers = useMemo(() => {
    const scope = session?.user.role === 'admin' ? null : (session?.user.barangayIds ?? []);
    return (facilities.data ?? []).filter(
      (f) =>
        !f.archived && (scope === null || (f.barangayId !== null && scope.includes(f.barangayId))),
    );
  }, [facilities.data, session]);
  const openRequests = useMemo(
    () => requests.filter((r) => r.duplicateOf === null && OPEN.includes(r.status)),
    [requests],
  );
  const pins: MapPin[] = useMemo(
    () =>
      openRequests
        .filter((r) => r.lat != null && r.lng != null)
        .map((r) => ({ id: r.id, lat: r.lat!, lng: r.lng!, status: r.status })),
    [openRequests],
  );
  const noGps = openRequests.length - pins.length;

  const barangayName = (id: number | null) =>
    barangays.find((b) => b.id === id)?.name ?? t('staff.noBarangay');
  const withCenter = barangays.filter((b) => b.centerLat != null && b.centerLng != null);
  const fallbackCenter: [number, number] = withCenter.length
    ? [
        withCenter.reduce((sum, b) => sum + b.centerLat!, 0) / withCenter.length,
        withCenter.reduce((sum, b) => sum + b.centerLng!, 0) / withCenter.length,
      ]
    : [12.8797, 121.774]; // the Philippines

  const data = summary.data;
  const otherIncidents = (incidents.data ?? []).filter((i) => i.status === 'closed');

  return (
    <div className="flex flex-col">
      {/* The bulletin band: the incident, when it was read, and the four readings that matter. */}
      <section aria-labelledby="dashboard-title" className="bulletin-sea text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pt-5 pb-6 lg:gap-6 lg:px-8 lg:pt-8 lg:pb-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="dashboard-title"
                className="font-display text-[1.75rem] leading-none text-balance uppercase sm:text-3xl lg:text-[2.5rem]"
              >
                {/* The screen's name for screen readers; the band shows the incident. */}
                <span className="sr-only">{t('dashboard.title')}: </span>
                {data?.incident
                  ? `${t(`incident.type.${data.incident.type}`)}: ${data.incident.name}`
                  : t('dashboard.noIncidentTitle')}
              </h2>
              <p className="mt-1.5 text-base text-sea-ink tabular-nums lg:mt-2">
                {data?.incident
                  ? data.incident.status === 'active'
                    ? t('dashboard.since', { time: formatDateTime(data.incident.startedAt, lang) })
                    : t('dashboard.closedIncident', {
                        from: formatDateTime(data.incident.startedAt, lang),
                        to: formatDateTime(data.incident.closedAt!, lang),
                      })
                  : data
                    ? t('dashboard.noIncident')
                    : null}
                {summary.loadedAt && (
                  <>
                    {' · '}
                    {t('dashboard.updated', { time: formatRelativeTime(summary.loadedAt, lang) })}
                  </>
                )}
              </p>
              {data?.incident?.windSignal && (
                <p className="mt-2.5 lg:mt-3">
                  <WindSignalTag signal={data.incident.windSignal} />
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              <Link to="/staff/report" className={SEA_BUTTON}>
                <FileBarChart aria-hidden="true" className="size-5" />
                <span className="hidden sm:inline">{t('report.open')}</span>
              </Link>
              <button
                type="button"
                onClick={refreshAll}
                disabled={!online || summary.loading}
                aria-label={t('staff.refresh')}
                className={SEA_BUTTON}
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`size-5 ${summary.loading ? 'motion-safe:animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">{t('staff.refresh')}</span>
              </button>
            </div>
          </div>
          {data && <KpiRow data={data} />}
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 lg:gap-10 lg:px-8 lg:py-10">
        {otherIncidents.length > 0 && (
          <label className="flex flex-col gap-1 sm:w-80">
            <span className="text-sm font-semibold">{t('dashboard.showIncident')}</span>
            <select
              value={incidentId}
              onChange={(e) => setIncidentId(e.target.value ? Number(e.target.value) : '')}
              className={inputClass}
            >
              <option value="">{t('dashboard.currentIncident')}</option>
              {otherIncidents.map((incident) => (
                <option key={incident.id} value={incident.id}>
                  {incident.name} ({formatDateTime(incident.startedAt, lang)})
                </option>
              ))}
            </select>
          </label>
        )}

        {!online && (
          <Alert tone="warning" icon={WifiOff}>
            {data ? t('dashboard.offlineStale') : t('staff.needsInternet')}
          </Alert>
        )}
        {online && summary.error != null && (
          <Alert tone="warning" icon={TriangleAlert}>
            {errorMessage(summary.error)}
          </Alert>
        )}
        {!data && summary.loading && (
          <p className="text-base text-chart-2">{t('dashboard.loading')}</p>
        )}

        {data && (
          <>
            <Attention data={data} />

            <div className="grid gap-8 [&>*]:min-w-0 lg:grid-cols-2 lg:gap-12">
              <StatusSplit data={data} />
              <ByNeed data={data} />
            </div>

            <section className="flex flex-col gap-3" aria-labelledby="map-heading">
              <SectionHead
                id="map-heading"
                title={t('dashboard.mapTitle')}
                aside={
                  noGps > 0 && (
                    <p className="text-sm text-chart-2">{t('dashboard.noGps', { count: noGps })}</p>
                  )
                }
              />
              {online ? (
                <Suspense fallback={<div className="h-[26rem] rounded-md bg-rule" />}>
                  <DashboardMap
                    pins={pins}
                    facilities={centers}
                    fallbackCenter={fallbackCenter}
                    label={t('dashboard.mapTitle')}
                    openLabel={t('dashboard.openRequest')}
                    onOpenRequest={(id) => navigate(`/staff/requests/${id}`)}
                    describePin={(pin) => {
                      const r = openRequests.find((x) => x.id === pin.id)!;
                      return {
                        title: `#${r.refCode} · ${t(`help.type.${r.type}`)}`,
                        lines: [
                          `${t('staff.people', { count: r.peopleCount })} · ${t(`staff.status.${r.status}`)}`,
                          r.landmark ?? barangayName(r.barangayId),
                          t('staff.waiting', { time: formatElapsed(r.receivedAt, lang) }),
                        ],
                      };
                    }}
                    describeFacility={(f) => ({
                      title: f.name,
                      lines: [
                        `${t(`dashboard.kind.${f.kind}`)} · ${t(`centers.status.${effectiveFacilityStatus(f)}`)}`,
                        f.capacity != null
                          ? t('centers.occupancy', {
                              headcount: f.headcount ?? 0,
                              capacity: f.capacity,
                            })
                          : '',
                      ].filter(Boolean),
                    })}
                  />
                </Suspense>
              ) : (
                <p className="text-base text-chart-2">{t('dashboard.mapOffline')}</p>
              )}
              <MapLegend />
            </section>

            <div className="grid gap-8 [&>*]:min-w-0 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
              <BarangayTable data={data} barangayName={barangayName} />
              <CenterList centers={centers} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** A section title in the condensed face over the bulletin's 2px ink rule. */
function SectionHead({ id, title, aside }: { id: string; title: string; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-chart pb-2">
      <h3 id={id} className="font-display text-2xl leading-none uppercase lg:text-3xl">
        {title}
      </h3>
      {aside}
    </div>
  );
}

// ── Readings in the band ─────────────────────────────────────────────────────────────────────

function Tile({
  label,
  value,
  sub,
  children,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 border-t border-white/25 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 sm:first:border-l-0 sm:first:pl-0">
      <p className="font-display text-sm leading-tight tracking-[0.08em] text-sea-ink uppercase">
        {label}
      </p>
      <p className="font-display text-4xl leading-none tabular-nums lg:text-5xl">{value}</p>
      {children}
      {sub && <p className="text-sm text-sea-ink lg:text-base">{sub}</p>}
    </div>
  );
}

function KpiRow({ data }: { data: DashboardSummary }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const h = data.helpRequests;
  const open = OPEN_HELP_STATUSES.reduce((sum, s) => sum + h.byStatus[s], 0);
  const c = data.evacuationCenters;
  const share = c.capacity > 0 ? Math.min(1, c.headcount / c.capacity) : 0;

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-white/25 pt-4 lg:grid-cols-4 lg:pt-6">
      <Tile
        label={t('dashboard.kpiWaiting')}
        value={formatCount(h.byStatus.new, lang)}
        sub={
          h.oldestWaitingAt
            ? t('dashboard.longestWait', { time: formatElapsed(h.oldestWaitingAt, lang) })
            : t('dashboard.noneWaiting')
        }
      />
      <Tile
        label={t('dashboard.kpiOpen')}
        value={formatCount(open, lang)}
        sub={t('dashboard.peopleInOpen', { count: h.peopleWaiting })}
      />
      <Tile
        label={t('dashboard.kpiCheckedIn')}
        value={formatCount(data.checkIns.safe + data.checkIns.evacuated, lang)}
        sub={t('dashboard.safeEvacuated', {
          safe: formatCount(data.checkIns.safe, lang),
          evacuated: formatCount(data.checkIns.evacuated, lang),
        })}
      />
      <Tile
        label={t('dashboard.kpiCenters')}
        value={formatCount(c.headcount, lang)}
        sub={
          c.capacity > 0
            ? t('dashboard.capacity', {
                capacity: formatCount(c.capacity, lang),
                full: c.full,
              })
            : t('dashboard.noCapacity')
        }
      >
        {c.capacity > 0 && <Meter share={share} label={t('dashboard.kpiCenters')} onSea />}
      </Tile>
    </div>
  );
}

/**
 * How full, as a 6px bar drawn in SVG (width by attribute: the CSP forbids inline styles). On the
 * sea it is white on a faint track; on paper, sea on a hairline track, ink once nearly full.
 */
function Meter({ share, label, onSea }: { share: number; label: string; onSea?: boolean }) {
  const nearlyFull = share >= 0.9;
  const pct = `${Math.max(share > 0 ? 2 : 0, share * 100)}%`;
  return (
    <svg
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      className="my-1 h-1.5 w-full"
    >
      <rect width="100%" height="6" rx="3" className={onSea ? 'fill-white/25' : 'fill-rule'} />
      <rect
        width={pct}
        height="6"
        rx="3"
        className={onSea ? 'fill-white' : nearlyFull ? 'fill-chart' : 'fill-sea'}
      />
    </svg>
  );
}

function Attention({ data }: { data: DashboardSummary }) {
  const { t } = useTranslation();
  const h = data.helpRequests;
  const items = [
    h.medianAckMinutes != null && {
      icon: Timer,
      text: t('dashboard.medianAck', { minutes: h.medianAckMinutes }),
    },
    h.possibleDuplicates > 0 && {
      icon: CopyPlus,
      text: t('dashboard.possibleDuplicates', { count: h.possibleDuplicates }),
    },
    h.unverified > 0 && {
      icon: ShieldQuestion,
      text: t('dashboard.unverified', { count: h.unverified }),
    },
  ].filter(Boolean) as { icon: typeof Timer; text: string }[];
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2">
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-2 text-base text-chart">
          <Icon aria-hidden="true" className="size-5 text-chart-2" />
          {text}
        </li>
      ))}
      {(h.possibleDuplicates > 0 || h.unverified > 0) && (
        <li>
          <Link to="/staff" className="text-base font-semibold text-sea underline">
            {t('dashboard.reviewRequests')}
          </Link>
        </li>
      )}
    </ul>
  );
}

// ── Status split and needs ───────────────────────────────────────────────────────────────────

function StatusSplit({ data }: { data: DashboardSummary }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const total = data.helpRequests.total;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="status-heading">
      <SectionHead id="status-heading" title={t('dashboard.byStatus', { count: total })} />
      {total > 0 && (
        // Thin segmented bar: the list below carries every name and number.
        <div
          aria-hidden="true"
          className="mt-1 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-[3px]"
        >
          {HELP_REQUEST_STATUSES.map((status) => {
            const value = data.helpRequests.byStatus[status];
            if (value === 0) return null;
            return (
              <div
                key={status}
                style={{ flexGrow: value, backgroundColor: STATUS_COLORS[status] }}
                className="h-full first:rounded-l-full last:rounded-r-full"
              />
            );
          })}
        </div>
      )}
      <ul className="flex flex-col">
        {HELP_REQUEST_STATUSES.map((status) => {
          const value = data.helpRequests.byStatus[status];
          return (
            <li
              key={status}
              className="flex min-h-10 items-center gap-3 border-b border-rule last:border-0"
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-sm"
                style={{ backgroundColor: STATUS_COLORS[status] }}
              />
              <span className="flex-1 text-base text-chart">{t(`staff.status.${status}`)}</span>
              <span className="font-display text-xl leading-none tabular-nums">
                {formatCount(value, lang)}
              </span>
              <span className="w-12 text-right text-sm text-chart-2 tabular-nums">
                {total > 0 ? `${Math.round((value / total) * 100)}%` : '—'}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ByNeed({ data }: { data: DashboardSummary }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const rows = [...data.helpRequests.byType].sort((a, b) => b.open - a.open || b.total - a.total);
  const max = Math.max(1, ...rows.map((r) => r.open));
  return (
    <section className="flex flex-col gap-3" aria-labelledby="need-heading">
      <SectionHead id="need-heading" title={t('dashboard.byNeed')} />
      <ul className="flex flex-col">
        {rows.map((row) => (
          <li
            key={row.type}
            className="grid min-h-10 grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 border-b border-rule last:border-0"
            title={t('dashboard.needTooltip', { open: row.open, total: row.total })}
          >
            <span className="text-base">{t(`help.type.${row.type}`)}</span>
            <span className="flex min-w-0 items-center gap-2">
              {row.open > 0 && (
                <svg aria-hidden="true" className="h-4 w-full min-w-0 flex-1">
                  <rect
                    width={`${(row.open / max) * 100}%`}
                    height="16"
                    rx="2"
                    className="fill-sea"
                  />
                </svg>
              )}
              <span className="font-display text-xl leading-none tabular-nums">
                {formatCount(row.open, lang)}
              </span>
              <span className="text-sm text-chart-2">
                {t('dashboard.ofTotal', { total: formatCount(row.total, lang) })}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MapLegend() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-chart">
      {OPEN_HELP_STATUSES.map((status) => (
        <li key={status} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3.5 rounded-full"
            style={{ backgroundColor: STATUS_COLORS[status] }}
          />
          {t('dashboard.legendRequest', { status: t(`staff.status.${status}`) })}
        </li>
      ))}
      {FACILITY_STATUSES.map((status) => (
        <li key={status} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3.5 rounded-sm"
            style={{ backgroundColor: FACILITY_COLORS[status] }}
          />
          {t('dashboard.legendCenter', { status: t(`centers.status.${status}`) })}
        </li>
      ))}
    </ul>
  );
}

// ── Tables ───────────────────────────────────────────────────────────────────────────────────

function BarangayTable({
  data,
  barangayName,
}: {
  data: DashboardSummary;
  barangayName: (id: number | null) => string;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const rows = [...data.barangays].sort(
    (a, b) =>
      b.waiting - a.waiting ||
      b.open - a.open ||
      barangayName(a.barangayId).localeCompare(barangayName(b.barangayId)),
  );
  const columns = [
    ['waiting', t('dashboard.colWaiting')],
    ['open', t('dashboard.colOpen')],
    ['peopleWaiting', t('dashboard.colPeople')],
    ['resolved', t('dashboard.colResolved')],
    ['safe', t('dashboard.colSafe')],
    ['evacuated', t('dashboard.colEvacuated')],
  ] as const;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="brgy-heading">
      <h3 id="brgy-heading" className="font-display text-2xl leading-none uppercase lg:text-3xl">
        {t('dashboard.byBarangay')}
      </h3>
      <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        <table className="w-full min-w-[36rem] border-collapse text-base">
          <thead>
            <tr className={TABLE_HEAD}>
              <th scope="col" className="py-2 pr-3 font-normal">
                {t('profile.barangay')}
              </th>
              {columns.map(([key, label]) => (
                <th key={key} scope="col" className="px-2 py-2 text-right font-normal">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.barangayId ?? 'none'} className="border-b border-rule last:border-0">
                <th scope="row" className="py-2 pr-3 text-left font-semibold text-chart">
                  {barangayName(row.barangayId)}
                </th>
                {columns.map(([key]) => (
                  <td
                    key={key}
                    className={`px-2 py-2 text-right tabular-nums ${
                      key === 'waiting' && row.waiting > 0
                        ? 'font-display text-xl leading-none'
                        : ''
                    }`}
                  >
                    {formatCount(row[key], lang)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CenterList({ centers }: { centers: Facility[] }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const rows = centers
    .filter((f) => f.kind === 'evacuation_center')
    .map((f) => ({
      facility: f,
      status: effectiveFacilityStatus(f),
      share: f.capacity ? (f.headcount ?? 0) / f.capacity : null,
    }))
    .sort((a, b) => (b.share ?? -1) - (a.share ?? -1));
  if (rows.length === 0) return null;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="centers-heading">
      <SectionHead
        id="centers-heading"
        title={t('dashboard.centersTitle')}
        aside={
          <Link
            to="/staff/centers"
            className="text-base font-semibold text-sea underline-offset-4 hover:underline"
          >
            {t('dashboard.updateCenters')}
          </Link>
        }
      />
      <ul className="flex flex-col">
        {rows.map(({ facility, status, share }) => (
          <li key={facility.id} className="flex flex-col gap-1.5 border-b border-rule py-3">
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-base font-semibold">{facility.name}</span>
              <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                {facility.capacity != null
                  ? `${formatCount(facility.headcount ?? 0, lang)} / ${formatCount(facility.capacity, lang)}`
                  : formatCount(facility.headcount ?? 0, lang)}
                <FacilityStatusFlag status={status} />
              </span>
            </span>
            {share != null ? (
              <Meter share={Math.min(1, share)} label={facility.name} />
            ) : (
              <span className="text-sm text-chart-2">{t('dashboard.noCapacitySet')}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
