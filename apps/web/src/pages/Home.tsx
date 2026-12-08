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
import { CentersPanel, HotlineButtons } from '../components/HomePanels';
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
 *
 * On a laptop the same order becomes two columns: the actions and hotline call buttons on the
 * left; on the right the LGU's alerts and evacuation-center space, shown directly instead of as links.
 */
export function Home() {
  const { t } = useTranslation();
  const { meta } = useReference();
  const incident = meta?.incident;
  const removed = (useLocation().state as { removed?: boolean } | null)?.removed;
  const openRequests = useOpenHelpRequests();

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {removed && (
        <Alert tone="success" icon={CircleCheck}>
          {t('profile.removed')}
        </Alert>
      )}
      {incident && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-500 bg-amber-50 px-4 py-3 lg:px-5 lg:py-4">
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
      {/* One column on phones (in this order); on laptops, actions left and information right. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-10 lg:gap-y-0">
        <div className="empty:hidden lg:col-start-2 lg:row-start-1 lg:mb-6">
          <LguAlerts />
        </div>
        <div className="flex flex-col gap-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:gap-8">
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
          <section className="flex flex-col gap-3 lg:gap-4">
            <h2 className="text-xl font-bold text-ink lg:text-2xl">{t('home.needHeading')}</h2>
            <div className="flex flex-col gap-3 xl:grid xl:grid-cols-2 xl:gap-4">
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
            </div>
          </section>

          <div className="hidden lg:block">
            <HotlineButtons />
          </div>

          <PrivacyChanged />
        </div>

        <div className="lg:col-start-2 lg:row-start-2">
          <div className="lg:hidden">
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
          </div>
          <div className="hidden lg:block">
            <CentersPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
