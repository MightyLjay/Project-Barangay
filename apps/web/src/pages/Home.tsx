import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import {
  ChevronRight,
  CircleCheck,
  Clock,
  LifeBuoy,
  Phone,
  School,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { ActionCard } from '../components/ActionCard';
import { LguAlerts } from '../components/LguAlerts';
import { PrivacyChanged } from '../components/PrivacyChanged';
import { ServiceList, ServiceRow } from '../components/ServiceList';
import { useOpenHelpRequests } from '../hooks/useHelpRequests';
import { useReference } from '../hooks/useReference';

/**
 * Visual hierarchy, top to bottom:
 * 1. Request Help — the emergency action (solid red, the only one).
 * 2. I'm Safe — the most common action (outlined green).
 * 3. A changed privacy notice to read again, if any (below the actions, never above them).
 * 4. Information — reference screens in a quiet list.
 */
export function Home() {
  const { t } = useTranslation();
  const { meta } = useReference();
  const incident = meta?.incident;
  const removed = (useLocation().state as { removed?: boolean } | null)?.removed;
  const openRequests = useOpenHelpRequests();

  return (
    <div className="flex flex-col gap-6">
      {removed && (
        <Alert tone="success" icon={CircleCheck}>
          {t('profile.removed')}
        </Alert>
      )}
      {incident && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-500 bg-amber-50 px-4 py-3">
          <TriangleAlert aria-hidden="true" className="size-6 shrink-0 text-amber-700" />
          <p className="min-w-0 text-base">
            <span className="block text-sm font-semibold text-amber-900 uppercase">
              {t('incident.current')}
            </span>
            <span className="font-semibold text-ink">
              {t(`incident.type.${incident.type}`)}: {incident.name}
            </span>
          </p>
        </div>
      )}
      <LguAlerts />
      {openRequests.length > 0 && (
        <section className="flex flex-col gap-2" aria-label={t('help.openHeading')}>
          {openRequests.map((request) => (
            <Link
              key={request.id}
              to={`/help/${request.id}`}
              className="flex min-h-16 items-center gap-3 rounded-lg border-2 border-help bg-white px-4 py-3 hover:bg-red-50"
            >
              <Clock aria-hidden="true" className="size-6 shrink-0 text-help" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-bold text-ink">
                  {t('help.openTitle', { type: t(`help.type.${request.type}`) })}
                  {request.refCode ? ` · ${t('help.ref', { ref: request.refCode })}` : ''}
                </span>
                <span className="text-base text-muted">
                  {request.delivery === 'queued'
                    ? t('help.state.queued')
                    : t(`help.status.${request.status}`)}
                </span>
              </span>
              <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-help" />
            </Link>
          ))}
        </section>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-ink">{t('home.needHeading')}</h2>
        <ActionCard
          to="/help"
          tone="help"
          icon={LifeBuoy}
          title={t('home.requestHelp')}
          description={t('home.requestHelpHint')}
        />
        <ActionCard
          to="/safe"
          tone="safe"
          icon={ShieldCheck}
          title={t('home.imSafe')}
          description={t('home.imSafeHint')}
        />
      </section>

      <PrivacyChanged />

      <ServiceList title={t('home.infoHeading')}>
        <ServiceRow
          to="/centers"
          tone="info"
          icon={School}
          title={t('home.evacuationCenters')}
          description={t('home.evacuationCentersHint')}
        />
        <ServiceRow
          to="/hotlines"
          tone="ink"
          icon={Phone}
          title={t('home.hotlines')}
          description={t('home.hotlinesHint')}
        />
        <ServiceRow
          to="/me"
          tone="ink"
          icon={UserRound}
          title={t('nav.myInfo')}
          description={t('nav.myInfoHint')}
        />
      </ServiceList>

      <Link
        to="/staff"
        className="flex min-h-11 items-center justify-center text-base font-semibold text-info underline-offset-4 hover:underline"
      >
        {t('staff.homeLink')}
      </Link>
    </div>
  );
}
