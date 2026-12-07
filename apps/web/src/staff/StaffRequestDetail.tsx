import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CircleCheck,
  Clock,
  CopyPlus,
  Info,
  Navigation,
  Phone,
  TriangleAlert,
  Truck,
  Eye,
} from 'lucide-react';
import {
  OPEN_HELP_STATUSES,
  canTransition,
  type HelpRequestEvent,
  type HelpRequestStatus,
} from '@barangay/shared';
import { Alert } from '../components/Alert';
import { HELP_TYPE_ICONS } from '../components/HelpFields';
import { errorClass, inputClass } from '../components/formStyles';
import { useConnectivity } from '../hooks/useConnectivity';
import { useNow, useReference } from '../hooks/useReference';
import { directionsUrl, formatRelativeTime, intlLocale, telHref } from '../lib/format';
import { fetchDetail, markNotDuplicate, mergeInto, sendStaffEvent } from '../lib/staff';
import { useStaffOutbox, useStaffRequest, useStaffSession, useStaffTimeline } from './hooks';
import { StatusBadge, effectiveStatus } from './StatusBadge';

const POLL_MS = 30_000;

/**
 * One request: who, where, how to reach them, and the next step as one big button. Status
 * changes are queued on the phone (work without signal); merging needs the server.
 */
export function StaffRequestDetail() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { session } = useStaffSession();
  const { loaded, request } = useStaffRequest(id);
  const timeline = useStaffTimeline(id);
  const outbox = useStaffOutbox();
  const { barangays } = useReference();
  const online = useConnectivity();
  useNow(30_000);

  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState(false);
  const [note, setNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const canFetch = online && Boolean(session && !session.expired) && Boolean(id);
  useEffect(() => {
    if (!canFetch || !id) return;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      fetchDetail(id).then(
        () => setNotFound(false),
        (error: unknown) => {
          if ((error as { status?: number }).status === 404) setNotFound(true);
        },
      );
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(timer);
  }, [canFetch, id]);

  if (!loaded) return null;
  if (!request) {
    return (
      <div className="flex flex-col gap-4">
        <BackLink />
        <p className="text-base">{notFound || !online ? t('help.notFound') : '…'}</p>
      </div>
    );
  }

  const mine = outbox.events.filter((op) => op.data.helpRequestId === request.id);
  const pending = mine.filter((op) => op.state === 'pending');
  const refused = mine.filter((op) => op.state === 'rejected');
  const status = effectiveStatus(
    request.status,
    pending.map((op) => op.data.toStatus),
  );
  const open = (OPEN_HELP_STATUSES as readonly string[]).includes(status);
  const Icon = HELP_TYPE_ICONS[request.type];
  const barangay = barangays.find((b) => b.id === request.barangayId)?.name;
  const time = (iso: string) =>
    new Intl.DateTimeFormat(intlLocale(i18n.language), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  const canMerge = online && session && !session.expired;
  const mergedRef = timeline?.events.findLast((e) => e.kind === 'merged')?.note ?? '…';

  async function setStatus(to: Exclude<HelpRequestStatus, 'new'>, withNote: string | null = null) {
    await sendStaffEvent(request!.id, { toStatus: to }, withNote);
  }

  async function closeRequest() {
    if (!reason.trim()) return setReasonError(true);
    await setStatus('cancelled', reason.trim());
    setClosing(false);
    setReason('');
    setReasonError(false);
  }

  async function saveNote() {
    if (!note.trim()) return;
    await sendStaffEvent(request!.id, { note: note.trim() });
    setNote('');
    setNoteSaved(true);
  }

  async function runOnline(action: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch {
      setActionError(t('staff.actionFailed'));
    } finally {
      setBusy(false);
    }
  }

  // The next step is one big button; the step after it is offered too, for responders who
  // go straight out without acknowledging first.
  const next: { to: Exclude<HelpRequestStatus, 'new'>; label: string; icon: typeof Eye }[] = [];
  if (canTransition(status, 'acknowledged', 'staff'))
    next.push({ to: 'acknowledged', label: t('staff.acknowledge'), icon: Eye });
  if (canTransition(status, 'en_route', 'staff'))
    next.push({ to: 'en_route', label: t('staff.enRoute'), icon: Truck });
  if (status === 'en_route')
    next.push({ to: 'resolved', label: t('staff.resolve'), icon: CircleCheck });

  return (
    <div className="flex flex-col gap-5">
      <BackLink />

      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Icon aria-hidden="true" className="size-8 text-ink" />
          <h2 className="text-2xl font-bold text-ink">{t(`help.type.${request.type}`)}</h2>
          <span className="text-lg text-muted">#{request.refCode}</span>
          <StatusBadge status={status} />
        </div>
        <p className="text-base text-muted">
          {t('staff.received', {
            time: formatRelativeTime(Date.parse(request.receivedAt), i18n.language),
          })}{' '}
          ({time(request.receivedAt)})
          {request.assignedToName
            ? ` · ${t('staff.assigned', { name: request.assignedToName })}`
            : ''}
        </p>
      </section>

      {pending.length > 0 && (
        <Alert tone="warning" icon={Clock}>
          {t('staff.pendingUpdate')}
        </Alert>
      )}
      {refused.map((op) => (
        <Alert key={op.opId} tone="warning" icon={TriangleAlert}>
          {t('staff.rejectedUpdate', { reason: op.reason ?? '—' })}
        </Alert>
      ))}
      {request.cancelRequested && open && (
        <Alert tone="warning" icon={TriangleAlert}>
          {t('staff.event.cancel_requested')}
        </Alert>
      )}
      {request.duplicateOf && (
        <Alert
          tone="info"
          icon={Info}
          actions={
            <Link
              to={`/staff/requests/${request.duplicateOf}`}
              className="flex min-h-11 items-center rounded-md border-2 border-info bg-white px-3 text-base font-semibold text-info"
            >
              {t('staff.openOther', { ref: mergedRef })}
            </Link>
          }
        >
          {t('staff.mergedInto', { ref: mergedRef })}
        </Alert>
      )}

      {request.possibleDuplicateOf && request.possibleDuplicateRef && !request.duplicateOf && (
        <section className="flex flex-col gap-3 rounded-lg border-2 border-amber-500 bg-amber-50 p-4">
          <h3 className="flex items-center gap-2 text-lg font-bold text-amber-950">
            <CopyPlus aria-hidden="true" className="size-5" />
            {t('staff.duplicateHeading')}
          </h3>
          <p className="text-base text-slate-900">
            {t('staff.duplicateText', { ref: request.possibleDuplicateRef })}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              to={`/staff/requests/${request.possibleDuplicateOf}`}
              className="flex min-h-11 items-center justify-center rounded-md border-2 border-ink bg-white px-3 text-base font-semibold text-ink"
            >
              {t('staff.openOther', { ref: request.possibleDuplicateRef })}
            </Link>
            <button
              type="button"
              disabled={!canMerge || busy}
              onClick={() => runOnline(() => mergeInto(request.id, request.possibleDuplicateOf!))}
              className="min-h-11 rounded-md bg-ink px-3 text-base font-semibold text-white disabled:opacity-50"
            >
              {t('staff.merge', { ref: request.possibleDuplicateRef })}
            </button>
            <button
              type="button"
              disabled={!canMerge || busy}
              onClick={() => runOnline(() => markNotDuplicate(request.id))}
              className="min-h-11 rounded-md border-2 border-line bg-white px-3 text-base font-semibold text-ink disabled:opacity-50"
            >
              {t('staff.notDuplicate')}
            </button>
          </div>
          {!canMerge && <p className="text-sm text-muted">{t('staff.needsInternet')}</p>}
          {actionError && <p className={errorClass}>{actionError}</p>}
        </section>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 rounded-lg border border-line bg-white p-4 text-base">
        <dt className="text-muted">{t('staff.detailPeople')}</dt>
        <dd className="font-semibold text-slate-900">
          {t('staff.people', { count: request.peopleCount })}
        </dd>
        <dt className="text-muted">{t('staff.detailWhere')}</dt>
        <dd className="text-slate-900">
          {[barangay ?? t('staff.noBarangay'), request.landmark].filter(Boolean).join(' — ')}
        </dd>
        <dt className="text-muted">{t('staff.detailGps')}</dt>
        <dd className="flex flex-col items-start gap-2 text-slate-900">
          {request.lat !== null && request.lng !== null ? (
            <>
              <span>
                {request.accuracyM !== null
                  ? t('staff.gpsAccuracy', { meters: Math.round(request.accuracyM) })
                  : `${request.lat.toFixed(5)}, ${request.lng.toFixed(5)}`}
              </span>
              <a
                href={directionsUrl({
                  lat: request.lat,
                  lng: request.lng,
                  name: request.landmark ?? '',
                })}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 items-center gap-2 rounded-md border-2 border-info px-3 font-semibold text-info hover:bg-blue-50"
              >
                <Navigation aria-hidden="true" className="size-5" />
                {t('staff.directions')}
              </a>
            </>
          ) : (
            t('staff.noGps')
          )}
        </dd>
        <dt className="text-muted">{t('staff.detailReporter')}</dt>
        <dd className="flex flex-col items-start gap-2 text-slate-900">
          <span>{request.reporterName ?? '—'}</span>
          {request.reporterPhone ? (
            <a
              href={telHref(request.reporterPhone)}
              className="flex min-h-11 items-center gap-2 rounded-md bg-ink px-3 font-semibold text-white hover:bg-ink/90"
            >
              <Phone aria-hidden="true" className="size-5" />
              {t('staff.call', { phone: request.reporterPhone })}
            </a>
          ) : (
            <span className="text-muted">{t('staff.noPhone')}</span>
          )}
        </dd>
        {request.notes && (
          <>
            <dt className="text-muted">{t('staff.detailNotes')}</dt>
            <dd className="text-slate-900">{request.notes}</dd>
          </>
        )}
        <dt className="text-muted">{t('staff.detailSource')}</dt>
        <dd className="text-slate-900">
          {t(`staff.source.${request.source}`)}
          {!request.verified ? ` · ${t('staff.flagUnverified')}` : ''}
        </dd>
      </dl>

      {!request.duplicateOf && (
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-bold text-ink">{t('staff.actionsHeading')}</h3>
          {open ? (
            <>
              {next.map((step, index) => (
                <button
                  key={step.to}
                  type="button"
                  onClick={() => void setStatus(step.to)}
                  className={`flex min-h-14 items-center justify-center gap-3 rounded-lg px-4 text-lg font-bold ${
                    index === 0
                      ? step.to === 'resolved'
                        ? 'bg-safe text-white hover:bg-safe/90'
                        : 'bg-ink text-white hover:bg-ink/90'
                      : 'border-2 border-ink bg-white text-ink hover:bg-slate-50'
                  }`}
                >
                  <step.icon aria-hidden="true" className="size-6" />
                  {step.label}
                </button>
              ))}
              {closing ? (
                <div className="flex flex-col gap-2 rounded-lg border border-line bg-white p-3">
                  <label className="flex flex-col gap-1 text-base font-semibold text-ink">
                    {t('staff.closeReason')}
                    <span className="text-sm font-normal text-muted">
                      {t('staff.closeReasonHint')}
                    </span>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={500}
                      rows={2}
                      aria-invalid={reasonError}
                      className={`${inputClass} py-2`}
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void closeRequest()}
                      className="min-h-12 flex-1 rounded-md bg-ink px-3 text-base font-semibold text-white"
                    >
                      {t('staff.closeConfirm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setClosing(false)}
                      className="min-h-12 flex-1 rounded-md border-2 border-line px-3 text-base font-semibold text-ink"
                    >
                      {t('staff.cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setClosing(true)}
                  className="min-h-12 self-start rounded-md border border-line bg-white px-3 text-base font-semibold text-muted hover:bg-slate-50"
                >
                  {t('staff.closeWithout')}
                </button>
              )}
            </>
          ) : (
            <p className="text-base text-muted">{t('staff.finalHint')}</p>
          )}

          <label className="flex flex-col gap-1 text-base font-semibold text-ink">
            {t('staff.noteHeading')}
            <textarea
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setNoteSaved(false);
              }}
              placeholder={t('staff.notePlaceholder')}
              maxLength={500}
              rows={2}
              className={`${inputClass} py-2 font-normal`}
            />
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void saveNote()}
              disabled={!note.trim()}
              className="min-h-12 rounded-md border-2 border-ink bg-white px-4 text-base font-semibold text-ink disabled:opacity-50"
            >
              {t('staff.saveNote')}
            </button>
            {noteSaved && <span className="text-base text-safe">{t('staff.noteSaved')}</span>}
          </div>
        </section>
      )}

      {timeline && timeline.duplicates.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-lg font-bold text-ink">{t('staff.duplicatesHeading')}</h3>
          <ul className="flex flex-wrap gap-2">
            {timeline.duplicates.map((d) => (
              <li key={d.id}>
                <Link
                  to={`/staff/requests/${d.id}`}
                  className="flex min-h-11 items-center rounded-md border border-line bg-white px-3 text-base font-semibold text-info"
                >
                  #{d.refCode}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="text-lg font-bold text-ink">{t('staff.timelineHeading')}</h3>
        {timeline ? (
          <>
            {!online && (
              <p className="text-sm text-muted">
                {t('staff.timelineOffline', {
                  time: formatRelativeTime(timeline.fetchedAt, i18n.language),
                })}
              </p>
            )}
            <ol className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
              {timeline.events.map((event) => (
                <li key={event.id} className="flex flex-col gap-0.5 px-4 py-3">
                  <span className="text-base font-semibold text-slate-900">
                    <EventLabel event={event} />
                  </span>
                  {event.note && event.kind !== 'merged' && event.kind !== 'merged_in' && (
                    <span className="text-base text-slate-900">“{event.note}”</span>
                  )}
                  <span className="text-sm text-muted">
                    {time(event.at)} ·{' '}
                    {event.actor === 'staff'
                      ? (event.actorName ?? '—')
                      : event.actor === 'resident'
                        ? t('staff.actorResident')
                        : t('staff.actorSystem')}
                  </span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="text-base text-muted">{t('staff.timelineNone')}</p>
        )}
      </section>
    </div>
  );
}

function BackLink() {
  const { t } = useTranslation();
  return (
    <Link
      to="/staff"
      className="flex min-h-11 items-center gap-2 self-start text-base font-semibold text-info underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-5" />
      {t('staff.backToList')}
    </Link>
  );
}

function EventLabel({ event }: { event: HelpRequestEvent }) {
  const { t } = useTranslation();
  const status = event.toStatus ? t(`staff.status.${event.toStatus}`) : '';
  switch (event.kind) {
    case 'created':
      return t('staff.event.created');
    case 'status':
      return t('staff.event.status', { status });
    case 'note':
      return t('staff.event.note');
    case 'merged':
      return t('staff.event.merged', { ref: event.note ?? '' });
    case 'merged_in':
      return t('staff.event.merged_in', { ref: event.note ?? '' });
    case 'not_duplicate':
      return t('staff.event.not_duplicate');
    case 'cancel_requested':
      return t('staff.event.cancel_requested');
    case 'status_superseded':
      return t('staff.event.status_superseded', { status });
    default:
      return event.kind;
  }
}
