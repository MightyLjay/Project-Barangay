import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleCheck, FileText } from 'lucide-react';
import { Alert } from '../components/Alert';
import { PageHeader } from '../components/PageHeader';
import { PrivacyNotice } from '../components/PrivacyNotice';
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
    <div className="flex flex-col gap-4">
      <PageHeader title={t('privacy.title')} />
      {askAgain && (
        <Alert tone="info" icon={FileText}>
          <span className="block font-semibold">{t('privacy.changedTitle')}</span>
          {t('privacy.changedHint')}
        </Alert>
      )}
      {accepted && !askAgain && (
        <Alert tone="success" icon={CircleCheck}>
          {t('privacy.accepted')}
        </Alert>
      )}
      <div className="flex flex-col gap-4 rounded-md border border-line bg-white p-4">
        <PrivacyNotice />
        {askAgain && (
          <>
            <label className="flex min-h-12 items-center gap-3 rounded-md bg-surface px-3 text-base font-semibold">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="size-6 shrink-0 accent-ink"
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
              className="type-heading min-h-14 rounded-md bg-ink px-5 text-xl tracking-[0.03em] text-white transition-colors duration-150 ease-out hover:bg-ink/85 disabled:opacity-50"
            >
              {t('privacy.continue')}
            </button>
            <p className="text-base text-muted">{t('privacy.changedDecline')}</p>
          </>
        )}
      </div>
    </div>
  );
}
