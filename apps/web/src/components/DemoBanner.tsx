import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { useReference } from '../hooks/useReference';
import { useBulletin } from './bulletin';
import { SignalSwitch } from './SignalSwitch';

/**
 * On the public demo only (the server says so): a strip above everything, so nobody mistakes the
 * fictional municipality for a real service and 911 stays the answer to a real emergency. It also
 * carries the "No signal" switch, so a visitor can try the app the way a typhoon leaves it.
 */
export function DemoBanner({ width }: { width: string }) {
  const { t } = useTranslation();
  const { meta } = useReference();
  const bulletin = useBulletin();
  if (!meta?.demo) return null;

  // Resident screens: white strip, the word DEMO on an amber flag (amber marks the exception).
  if (bulletin) {
    return (
      <div className="border-b border-rule bg-white text-chart">
        <div
          className={`mx-auto flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-1.5 lg:px-8 ${width}`}
        >
          {/* Phones: the sentence takes the full width and the switch drops to its own row. */}
          <p className="flex min-w-0 basis-full items-baseline gap-2.5 text-sm sm:basis-0 sm:flex-1">
            <span className="shrink-0 rounded-[3px] bg-signal-amber px-1.5 py-0.5 font-display text-sm leading-none tracking-[0.08em] uppercase">
              {t('demo.label')}
            </span>
            <span className="text-chart-2">{t('demo.banner')}</span>
          </p>
          <SignalSwitch />
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-amber-300 bg-amber-100 text-amber-950">
      <div
        className={`mx-auto flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-1.5 lg:px-8 ${width}`}
      >
        <p className="flex min-w-0 basis-full items-start gap-2 text-sm sm:basis-0 sm:flex-1">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2.25} />
          <span>
            <span className="font-bold uppercase">{t('demo.label')}</span> · {t('demo.banner')}
          </span>
        </p>
        <SignalSwitch />
      </div>
    </div>
  );
}
