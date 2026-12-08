import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/PageHeader';
import { PrivacyNotice } from '../components/PrivacyNotice';
import { ProfileForm } from '../components/ProfileForm';
import { useReference } from '../hooks/useReference';
import { useProfile } from '../hooks/useProfile';
import { saveProfile } from '../lib/resident';
import { HOME_PATH } from '../lib/showcase';

/** Only same-app paths, so a crafted link can't send people elsewhere after registering. */
function safeNext(value: string | null): string {
  return value && /^\/[a-z/-]*$/i.test(value) ? value : HOME_PATH;
}

/**
 * One-time registration: 1) privacy notice and consent, 2) name, barangay, household.
 * Works offline: it is saved on the phone and sent when there is signal.
 */
export function Setup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const { loaded, profile } = useProfile();
  const { barangays } = useReference();
  const [consentAt, setConsentAt] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);

  if (loaded && profile) return <Navigate to={next} replace />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t('setup.title')}>
        <p className="text-base text-muted">
          {t('setup.step', { n: consentAt ? 2 : 1 })} · {t('setup.intro')}
        </p>
      </PageHeader>

      {!consentAt ? (
        <div className="flex flex-col gap-4 rounded-md border border-line bg-white p-4">
          <h3 className="type-heading text-2xl text-ink">{t('privacy.title')}</h3>
          <PrivacyNotice />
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
            onClick={() => setConsentAt(new Date().toISOString())}
            className="type-heading min-h-14 rounded-md bg-ink px-5 text-xl tracking-[0.03em] text-white transition-colors duration-150 ease-out hover:bg-ink/85 disabled:opacity-50"
          >
            {t('privacy.continue')}
          </button>
        </div>
      ) : (
        <ProfileForm
          barangays={barangays}
          submitLabel={t('privacy.continue')}
          onSubmit={async (values) => {
            await saveProfile(values, consentAt);
            void navigate(next, { replace: true });
          }}
        />
      )}
    </div>
  );
}
