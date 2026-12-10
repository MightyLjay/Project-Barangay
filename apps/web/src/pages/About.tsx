import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  LifeBuoy,
  Megaphone,
  School,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { LABEL } from '../components/bulletin';
import { LINK_SEA } from '../components/Field';
import { ResidentPage } from '../components/ResidentPage';
import { useReference } from '../hooks/useReference';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-rule pt-6">
      <h3 className="font-display text-2xl leading-none uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Feature({
  icon: Icon,
  help,
  children,
}: {
  icon: LucideIcon;
  help?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3 border-b border-rule py-3">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-md text-white ${
          help ? 'bg-help' : 'bg-chart'
        }`}
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
      </span>
      <span className="pt-1.5">{children}</span>
    </li>
  );
}

const GLANCE = ['offline', 'size', 'languages', 'sms', 'load'] as const;

/** What the service is and how it works — for residents, LGU staff, and anyone evaluating it. */
export function About() {
  const { t } = useTranslation();
  const { meta } = useReference();
  const org = meta?.org.name ?? t('privacy.yourLgu');

  return (
    <ResidentPage title={t('about.title')} intro={t('about.intro', { org, app: t('app.name') })}>
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,42rem)_minmax(0,22rem)] lg:items-start lg:justify-between lg:gap-12">
        <div className="flex flex-col gap-8 text-base leading-relaxed">
          <section className="flex flex-col gap-3">
            <h3 className="font-display text-2xl leading-none uppercase">
              {t('about.residentsHeading')}
            </h3>
            <ul className="border-t-2 border-chart">
              <Feature icon={LifeBuoy} help>
                {t('about.residentsHelp')}
              </Feature>
              <Feature icon={ShieldCheck}>{t('about.residentsSafe')}</Feature>
              <Feature icon={School}>{t('about.residentsCenters')}</Feature>
              <Feature icon={Megaphone}>{t('about.residentsAlerts')}</Feature>
            </ul>
          </section>

          <Section title={t('about.offlineHeading')}>
            <p>{t('about.offline')}</p>
          </Section>

          <Section title={t('about.smsHeading')}>
            <p>{t('about.sms')}</p>
          </Section>

          <Section title={t('about.staffHeading')}>
            <p>{t('about.staff')}</p>
          </Section>

          <Section title={t('about.privacyHeading')}>
            <p>{t('about.privacy')}</p>
            <Link to="/privacy" className={LINK_SEA}>
              {t('about.privacyLink')}
              <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
          </Section>

          <Section title={t('about.builtHeading')}>
            <p>{t('about.built')}</p>
          </Section>
        </div>

        {/* At a glance: the bulletin's readings table, beside the text on laptops. */}
        <aside className="flex flex-col gap-3 lg:sticky lg:top-6">
          <h3 className="font-display text-2xl leading-none uppercase">
            {t('about.glanceHeading')}
          </h3>
          <dl className="border-t-2 border-chart">
            {GLANCE.map((item) => (
              <div key={item} className="flex flex-col gap-1 border-b border-rule py-3">
                <dt className={`${LABEL} text-chart-2`}>{t(`about.glance.${item}`)}</dt>
                <dd className="font-display text-2xl leading-tight tabular-nums">
                  {t(`about.glance.${item}Value`)}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </ResidentPage>
  );
}
