import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Info } from 'lucide-react';

/** Placeholder for screens we haven't built yet. Each one gets replaced in a later step. */
export function NotReady({ title }: { title: string }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/"
        className="flex min-h-11 items-center gap-2 self-start text-base font-semibold text-info underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        {t('common.back')}
      </Link>
      <h2 className="text-2xl font-bold text-ink">{title}</h2>
      <div className="flex items-start gap-3 rounded-lg border border-line bg-white p-4">
        <Info aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-info" />
        <p className="text-base">{t('common.notReady')}</p>
      </div>
    </div>
  );
}
