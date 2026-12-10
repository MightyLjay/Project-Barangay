import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { CircleCheck, RefreshCw, X } from 'lucide-react';
import { Alert } from './Alert';
import { useBulletin } from './bulletin';

const buttonBase = 'min-h-11 rounded-md px-4 text-base font-semibold';

/**
 * Two messages from the service worker:
 * - "offline ready": shown once, the first time the app is fully saved on the phone.
 *   This reassurance matters — the app only helps offline if it was opened online first.
 * - "update available": we ask instead of reloading by ourselves (see vite.config.ts).
 */
export function PwaStatus() {
  const { t } = useTranslation();
  const bulletin = useBulletin();
  const solid = bulletin ? 'bg-chart text-white hover:bg-chart-2' : 'bg-info text-white';
  const quiet = bulletin ? 'text-sea underline underline-offset-4' : 'text-info underline';
  const close = bulletin ? 'text-sea underline underline-offset-4' : 'text-safe underline';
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
              className={`${buttonBase} ${solid}`}
            >
              {t('pwa.update')}
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className={`${buttonBase} ${quiet}`}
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
    // Resident screens: one line on a phone and an icon to close it, so the first-visit notice
    // doesn't push Request Help below the fold.
    if (bulletin) {
      return (
        <Alert
          tone="success"
          icon={CircleCheck}
          actions={
            <button
              type="button"
              onClick={() => setOfflineReady(false)}
              aria-label={t('pwa.close')}
              className="-my-2 -mr-2 flex size-11 items-center justify-center rounded-md text-sea hover:bg-white"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          }
        >
          <span className="sm:hidden">{t('pwa.offlineReadyShort')}</span>
          <span className="hidden sm:inline">{t('pwa.offlineReady')}</span>
        </Alert>
      );
    }
    return (
      <Alert
        tone="success"
        icon={CircleCheck}
        actions={
          <button
            type="button"
            onClick={() => setOfflineReady(false)}
            className={`${buttonBase} ${close}`}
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
