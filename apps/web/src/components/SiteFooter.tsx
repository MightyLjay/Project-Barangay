import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useReference } from '../hooks/useReference';
import { formatPhone } from '../lib/format';
import { LABEL } from './bulletin';

const linkClass =
  'flex min-h-11 items-center text-base text-white underline decoration-white/40 underline-offset-4 hover:decoration-white';

/**
 * Resident site footer: who runs this service, the text-message fallback (the most useful thing
 * to know when mobile data is down), and the secondary pages. On phones it sits above the 911 strip.
 */
export function SiteFooter() {
  const { t } = useTranslation();
  const { meta } = useReference();
  const org = meta?.org.name ?? t('privacy.yourLgu');
  const smsNumber = meta?.org.smsNumber;

  return (
    <footer className="bg-chart text-white">
      <div className="mx-auto grid w-full max-w-xl gap-8 px-4 py-8 lg:max-w-6xl lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)] lg:gap-12 lg:px-8 lg:py-12">
        <section className="flex flex-col gap-3" aria-label={org}>
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="" className="size-10 shrink-0" />
            <p className="flex flex-col gap-1 leading-tight">
              <span className="font-display text-2xl leading-none tracking-[0.02em] uppercase">
                {org}
              </span>
              <span className="text-sm text-chart-soft">{t('app.name')}</span>
            </p>
          </div>
          <p className="max-w-prose text-base text-chart-soft">{t('footer.description')}</p>
        </section>

        <section>
          <h2 className={`${LABEL} text-chart-soft`}>{t('footer.smsHeading')}</h2>
          <p className="mt-2 text-base text-chart-soft">
            {smsNumber ? (
              <>
                {t('footer.sms')}{' '}
                <a
                  href={`sms:${smsNumber}`}
                  className="mt-1 inline-block font-display text-2xl leading-tight whitespace-nowrap text-white tabular-nums underline decoration-white/40 underline-offset-4 hover:decoration-white"
                >
                  {formatPhone(smsNumber)}
                </a>
              </>
            ) : (
              t('footer.noSms')
            )}
          </p>
        </section>

        <nav aria-label={t('footer.linksHeading')}>
          <h2 className={`${LABEL} text-chart-soft`}>{t('footer.linksHeading')}</h2>
          <ul className="mt-1 flex flex-col">
            <li>
              <Link to="/about" className={linkClass}>
                {t('nav.about')}
              </Link>
            </li>
            <li>
              <Link to="/privacy" className={linkClass}>
                {t('privacy.title')}
              </Link>
            </li>
            <li>
              <Link to="/staff" className={linkClass}>
                {t('footer.staff')}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
