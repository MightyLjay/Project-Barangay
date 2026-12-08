import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  CircleAlert,
  CircleCheck,
  Clock,
  MessageSquareText,
  Phone,
  RefreshCw,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { buildHelpSms, canTransition } from '@barangay/shared';
import { Alert } from '../components/Alert';
import { PageHeader } from '../components/PageHeader';
import { RequestTrack } from '../components/RequestTrack';
import { SectionHeading } from '../components/SectionHeading';
import { useConnectivity } from '../hooks/useConnectivity';
import { useHelpRequest } from '../hooks/useHelpRequests';
import { useNow, useReference } from '../hooks/useReference';
import type { LocalHelpRequest } from '../lib/db';
import { cancelHelpRequest, isOpen, pullUpdates } from '../lib/help';
import { formatClock, formatRelativeTime } from '../lib/format';
import { buildHelpSteps } from '../lib/helpSteps';

const POLL_MS = 30_000;
/** Offer "send by SMS" if the request is still on the phone after this long, even with signal. */
const SMS_FALLBACK_AFTER_MS = 60_000;

/**
 * What happened to a request for help, in plain steps. Honest about delivery: "saved on this
 * phone" is never shown as "sent". While it is open and the screen is visible, it checks for
 * news every 30 seconds (a few hundred bytes each time).
 */
