import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';
import { useConnectivity, useNoSignal } from '../hooks/useConnectivity';
import { Alert } from './Alert';

/** Calm, not alarming: being offline is expected during a typhoon and the app still works. */
export function ConnectivityBanner() {
  const online = useConnectivity();
  const noSignal = useNoSignal();
  const { t } = useTranslation();

  if (online) return null;
  return (
    <Alert tone="warning" icon={WifiOff}>
      {/* The demo's switch is on: say what to try (the switch in the demo strip brings it back). */}
      {t(noSignal ? 'connectivity.noSignal' : 'connectivity.offline')}
    </Alert>
  );
}
