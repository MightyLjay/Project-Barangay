import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleCheck, FileText } from 'lucide-react';
import { Alert } from '../components/Alert';
import { BUTTON_INK } from '../components/Field';
import { PrivacyNotice } from '../components/PrivacyNotice';
import { ResidentPage } from '../components/ResidentPage';
import { useProfile } from '../hooks/useProfile';
import { acceptPrivacyNotice, needsNewConsent } from '../lib/resident';

/**
 * The privacy notice on its own page. Someone who agreed to an older version is asked to agree
 * again here (it works offline: the new agreement is queued like any profile change).
 */
export function Privacy() {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const [agreed, setAgreed] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const askAgain = needsNewConsent(profile);

  return (
    <ResidentPage title={t('privacy.title')} form>
      <div className="flex flex-col gap-6">
        {askAgain && (
          <Alert tone="info" icon={FileText}>
            <span className="block font-bold">{t('privacy.changedTitle')}</span>
            {t('privacy.changedHint')}
          </Alert>
        )}
        {accepted && !askAgain && (
          <Alert tone="success" icon={CircleCheck}>
            {t('privacy.accepted')}
          </Alert>
        )}
        <PrivacyNotice />
        {askAgain && (
          <div className="flex flex-col gap-4 border-t-2 border-chart pt-6">
            <label className="flex min-h-12 items-center gap-3 rounded-md border border-rule bg-white px-3 text-base font-semibold">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="size-6 shrink-0"
              />
              {t('privacy.agree')}
            </label>
            <button
              type="button"
              disabled={!agreed}
              onClick={async () => {
                await acceptPrivacyNotice();
                setAccepted(true);
                window.scrollTo({ top: 0 });
              }}
              className={`${BUTTON_INK} min-h-14 text-lg`}
            >
              {t('privacy.continue')}
            </button>
            <p className="text-base text-chart-2">{t('privacy.changedDecline')}</p>
          </div>
        )}
      </div>
    </ResidentPage>
  );
}
