import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { HOME_PATH } from '../lib/showcase';

/** Back link + page title, used at the top of every screen except Home. */
export function PageHeader({
  title,
  backTo = HOME_PATH,
  children,
}: {
  title: string;
  backTo?: string;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <Link
        to={backTo}
        className="flex min-h-11 items-center gap-2 self-start text-base font-semibold text-info underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        {t('common.back')}
      </Link>
      <h2 className="text-2xl font-bold text-ink lg:text-3xl">{title}</h2>
      {children}
    </div>
  );
}
