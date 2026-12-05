import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';

/** Placeholder for screens we haven't built yet. Each one gets replaced in a later step. */
export function NotReady({ title }: { title: string }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} />
      <div className="flex items-start gap-3 rounded-lg border border-line bg-white p-4">
        <Info aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-info" />
        <p className="text-base">{t('common.notReady')}</p>
      </div>
    </div>
  );
}
