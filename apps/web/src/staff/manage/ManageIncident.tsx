import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Save, TriangleAlert } from 'lucide-react';
import { INCIDENT_TYPES, type Incident, type IncidentType } from '@barangay/shared';
import { Alert } from '../../components/Alert';
import { inputClass } from '../../components/formStyles';
import { closeIncident, createIncident, fetchIncidents, updateIncident } from '../../lib/admin';
import { formatDateTime } from '../../lib/format';
import {
  Field,
  PageTitle,
  card,
  primaryButton,
  secondaryButton,
  useErrorMessage,
  useServerData,
} from '../ui';

/**
 * The current emergency. Declaring one shows a banner to every resident and groups new
 * requests and check-ins under it; closing it removes the banner. One at a time.
 */
export default function ManageIncident() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const errorMessage = useErrorMessage();
  const list = useServerData(fetchIncidents, []);
  const [notice, setNotice] = useState<string | null>(null);
  const active = list.data?.find((i) => i.status === 'active') ?? null;
  const past = (list.data ?? []).filter((i) => i.status === 'closed');

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <PageTitle
        back={{ to: '/staff/manage', label: t('manage.title') }}
        title={t('manage.incidentTitle')}
        hint={t('manage.incidentLongHint')}
      />
      {notice && (
        <Alert tone="success" icon={CircleCheck}>
          {notice}
        </Alert>
      )}
      {list.error != null && (
        <Alert tone="warning" icon={TriangleAlert}>
          {errorMessage(list.error)}
        </Alert>
      )}
      {list.data &&
        (active ? (
          <ActiveIncident
            key={active.id}
            incident={active}
            onSaved={(message) => {
              setNotice(message);
              void list.reload();
            }}
          />
        ) : (
          <NewIncident
            onSaved={(message) => {
              setNotice(message);
              void list.reload();
            }}
          />
        ))}

      {past.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="past-heading">
          <h3 id="past-heading" className="text-lg font-bold text-ink">
            {t('manage.pastIncidents')}
          </h3>
          <ul className="flex flex-col">
            {past.map((incident) => (
              <li key={incident.id} className="border-b border-line py-3 last:border-0">
                <p className="text-base font-semibold text-ink">
                  {t(`incident.type.${incident.type}`)} · {incident.name}
                </p>
                <p className="text-base text-muted">
                  {formatDateTime(incident.startedAt, lang)} –{' '}
                  {incident.closedAt ? formatDateTime(incident.closedAt, lang) : ''}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function IncidentFields({
  name,
  type,
  error,
  onName,
  onType,
}: {
  name: string;
  type: IncidentType;
  error?: string;
  onName: (value: string) => void;
  onType: (value: IncidentType) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Field label={t('manage.incidentType')}>
        <select
          value={type}
          onChange={(e) => onType(e.target.value as IncidentType)}
          className={inputClass}
        >
          {INCIDENT_TYPES.map((value) => (
            <option key={value} value={value}>
              {t(`incident.type.${value}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('manage.incidentName')} hint={t('manage.incidentNameHint')} error={error}>
        <input
          value={name}
          onChange={(e) => onName(e.target.value)}
          maxLength={120}
          aria-invalid={Boolean(error)}
          className={inputClass}
        />
      </Field>
    </>
  );
}

function NewIncident({ onSaved }: { onSaved: (message: string) => void }) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [name, setName] = useState('');
  const [type, setType] = useState<IncidentType>('typhoon');
  const [error, setError] = useState<string | undefined>();
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError(t('manage.required'));
    setError(undefined);
    setBusy(true);
    setFailure(null);
    try {
      await createIncident({ name: name.trim(), type });
      onSaved(t('manage.incidentStarted'));
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className={`${card} flex flex-col gap-4`}>
      <h3 className="text-lg font-bold text-ink">{t('manage.noIncident')}</h3>
      <p className="text-base text-slate-900">{t('manage.startHint')}</p>
      <IncidentFields name={name} type={type} error={error} onName={setName} onType={setType} />
      {failure && <p className="text-base font-medium text-amber-800">{failure}</p>}
      <button type="submit" disabled={busy} className={primaryButton}>
        {t('manage.startIncident')}
      </button>
    </form>
  );
}

function ActiveIncident({
  incident,
  onSaved,
}: {
  incident: Incident;
  onSaved: (message: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const [name, setName] = useState(incident.name);
  const [type, setType] = useState<IncidentType>(incident.type);
  const [error, setError] = useState<string | undefined>();
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    setFailure(null);
    try {
      await action();
      onSaved(message);
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError(t('manage.required'));
    setError(undefined);
    void run(() => updateIncident(incident.id, { name: name.trim(), type }), t('manage.saved'));
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} noValidate className={`${card} flex flex-col gap-4`}>
        <div>
          <p className="text-sm font-semibold tracking-wide text-muted uppercase">
            {t('incident.current')}
          </p>
          <p className="text-base text-slate-900">
            {t('dashboard.since', { time: formatDateTime(incident.startedAt, i18n.language) })}
          </p>
        </div>
        <IncidentFields name={name} type={type} error={error} onName={setName} onType={setType} />
        <button type="submit" disabled={busy} className={primaryButton}>
          <Save aria-hidden="true" className="size-5" />
          {t('manage.save')}
        </button>
      </form>

      <section className={`${card} flex flex-col gap-3`}>
        <h3 className="text-lg font-bold text-ink">{t('manage.closeIncident')}</h3>
        <p className="text-base text-slate-900">{t('manage.closeHint')}</p>
        {confirmClose ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => closeIncident(incident.id), t('manage.incidentClosed'))}
              className={primaryButton}
            >
              {t('manage.closeConfirm')}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClose(false)}
              className={secondaryButton}
            >
              {t('staff.cancel')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClose(true)}
            className={`${secondaryButton} self-start`}
          >
            {t('manage.closeIncident')}
          </button>
        )}
      </section>
      {failure && <p className="text-base font-medium text-amber-800">{failure}</p>}
    </div>
  );
}
