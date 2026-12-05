import { useTranslation } from 'react-i18next';
import { LifeBuoy, Phone, School, ShieldCheck } from 'lucide-react';
import { ActionCard } from '../components/ActionCard';
import { ServiceList, ServiceRow } from '../components/ServiceList';

/**
 * Visual hierarchy, top to bottom:
 * 1. Request Help — the emergency action (solid red, the only one).
 * 2. I'm Safe — the most common action (outlined green).
 * 3. Information — reference screens in a quiet list.
 */
export function Home() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-6">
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
