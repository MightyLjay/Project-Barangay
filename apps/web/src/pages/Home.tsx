import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import {
  ChevronRight,
  CircleCheck,
  LifeBuoy,
  Phone,
  School,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { ActionCard } from '../components/ActionCard';
import { CentersTable, HotlineButtons } from '../components/HomePanels';
import { LguAlerts } from '../components/LguAlerts';
import { PrivacyChanged } from '../components/PrivacyChanged';
import { RequestTrack } from '../components/RequestTrack';
import { ServiceList, ServiceRow } from '../components/ServiceList';
import { useOpenHelpRequests } from '../hooks/useHelpRequests';
import { useReference } from '../hooks/useReference';
import type { LocalHelpRequest } from '../lib/db';
import { formatClock } from '../lib/format';
import { buildHelpSteps } from '../lib/helpSteps';

/**
 * Visual hierarchy, top to bottom:
 * 1. The current emergency, and the track of any open request for help.
 * 2. Request Help: the emergency action (solid red, the only one).
 * 3. I'm Safe: the most common action.
 * 4. A changed privacy notice to read again, if any (below the actions, never above them).
 * 5. Information: on a laptop the answers themselves (the LGU's alert, hotlines to call, centers
 *    with space); on a phone a quiet list of links.
 */
export function Home() {
  const { t } = useTranslation();
  const { meta } = useReference();
  const incident = meta?.incident;
  const removed = (useLocation().state as { removed?: boolean } | null)?.removed;
  const openRequests = useOpenHelpRequests();

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      {removed && (
        <Alert tone="success" icon={CircleCheck}>
          {t('profile.removed')}
        </Alert>
      )}

      {incident && (
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b-2 border-ink pb-2">
          <h2 className="type-heading text-[1.75rem] text-ink sm:text-[2rem] lg:text-[2.75rem] lg:leading-none">
            {t(`incident.type.${incident.type}`)}: {incident.name}
          </h2>
          <p className="type-label text-muted">{t('incident.current')}</p>
        </div>
      )}

      {openRequests.map((request) => (
        <OpenRequest key={request.id} request={request} />
      ))}

      <section aria-labelledby="home-need">
        <h2 id="home-need" className="sr-only">
          {t('home.needHeading')}
        </h2>
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-5">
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

      <PrivacyChanged />

      {/* Information. Phones: the LGU's alert, then links. Laptops: alert and hotlines on the left,
          centers on the right. Each part is drawn once and placed by the grid. */}
      <div className="flex flex-col gap-6 lg:mt-2 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-14 lg:gap-y-9">
        <div className="empty:hidden lg:col-start-1 lg:row-start-1">
          <LguAlerts />
        </div>
        <div className="hidden lg:col-start-1 lg:row-start-2 lg:block">
          <HotlineButtons />
        </div>
        <div className="hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block">
          <CentersTable />
        </div>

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
      </div>
    </div>
  );
}

/** An open request for help: its title, a link to its page, and its track. */
function OpenRequest({ request }: { request: LocalHelpRequest }) {
  const { t, i18n } = useTranslation();
  const steps = buildHelpSteps(request, t, (ms) => formatClock(ms, i18n.language));
  const current = steps.findIndex((step) => step.state === 'current');
  const waitingText = (step: { key: string }) =>
    step.key === 'sent' ? t('help.track.waitingSignal') : t('help.track.waiting');
  const headingId = `request-${request.id}`;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-md border border-line bg-white px-4 pt-3 pb-4 md:px-6 md:pb-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id={headingId} className="type-heading text-xl text-ink lg:text-2xl">
          {t('help.openTitle', { type: t(`help.type.${request.type}`) })}
          <span className="text-muted tabular-nums">
            {request.refCode ? ` · ${t('help.ref', { ref: request.refCode })}` : ''}
            {` · ${t('help.peopleCount', { count: request.peopleCount })}`}
          </span>
        </h2>
        <Link
          to={`/help/${request.id}`}
          className="-mr-1 flex min-h-11 items-center gap-1 px-1 text-base font-semibold text-info underline-offset-4 hover:underline"
        >
          {t('help.seeDetails')}
          <ChevronRight aria-hidden="true" className="size-5" />
        </Link>
      </div>
      {current >= 0 && (
        <p aria-hidden="true" className="mb-3 text-base font-semibold text-ink md:hidden">
          {t('help.track.summary', {
            step: current + 1,
            total: steps.length,
            label: steps[current]!.label,
          })}{' '}
          · {waitingText(steps[current]!)}
        </p>
      )}
      <div className="mt-1 md:mt-4">
        <RequestTrack steps={steps} direction="across" waitingText={waitingText} compactOnPhone />
      </div>
    </section>
  );
}
