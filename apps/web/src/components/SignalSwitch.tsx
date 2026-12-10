import { useTranslation } from 'react-i18next';
import { Wifi, WifiOff } from 'lucide-react';
import { useNoSignal } from '../hooks/useConnectivity';
import { setNoSignal } from '../lib/connectivity';
import { useBulletin } from './bulletin';

/**
 * The public demo's "No signal" switch, in the demo strip. Pressed, the app behaves as on a phone
 * with no network: a help request waits on the phone, and it goes out by itself when the signal
 * is switched back. It is the offline design made visible in one click.
 */
export function SignalSwitch() {
  const { t } = useTranslation();
  const noSignal = useNoSignal();
  const bulletin = useBulletin();
  const Icon = noSignal ? Wifi : WifiOff;

  const look = bulletin
    ? noSignal
      ? 'border-chart bg-chart text-white hover:bg-chart-2'
      : 'border-chart text-chart hover:bg-paper'
    : noSignal
      ? 'border-amber-950 bg-amber-950 text-white'
      : 'border-amber-950/60 text-amber-950 hover:bg-amber-50';

  // The label says what a press will do; the filled look shows the signal is off.
  return (
    <button
      type="button"
      onClick={() => setNoSignal(!noSignal)}
      className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border-2 px-3 text-sm font-semibold transition-colors duration-150 ease-out ${look}`}
    >
      <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
      {noSignal ? (
        <span>{t('connectivity.signalBack')}</span>
      ) : (
        <>
          <span className="sm:hidden">{t('demo.noSignalShort')}</span>
          <span className="hidden sm:inline">{t('demo.noSignal')}</span>
        </>
      )}
    </button>
  );
}