export function HelpStatus() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { loaded, request } = useHelpRequest(id);
  const { meta, barangays } = useReference();
  const online = useConnectivity();
  const now = useNow(15_000);
  const [confirming, setConfirming] = useState(false);
  const [checking, setChecking] = useState(false);

  const shouldPoll = Boolean(request && request.delivery === 'sent' && isOpen(request.status));
  useEffect(() => {
    if (!shouldPoll || !online) return;
    const poll = () => {
      if (document.visibilityState === 'visible') void pullUpdates();
    };
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => window.clearInterval(timer);
  }, [shouldPoll, online]);

  if (!loaded) return null;
  if (!request) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title={t('help.statusTitle')} />
        <p className="text-base">{t('help.notFound')}</p>
      </div>
    );
  }

  const time = (ms: number | string) => formatClock(ms, i18n.language);
  const barangayName = barangays.find((b) => b.id === request.barangayId)?.name ?? '';
  const steps = buildHelpSteps(request, t, time, { withRef: true });
  const headline = headlineFor(request);
  const canCancel =
    request.delivery !== 'rejected' &&
    !request.cancelRequested &&
    canTransition(request.status, 'cancelled', 'resident');
  const smsNumber = meta?.org.smsNumber;
  const showSms =
    Boolean(smsNumber) &&
    request.delivery === 'queued' &&
    (!online || now - request.createdAt > SMS_FALLBACK_AFTER_MS);
  const smsBody = buildHelpSms({
    language: i18n.language,
    type: request.type,
    peopleCount: request.peopleCount,
    barangayName,
    landmark: request.landmark,
  });

  async function checkNow() {
    setChecking(true);
    try {
      await pullUpdates();
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('help.statusTitle')} />

      <section
        className="flex flex-col gap-4 rounded-md border border-line bg-white p-4 md:p-6"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b-2 border-ink pb-2">
          <h3 className="type-heading text-2xl text-ink">
            {t(`help.type.${request.type}`)} ·{' '}
            {t('help.peopleCount', { count: request.peopleCount })}
          </h3>
          <span className="type-label text-muted tabular-nums">
            {request.refCode ? t('help.ref', { ref: request.refCode }) : t('help.noRefYet')}
          </span>
        </div>
        <p className="flex items-center gap-3 text-lg font-bold text-ink">
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-full ${headline.circle}`}
          >
            <headline.icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
          </span>
          {t(headline.key)}
        </p>
        {request.delivery === 'queued' && (
          <p className="-mt-1 text-base text-ink">{t('help.queuedExplain')}</p>
        )}
        {request.delivery === 'rejected' && (
          <p className="-mt-1 text-base text-ink">{t('help.rejectedExplain')}</p>
        )}

        <div className="py-1">
          <RequestTrack
            steps={steps}
            direction="down"
            waitingText={(step) =>
              step.key === 'sent' ? t('help.track.waitingSignal') : t('help.track.waiting')
            }
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {showSms && (
            <a
              href={`sms:${smsNumber}?body=${encodeURIComponent(smsBody)}`}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-ink px-4 text-base font-semibold text-white hover:bg-ink/85"
            >
              <MessageSquareText aria-hidden="true" className="size-5" />
              {t('help.bySms')}
            </a>
          )}
          {shouldPoll && (
            <button
              type="button"
              onClick={checkNow}
              disabled={checking || !online}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border-2 border-ink px-4 text-base font-semibold text-ink hover:bg-surface disabled:opacity-50"
            >
              <RefreshCw
                aria-hidden="true"
                className={`size-5 ${checking ? 'animate-spin' : ''}`}
              />
              {t('help.checkNow')}
            </button>
          )}
        </div>
        {showSms && <p className="-mt-2 text-sm text-muted">{t('help.bySmsHint')}</p>}
      </section>

      {request.cancelRefused && (
        <Alert tone="warning" icon={CircleAlert}>
          {t('help.cancelRefused')}
        </Alert>
      )}

      {isOpen(request.status) && request.delivery !== 'rejected' && (
        <section className="flex flex-col gap-3">
          <SectionHeading level="h3" title={t('help.waitHeading')} />
          <ul className="list-disc space-y-1.5 pl-6 text-base text-ink marker:text-muted">
            <li>{t('help.wait1')}</li>
            <li>{t('help.wait2')}</li>
            <li>{t('help.wait3')}</li>
            <li>{t('help.wait4')}</li>
          </ul>
          <Link
            to="/hotlines"
            className="mt-1 flex min-h-11 items-center gap-2 self-start text-base font-semibold text-info underline-offset-4 hover:underline"
          >
            <Phone aria-hidden="true" className="size-5" />
            {t('help.callBarangay')}
          </Link>
        </section>
      )}

      <section className="flex flex-col">
        <SectionHeading level="h3" title={t('help.detailsHeading')} />
        <dl className="flex flex-col text-base">
          <DetailRow term={t('help.detailWhere')}>
            {[barangayName, request.landmark].filter(Boolean).join(' — ') || '—'}
          </DetailRow>
          <DetailRow term={t('help.detailGps')}>
            {request.lat !== null
              ? t('help.gpsShared', { meters: request.accuracyM ?? '?' })
              : t('help.gpsNone')}
          </DetailRow>
          <DetailRow term={t('help.detailContact')}>
            {[request.reporterName, request.reporterPhone].filter(Boolean).join(' · ') || '—'}
          </DetailRow>
          {request.notes && <DetailRow term={t('help.notes')}>{request.notes}</DetailRow>}
          <DetailRow term={t('help.detailCreated')}>
            <span className="tabular-nums">
              {time(request.createdAt)} ({formatRelativeTime(request.createdAt, i18n.language)})
            </span>
          </DetailRow>
        </dl>
      </section>

      {canCancel && (
        <section className="flex flex-col gap-2 border-t border-line pt-5">
          {confirming ? (
            <>
              <p className="text-base font-semibold text-ink">{t('help.cancelConfirmText')}</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setConfirming(false);
                    void cancelHelpRequest(request.id);
                  }}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-md border-2 border-ink bg-ink px-4 text-base font-semibold text-white hover:bg-ink/85"
                >
                  {t('help.cancelYes')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-md border-2 border-field px-4 text-base font-semibold text-ink hover:bg-surface"
                >
                  {t('help.cancelNo')}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex min-h-12 items-center justify-center gap-2 self-start rounded-md border-2 border-field px-4 text-base font-semibold text-ink hover:bg-surface"
            >
              <XCircle aria-hidden="true" className="size-5" />
              {t('help.cancel')}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

function headlineFor(request: LocalHelpRequest): {
  key:
    | 'help.state.queued'
    | 'help.state.rejected'
    | 'help.state.cancelling'
    | `help.status.${LocalHelpRequest['status']}`;
  icon: LucideIcon;
  /** The icon's filled circle: amber when it needs attention, otherwise ink. */
  circle: string;
} {
  if (request.delivery === 'queued')
    return {
      key: 'help.state.queued',
      icon: Clock,
      circle: 'bg-mark text-ink',
    };
  if (request.delivery === 'rejected')
    return {
      key: 'help.state.rejected',
      icon: CircleAlert,
      circle: 'bg-mark text-ink',
    };
  if (request.cancelRequested)
    return {
      key: 'help.state.cancelling',
      icon: Clock,
      circle: 'bg-ink text-white',
    };
  if (request.status === 'resolved' || request.status === 'cancelled')
    return {
      key: `help.status.${request.status}`,
      icon: CircleCheck,
      circle: 'bg-ink text-white',
    };
  return {
    key: `help.status.${request.status}`,
    icon: CircleCheck,
    circle: 'bg-ink text-white',
  };
}

/** One row of the request's details: its name in the label face, a hairline under each row. */
function DetailRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-6 gap-y-0.5 border-b border-line py-2.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
      <dt className="type-label pt-1 text-muted">{term}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}
