import { useTranslation } from 'react-i18next';
import { LifeBuoy, Phone, School, ShieldCheck, TriangleAlert } from 'lucide-react';
import { ActionCard } from '../components/ActionCard';
import { ServiceList, ServiceRow } from '../components/ServiceList';
import { useReference } from '../hooks/useReference';

/**
 * Visual hierarchy, top to bottom:
 * 1. Request Help — the emergency action (solid red, the only one).
 * 2. I'm Safe — the most common action (outlined green).
 * 3. Information — reference screens in a quiet list.
 */
export function Home() {
  const { t } = useTranslation();
  const { meta } = useReference();
  const incident = meta?.incident;

  return (
    <div className="flex flex-col gap-6">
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
      </ServiceList>
    </div>
  );
}
