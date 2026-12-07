import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LogIn } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { errorClass, inputClass } from '../components/formStyles';
import { ApiError, NetworkError } from '../lib/api';
import { signIn } from '../lib/staff';
import { useStaffOutbox, useStaffSession } from './hooks';

export function StaffLogin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { session } = useStaffSession();
  const { events, logs } = useStaffOutbox();
  const waiting = [...events, ...logs].filter((op) => op.state === 'pending').length;

  const [email, setEmail] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const emailValue = email ?? session?.user.email ?? '';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!emailValue.trim() || !password) return setError(t('staff.required'));
    setError(null);
    setBusy(true);
    try {
      await signIn(emailValue.trim(), password);
      navigate('/staff', { replace: true });
    } catch (err) {
      if (err instanceof NetworkError) setError(t('staff.loginOffline'));
      else if (err instanceof ApiError && err.status === 401)
        setError(t('staff.invalidCredentials'));
      else if (err instanceof ApiError && err.status === 429) setError(t('staff.tooManyAttempts'));
      else setError(t('staff.loginFailed'));
    } finally {
      setBusy(false);
      setPassword('');
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('staff.loginTitle')}>
        <p className="text-base text-muted">{t('staff.loginHint')}</p>
      </PageHeader>

      {session?.expired && (
        <p className="border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-base font-medium text-amber-950">
          {waiting > 0 ? t('staff.expiredPending', { count: waiting }) : t('staff.expired')}
        </p>
      )}

      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-base font-semibold text-ink">
          {t('staff.email')}
          <input
            type="email"
            autoComplete="username"
            inputMode="email"
            value={emailValue}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold text-ink">
          {t('staff.password')}
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        {session && (
          <p className="text-sm text-muted">
            {t('staff.otherUserWarning', { name: session.user.name })}
          </p>
        )}
        {error && (
          <p role="alert" className={errorClass}>
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex min-h-14 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-lg font-bold text-white hover:bg-ink/90 disabled:opacity-60"
        >
          <LogIn aria-hidden="true" className="size-6" />
          {busy ? t('staff.signingIn') : t('staff.signIn')}
        </button>
      </form>
    </div>
  );
}
