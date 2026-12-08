import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { House, Info } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { HOME_PATH } from '../lib/showcase';

/** A mistyped or outdated address: say so plainly and offer the way back. */
export function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t('notFound.title')} />
      <div className="flex items-start gap-3 rounded-md border border-line bg-white p-4">
        <Info aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-info" />
        <p className="text-base">{t('notFound.body')}</p>
      </div>
      <Link
        to={HOME_PATH}
        className="flex min-h-12 items-center justify-center gap-2 self-start rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink/85"
      >
        <House aria-hidden="true" className="size-5" />
        {t('notFound.home')}
      </Link>
    </div>
  );
}
