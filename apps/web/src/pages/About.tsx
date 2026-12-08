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
import { PageHeader } from '../components/PageHeader';
import { useReference } from '../hooks/useReference';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-xl font-bold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function Feature({
  icon: Icon,
  tone,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <Icon aria-hidden="true" className={`mt-0.5 size-6 shrink-0 ${tone}`} strokeWidth={2} />
      <span>{children}</span>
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
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader title={t('about.title')} />

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,42rem)_minmax(0,20rem)] lg:items-start lg:justify-between lg:gap-12">
        <div className="flex flex-col gap-8 text-base leading-relaxed">
          <p className="text-lg leading-relaxed text-slate-800 lg:text-xl lg:leading-relaxed">
            {t('about.intro', { org, app: t('app.name') })}
          </p>

          <Section title={t('about.residentsHeading')}>
            <ul className="flex flex-col gap-3">
              <Feature icon={LifeBuoy} tone="text-help">
                {t('about.residentsHelp')}
              </Feature>
              <Feature icon={ShieldCheck} tone="text-safe">
                {t('about.residentsSafe')}
              </Feature>
              <Feature icon={School} tone="text-info">
                {t('about.residentsCenters')}
              </Feature>
              <Feature icon={Megaphone} tone="text-ink">
                {t('about.residentsAlerts')}
              </Feature>
            </ul>
          </Section>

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
            <Link
              to="/privacy"
              className="flex min-h-11 items-center gap-2 self-start font-semibold text-info underline-offset-4 hover:underline"
            >
              {t('about.privacyLink')}
              <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
          </Section>

          <Section title={t('about.builtHeading')}>
            <p>{t('about.built')}</p>
          </Section>
        </div>

        <aside className="rounded-lg border border-line bg-white lg:sticky lg:top-6">
          <h3 className="border-b border-line px-4 py-3 text-lg font-bold text-ink">
            {t('about.glanceHeading')}
          </h3>
          <dl className="divide-y divide-line">
            {GLANCE.map((item) => (
              <div key={item} className="flex flex-col gap-0.5 px-4 py-3">
                <dt className="text-sm font-semibold text-muted">{t(`about.glance.${item}`)}</dt>
                <dd className="text-base font-semibold text-ink tabular-nums">
                  {t(`about.glance.${item}Value`)}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </div>
  );
}
