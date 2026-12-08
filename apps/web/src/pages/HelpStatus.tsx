import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  CircleAlert,
  CircleCheck,
  Circle,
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
import { useConnectivity } from '../hooks/useConnectivity';
import { useHelpRequest } from '../hooks/useHelpRequests';
import { useNow, useReference } from '../hooks/useReference';
import type { LocalHelpRequest } from '../lib/db';
import { cancelHelpRequest, isOpen, pullUpdates } from '../lib/help';
import { formatRelativeTime, intlLocale } from '../lib/format';

const POLL_MS = 30_000;
/** Offer "send by SMS" if the request is still on the phone after this long, even with signal. */
const SMS_FALLBACK_AFTER_MS = 60_000;

type StepState = 'done' | 'current' | 'todo';
type Step = { key: string; label: string; state: StepState; detail?: string };

const STEP_ICONS: Record<StepState, { icon: LucideIcon; className: string }> = {
  done: { icon: CircleCheck, className: 'text-safe' },
  current: { icon: Clock, className: 'text-amber-700' },
  todo: { icon: Circle, className: 'text-slate-300' },
};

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

  const time = (ms: number | string) =>
    new Intl.DateTimeFormat(intlLocale(i18n.language), { timeStyle: 'short' }).format(new Date(ms));
  const barangayName = barangays.find((b) => b.id === request.barangayId)?.name ?? '';
  const steps = buildSteps(request, t, time);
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
        className={`flex flex-col gap-4 rounded-lg border-2 bg-white p-4 ${headline.border}`}
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-lg font-bold text-ink">
            {t(`help.type.${request.type}`)} ·{' '}
            {t('help.peopleCount', { count: request.peopleCount })}
          </h3>
          <span className="text-base font-semibold text-muted">
            {request.refCode ? t('help.ref', { ref: request.refCode }) : t('help.noRefYet')}
          </span>
        </div>
        <p className={`flex items-start gap-2 text-lg font-bold ${headline.text}`}>
          <headline.icon aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
          {t(headline.key)}
        </p>
        {request.delivery === 'queued' && (
          <p className="-mt-2 text-base text-slate-900">{t('help.queuedExplain')}</p>
        )}
        {request.delivery === 'rejected' && (
          <p className="-mt-2 text-base text-slate-900">{t('help.rejectedExplain')}</p>
        )}

        <ol className="flex flex-col gap-3">
          {steps.map((step) => {
            const { icon: Icon, className } = STEP_ICONS[step.state];
            return (
              <li key={step.key} className="flex items-start gap-3">
                <Icon aria-hidden="true" className={`mt-0.5 size-6 shrink-0 ${className}`} />
                <span className="flex flex-col">
                  <span
                    className={`text-base ${step.state === 'todo' ? 'text-muted' : 'font-semibold text-slate-900'}`}
                  >
                    {step.label}
                  </span>
                  {step.detail && <span className="text-sm text-muted">{step.detail}</span>}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="flex flex-col gap-2 sm:flex-row">
          {showSms && (
            <a
              href={`sms:${smsNumber}?body=${encodeURIComponent(smsBody)}`}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-ink px-4 text-base font-semibold text-white hover:bg-ink/90"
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
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border-2 border-ink px-4 text-base font-semibold text-ink hover:bg-slate-50 disabled:opacity-50"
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
        <section className="flex flex-col gap-2">
          <h3 className="text-lg font-bold text-ink">{t('help.waitHeading')}</h3>
          <ul className="list-disc space-y-1 pl-6 text-base text-slate-900">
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

      <section className="flex flex-col gap-2">
        <h3 className="text-lg font-bold text-ink">{t('help.detailsHeading')}</h3>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-line bg-white p-4 text-base">
          <dt className="text-muted">{t('help.detailWhere')}</dt>
          <dd className="text-slate-900">
            {[barangayName, request.landmark].filter(Boolean).join(' — ') || '—'}
          </dd>
          <dt className="text-muted">{t('help.detailGps')}</dt>
          <dd className="text-slate-900">
            {request.lat !== null
              ? t('help.gpsShared', { meters: request.accuracyM ?? '?' })
              : t('help.gpsNone')}
          </dd>
          <dt className="text-muted">{t('help.detailContact')}</dt>
          <dd className="text-slate-900">
            {[request.reporterName, request.reporterPhone].filter(Boolean).join(' · ') || '—'}
          </dd>
          {request.notes && (
            <>
              <dt className="text-muted">{t('help.notes')}</dt>
              <dd className="text-slate-900">{request.notes}</dd>
            </>
          )}
          <dt className="text-muted">{t('help.detailCreated')}</dt>
          <dd className="text-slate-900">
            {time(request.createdAt)} ({formatRelativeTime(request.createdAt, i18n.language)})
          </dd>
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
                  className="flex min-h-12 flex-1 items-center justify-center rounded-md border-2 border-ink bg-ink px-4 text-base font-semibold text-white hover:bg-ink/90"
                >
                  {t('help.cancelYes')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-md border-2 border-line px-4 text-base font-semibold text-ink hover:bg-slate-50"
                >
                  {t('help.cancelNo')}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex min-h-12 items-center justify-center gap-2 self-start rounded-md border-2 border-line px-4 text-base font-semibold text-ink hover:bg-slate-50"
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

type Translate = TFunction<'translation'>;

function headlineFor(request: LocalHelpRequest): {
  key:
    | 'help.state.queued'
    | 'help.state.rejected'
    | 'help.state.cancelling'
    | `help.status.${LocalHelpRequest['status']}`;
  icon: LucideIcon;
  text: string;
  border: string;
} {
  if (request.delivery === 'queued')
    return {
      key: 'help.state.queued',
      icon: Clock,
      text: 'text-amber-800',
      border: 'border-amber-500',
    };
  if (request.delivery === 'rejected')
    return {
      key: 'help.state.rejected',
      icon: CircleAlert,
      text: 'text-amber-800',
      border: 'border-amber-500',
    };
  if (request.cancelRequested)
    return {
      key: 'help.state.cancelling',
      icon: Clock,
      text: 'text-slate-900',
      border: 'border-line',
    };
  if (request.status === 'resolved' || request.status === 'cancelled')
    return {
      key: `help.status.${request.status}`,
      icon: CircleCheck,
      text: 'text-slate-900',
      border: 'border-line',
    };
  return {
    key: `help.status.${request.status}`,
    icon: CircleCheck,
    text: 'text-safe',
    border: 'border-safe',
  };
}

function buildSteps(
  request: LocalHelpRequest,
  t: Translate,
  time: (ms: number | string) => string,
): Step[] {
  const sent = request.delivery === 'sent';
  const rank = { new: 0, acknowledged: 1, en_route: 2, resolved: 3, cancelled: -1 }[request.status];
  const state = (reached: boolean, next: boolean): StepState =>
    reached ? 'done' : next ? 'current' : 'todo';

  const steps: Step[] = [
    { key: 'saved', label: t('help.step.saved'), state: 'done', detail: time(request.createdAt) },
    {
      key: 'sent',
      label: request.refCode
        ? t('help.step.sentRef', { ref: request.refCode })
        : t('help.step.sent'),
      state: state(sent, request.delivery === 'queued'),
    },
  ];
  if (request.status === 'cancelled') {
    steps.push({
      key: 'cancelled',
      label: t('help.status.cancelled'),
      state: 'done',
      detail: request.resolvedAt ? time(request.resolvedAt) : undefined,
    });
    return steps;
  }
  steps.push(
    {
      key: 'acknowledged',
      label: t('help.step.acknowledged'),
      state: state(sent && rank >= 1, sent && rank === 0),
      detail: request.acknowledgedAt ? time(request.acknowledgedAt) : undefined,
    },
    {
      key: 'en_route',
      label: t('help.step.enRoute'),
      state: state(sent && rank >= 2, sent && rank === 1),
    },
    {
      key: 'resolved',
      label: t('help.step.resolved'),
      state: state(sent && rank >= 3, sent && rank === 2),
      detail: request.resolvedAt ? time(request.resolvedAt) : undefined,
    },
  );
  return steps;
}
