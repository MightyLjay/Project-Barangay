import { useTranslation } from 'react-i18next';
import { Wind } from 'lucide-react';

// The bulletin's signal ramp: one hue, darker the stronger the signal (apps/web/DESIGN.md, "ramp,
// not rainbow"). Signals 3 to 5 share the darkest step; the text always says the number.
const RAMP: Record<number, string> = {
  1: 'bg-signal-1 text-chart',
  2: 'bg-signal-2 text-white',
  3: 'bg-signal-3 text-white',
  4: 'bg-signal-3 text-white',
  5: 'bg-signal-3 text-white',
};

/**
 * PAGASA's Tropical Cyclone Wind Signal for the area, as the LGU relays it, as the bulletin's
 * signal tag. On the sea band it carries a white ring so every step of the ramp reads.
 */
export function WindSignalTag({ signal }: { signal: number | null | undefined }) {
  const { t } = useTranslation();
  if (!signal) return null;
  return (
    <span
      title={t('windSignal.source')}
      className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 font-display text-base leading-none tracking-[0.06em] whitespace-nowrap uppercase ring-2 ring-white ${RAMP[signal] ?? RAMP[3]}`}
    >
      <Wind aria-hidden="true" className="size-4" strokeWidth={2.5} />
      {t('windSignal.tag', { n: signal })}
    </span>
  );
}
