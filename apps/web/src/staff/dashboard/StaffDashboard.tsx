import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CopyPlus, RefreshCw, ShieldQuestion, Timer, TriangleAlert, WifiOff } from 'lucide-react';
import {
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
import { PageTitle, card, linkButton, useErrorMessage, usePolling, useServerData } from '../ui';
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

  const scope = session?.user.role === 'admin' ? null : (session?.user.barangayIds ?? []);
  const inScope = (barangayId: number | null) =>
    scope === null || (barangayId !== null && scope.includes(barangayId));

  const centers = useMemo(
    () => (facilities.data ?? []).filter((f) => !f.archived && inScope(f.barangayId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [facilities.data, session],
  );
  const openRequests = requests.filter((r) => r.duplicateOf === null && OPEN.includes(r.status));
  const pins: MapPin[] = useMemo(
    () =>
      openRequests
        .filter((r) => r.lat != null && r.lng != null)
        .map((r) => ({ id: r.id, lat: r.lat!, lng: r.lng!, status: r.status })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [requests],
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
    <div className="flex flex-col gap-6">
      <PageTitle
        title={t('dashboard.title')}
        actions={
          <button
            type="button"
            onClick={refreshAll}
            disabled={!online || summary.loading}
            className={linkButton}
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-5 ${summary.loading ? 'animate-spin motion-reduce:animate-none' : ''}`}
            />
            {t('staff.refresh')}
          </button>
        }
        hint={
          summary.loadedAt
            ? t('dashboard.updated', { time: formatRelativeTime(summary.loadedAt, lang) })
            : undefined
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-base text-slate-900">
          {data?.incident ? (
            <>
              <span className="font-bold">
                {t(`incident.type.${data.incident.type}`)} · {data.incident.name}
              </span>{' '}
              —{' '}
              {data.incident.status === 'active'
                ? t('dashboard.since', { time: formatDateTime(data.incident.startedAt, lang) })
                : t('dashboard.closedIncident', {
                    from: formatDateTime(data.incident.startedAt, lang),
                    to: formatDateTime(data.incident.closedAt!, lang),
                  })}
            </>
          ) : data ? (
            t('dashboard.noIncident')
          ) : null}
        </p>
        {otherIncidents.length > 0 && (
          <label className="flex flex-col gap-1 sm:w-80">
            <span className="text-sm font-semibold text-ink">{t('dashboard.showIncident')}</span>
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
      </div>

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
      {!data && summary.loading && <p className="text-base text-muted">{t('dashboard.loading')}</p>}

      {data && (
        <>
          <KpiRow data={data} />
          <Attention data={data} />

          <div className="grid gap-4 lg:grid-cols-2">
            <StatusSplit data={data} />
            <ByNeed data={data} />
          </div>

          <section className={`${card} flex flex-col gap-3`} aria-labelledby="map-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="map-heading" className="text-lg font-bold text-ink">
                {t('dashboard.mapTitle')}
              </h3>
              {noGps > 0 && (
                <p className="text-sm text-muted">{t('dashboard.noGps', { count: noGps })}</p>
              )}
            </div>
            {online ? (
              <Suspense fallback={<div className="h-[26rem] rounded-lg bg-surface" />}>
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
              <p className="text-base text-muted">{t('dashboard.mapOffline')}</p>
            )}
            <MapLegend />
          </section>

          <BarangayTable data={data} barangayName={barangayName} />
          <CenterList centers={centers} />
        </>
      )}
    </div>
  );
}

// ── KPI tiles ────────────────────────────────────────────────────────────────────────────────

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
    <div className={`${card} flex flex-col gap-1`}>
      <p className="text-base font-semibold text-muted">{label}</p>
      <p className="text-4xl font-bold text-ink">{value}</p>
      {children}
      {sub && <p className="text-base text-slate-900">{sub}</p>}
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        {c.capacity > 0 && <Meter share={share} label={t('dashboard.kpiCenters')} />}
      </Tile>
    </div>
  );
}

/** Fill and track from the same hue; the fill turns amber once centers are nearly full. */
function Meter({ share, label }: { share: number; label: string }) {
  const nearlyFull = share >= 0.9;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      className={`my-1 h-2 w-full overflow-hidden rounded-full ${nearlyFull ? 'bg-amber-100' : 'bg-ink/15'}`}
    >
      <div
        className={`h-full rounded-full ${nearlyFull ? 'bg-amber-600' : 'bg-ink'}`}
        style={{ width: `${share * 100}%` }}
      />
    </div>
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
        <li key={text} className="flex items-center gap-2 text-base text-slate-900">
          <Icon aria-hidden="true" className="size-5 text-muted" />
          {text}
        </li>
      ))}
      {(h.possibleDuplicates > 0 || h.unverified > 0) && (
        <li>
          <Link to="/staff" className="text-base font-semibold text-info underline">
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
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="status-heading">
      <h3 id="status-heading" className="text-lg font-bold text-ink">
        {t('dashboard.byStatus', { count: total })}
      </h3>
      {total > 0 && (
        // Thin segmented bar: the list below carries every name and number.
        <div aria-hidden="true" className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full">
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
              className="flex min-h-10 items-center gap-3 border-b border-line last:border-0"
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-sm"
                style={{ backgroundColor: STATUS_COLORS[status] }}
              />
              <span className="flex-1 text-base text-slate-900">{t(`staff.status.${status}`)}</span>
              <span className="text-base font-semibold text-ink tabular-nums">
                {formatCount(value, lang)}
              </span>
              <span className="w-12 text-right text-sm text-muted tabular-nums">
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
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="need-heading">
      <h3 id="need-heading" className="text-lg font-bold text-ink">
        {t('dashboard.byNeed')}
      </h3>
      <ul className="flex flex-col gap-3">
        {rows.map((row) => (
          <li
            key={row.type}
            className="grid grid-cols-[8rem_1fr] items-center gap-3"
            title={t('dashboard.needTooltip', { open: row.open, total: row.total })}
          >
            <span className="text-base text-slate-900">{t(`help.type.${row.type}`)}</span>
            <span className="flex items-center gap-2">
              {row.open > 0 && (
                <span
                  aria-hidden="true"
                  className="h-5 rounded-r bg-ink"
                  style={{ width: `${(row.open / max) * 75}%` }}
                />
              )}
              <span className="text-base font-semibold text-ink tabular-nums">
                {formatCount(row.open, lang)}
              </span>
              <span className="text-sm text-muted">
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
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-900">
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
      {(['open', 'full', 'closed'] as const).map((status) => (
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
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="brgy-heading">
      <h3 id="brgy-heading" className="text-lg font-bold text-ink">
        {t('dashboard.byBarangay')}
      </h3>
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[40rem] border-collapse text-base">
          <thead>
            <tr className="border-b-2 border-line text-left">
              <th scope="col" className="py-2 pr-3 font-semibold text-muted">
                {t('profile.barangay')}
              </th>
              {columns.map(([key, label]) => (
                <th key={key} scope="col" className="px-3 py-2 text-right font-semibold text-muted">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.barangayId ?? 'none'} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pr-3 text-left font-semibold text-ink">
                  {barangayName(row.barangayId)}
                </th>
                {columns.map(([key]) => (
                  <td
                    key={key}
                    className={`px-3 py-2 text-right tabular-nums ${
                      key === 'waiting' && row.waiting > 0 ? 'font-bold text-ink' : 'text-slate-900'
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
    <section className={`${card} flex flex-col gap-3`} aria-labelledby="centers-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="centers-heading" className="text-lg font-bold text-ink">
          {t('dashboard.centersTitle')}
        </h3>
        <Link to="/staff/centers" className="text-base font-semibold text-info underline">
          {t('dashboard.updateCenters')}
        </Link>
      </div>
      <ul className="flex flex-col">
        {rows.map(({ facility, status, share }) => (
          <li
            key={facility.id}
            className="grid grid-cols-1 gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[1fr_12rem_9rem] sm:items-center sm:gap-4"
          >
            <span className="text-base font-semibold text-ink">{facility.name}</span>
            {share != null ? (
              <Meter share={Math.min(1, share)} label={facility.name} />
            ) : (
              <span className="text-sm text-muted">{t('dashboard.noCapacitySet')}</span>
            )}
            <span className="text-base text-slate-900 tabular-nums sm:text-right">
              {facility.capacity != null
                ? `${formatCount(facility.headcount ?? 0, lang)} / ${formatCount(facility.capacity, lang)}`
                : formatCount(facility.headcount ?? 0, lang)}{' '}
              · {t(`centers.status.${status}`)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
