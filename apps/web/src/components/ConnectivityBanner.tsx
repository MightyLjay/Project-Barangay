import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';
import { useConnectivity } from '../hooks/useConnectivity';
import { Alert } from './Alert';

/** Calm, not alarming: being offline is expected during a typhoon and the app still works. */
export function ConnectivityBanner() {
  const online = useConnectivity();
  const { t } = useTranslation();

  if (online) return null;
  return (
    <Alert tone="warning" icon={WifiOff}>
      {t('connectivity.offline')}
    </Alert>
  );
}
