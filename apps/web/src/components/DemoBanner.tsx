import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { useReference } from '../hooks/useReference';

/**
 * On the public demo only (the server says so): a strip above everything, so nobody mistakes the
 * fictional municipality for a real service and 911 stays the answer to a real emergency.
 */
export function DemoBanner({ width }: { width: string }) {
  const { t } = useTranslation();
  const { meta } = useReference();
  if (!meta?.demo) return null;

  return (
    <div className="border-b border-amber-300 bg-amber-100 text-amber-950">
      <p className={`mx-auto flex w-full items-start gap-2 px-4 py-2 text-sm lg:px-8 ${width}`}>
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2.25} />
        <span>
          <span className="font-bold uppercase">{t('demo.label')}</span> · {t('demo.banner')}
        </span>
      </p>
    </div>
  );
}
