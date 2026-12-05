import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { CircleCheck, RefreshCw } from 'lucide-react';
import { Alert } from './Alert';

const buttonBase = 'min-h-11 rounded-md px-4 text-base font-semibold';

/**
 * Two messages from the service worker:
 * - "offline ready": shown once, the first time the app is fully saved on the phone.
 *   This reassurance matters — the app only helps offline if it was opened online first.
 * - "update available": we ask instead of reloading by ourselves (see vite.config.ts).
 */
export function PwaStatus() {
  const { t } = useTranslation();
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (needRefresh) {
    return (
      <Alert
        tone="info"
        icon={RefreshCw}
        actions={
          <>
            <button
              type="button"
              onClick={() => void updateServiceWorker()}
              className={`${buttonBase} bg-info text-white`}
            >
              {t('pwa.update')}
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className={`${buttonBase} text-info underline`}
            >
              {t('pwa.later')}
            </button>
          </>
        }
      >
        {t('pwa.updateAvailable')}
      </Alert>
    );
  }

  if (offlineReady) {
    return (
      <Alert
        tone="success"
        icon={CircleCheck}
        actions={
          <button
            type="button"
            onClick={() => setOfflineReady(false)}
            className={`${buttonBase} text-safe underline`}
          >
            {t('pwa.close')}
          </button>
        }
      >
        {t('pwa.offlineReady')}
      </Alert>
    );
  }

  return null;
}
