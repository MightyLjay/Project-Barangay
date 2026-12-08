import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileText, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ProfileForm } from '../components/ProfileForm';
import { DeliveryStatus } from '../components/DeliveryStatus';
import { useProfile } from '../hooks/useProfile';
import { useReference } from '../hooks/useReference';
import { useConnectivity } from '../hooks/useConnectivity';
import { db } from '../lib/db';
import { HOME_PATH } from '../lib/showcase';
import { eraseMyData, saveProfile } from '../lib/resident';

/** View and change the profile and household; remove everything (Data Privacy Act). */
export function MyInfo() {
  const { t } = useTranslation();
  const { loaded, profile } = useProfile();
  const { barangays } = useReference();
  const online = useConnectivity();
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [removeError, setRemoveError] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removed, setRemoved] = useState(false);
  const profileUnsent = useLiveQuery(
    async () =>
      (await db.outbox
        .where('type')
        .equals('resident.upsert')
        .and((op) => op.state === 'pending')
        .count()) > 0,
  );

  if (!loaded) return null;
  // After removal the profile disappears; go home and say so (not to the registration screen).
  if (!profile) {
    return removed ? (
      <Navigate to={HOME_PATH} replace state={{ removed: true }} />
    ) : (
      <Navigate to="/setup?next=/me" replace />
    );
  }

  async function remove() {
    setRemoving(true);
    setRemoveError(false);
    try {
      setRemoved(true);
      await eraseMyData();
    } catch {
      setRemoved(false);
      setRemoveError(true);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('nav.myInfo')} />

      {saved && (
        <DeliveryStatus
          state={profileUnsent ? 'queued' : 'sent'}
          label={profileUnsent ? t('profile.savedPending') : t('profile.savedSent')}
        />
      )}

      <ProfileForm
        key={profile.id}
        barangays={barangays}
        initial={profile}
        submitLabel={t('profile.save')}
        onSubmit={async (values) => {
          await saveProfile(values);
          setSaved(true);
          window.scrollTo({ top: 0 });
        }}
      />

      <Link
        to="/privacy"
        className="flex min-h-11 items-center gap-2 self-start text-base font-semibold text-info underline-offset-4 hover:underline"
      >
        <FileText aria-hidden="true" className="size-5" />
        {t('privacy.read')}
      </Link>

      <section className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4">
        <h3 className="text-lg font-bold text-ink">{t('profile.removeHeading')}</h3>
        <p className="text-base text-muted">{t('profile.removeHint')}</p>
        {!online ? (
          <p className="text-base font-medium text-amber-800">{t('profile.removeOffline')}</p>
        ) : !confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="flex min-h-12 items-center justify-center gap-2 rounded-md border-2 border-slate-400 px-4 text-base font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Trash2 aria-hidden="true" className="size-5" />
            {t('profile.removeHeading')}
          </button>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={remove}
              disabled={removing}
              className="min-h-12 flex-1 rounded-md bg-slate-800 px-4 text-base font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              {t('profile.removeConfirm')}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="min-h-12 flex-1 rounded-md border border-line px-4 text-base font-semibold text-ink hover:bg-slate-50"
            >
              {t('profile.cancel')}
            </button>
          </div>
        )}
        {removeError && (
          <p role="alert" className="text-base font-medium text-amber-800">
            {t('profile.removeFailed')}
          </p>
        )}
      </section>
    </div>
  );
}
