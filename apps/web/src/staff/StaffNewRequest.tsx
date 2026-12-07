import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Save } from 'lucide-react';
import { normalizePhMobile, type HelpRequestType } from '@barangay/shared';
import { HelpTypePicker, PeopleStepper } from '../components/HelpFields';
import { errorClass, inputClass } from '../components/formStyles';
import { useReference } from '../hooks/useReference';
import { logRequest } from '../lib/staff';
import { useStaffSession } from './hooks';

type Errors = Partial<Record<'type' | 'barangayId' | 'phone', string>>;

/**
 * A request taken by radio, phone call or in person. Saved on the phone and queued, so a
 * responder at a checkpoint with no data can still record it.
 */
export function StaffNewRequest() {
  const { t } = useTranslation();
  const ids = useId();
  const navigate = useNavigate();
  const { session } = useStaffSession();
  const { barangays } = useReference();

  const [type, setType] = useState<HelpRequestType | null>(null);
  const [people, setPeople] = useState(1);
  const [barangayId, setBarangayId] = useState<number | ''>('');
  const [landmark, setLandmark] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  if (!session) return null;
  const allowed = barangays.filter(
    (b) =>
      !b.archived && (session.user.role === 'admin' || session.user.barangayIds.includes(b.id)),
  );
  // A responder covering one barangay never has to pick it.
  const brgy = barangayId === '' && allowed.length === 1 ? allowed[0]!.id : barangayId;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Errors = {};
    if (!type) next.type = t('help.typeRequired');
    if (brgy === '') next.barangayId = t('help.barangayRequired');
    const normalizedPhone = phone.trim() ? normalizePhMobile(phone) : null;
    if (phone.trim() && !normalizedPhone) next.phone = t('profile.phoneInvalid');
    setErrors(next);
    if (Object.keys(next).length > 0 || !type || brgy === '') return;

    setBusy(true);
    try {
      await logRequest({
        type,
        peopleCount: people,
        barangayId: brgy,
        landmark: landmark.trim() || null,
        lat: null,
        lng: null,
        accuracyM: null,
        notes: notes.trim() || null,
        reporterName: name.trim() || null,
        reporterPhone: normalizedPhone,
      });
      navigate('/staff', { replace: true, state: { logged: true } });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link
          to="/staff"
          className="flex min-h-11 items-center gap-2 self-start text-base font-semibold text-info underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          {t('staff.backToList')}
        </Link>
        <h2 className="text-2xl font-bold text-ink">{t('staff.newTitle')}</h2>
        <p className="text-base text-muted">{t('staff.logHint')}</p>
      </div>

      <form onSubmit={submit} noValidate className="flex flex-col gap-6">
        <HelpTypePicker value={type} onChange={setType} error={errors.type} />
        <PeopleStepper value={people} onChange={setPeople} />

        <div className="flex flex-col gap-1">
          <label htmlFor={`${ids}-brgy`} className="text-base font-semibold text-ink">
            {t('profile.barangay')}
          </label>
          <select
            id={`${ids}-brgy`}
            value={brgy}
            onChange={(e) => setBarangayId(e.target.value ? Number(e.target.value) : '')}
            aria-invalid={Boolean(errors.barangayId)}
            className={inputClass}
          >
            <option value="">{t('staff.chooseBarangay')}</option>
            {allowed.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          {errors.barangayId && <p className={errorClass}>{errors.barangayId}</p>}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={`${ids}-landmark`} className="text-base font-semibold text-ink">
            {t('help.landmark')}
          </label>
          <input
            id={`${ids}-landmark`}
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            maxLength={200}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={`${ids}-name`} className="text-base font-semibold text-ink">
            {t('staff.reporterName')}
          </label>
          <input
            id={`${ids}-name`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={`${ids}-phone`} className="text-base font-semibold text-ink">
            {t('staff.reporterPhone')}
          </label>
          <input
            id={`${ids}-phone`}
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(errors.phone)}
            className={inputClass}
          />
          {errors.phone && <p className={errorClass}>{errors.phone}</p>}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={`${ids}-notes`} className="text-base font-semibold text-ink">
            {t('help.notes')}
          </label>
          <textarea
            id={`${ids}-notes`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
            rows={3}
            className={`${inputClass} py-2`}
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="flex min-h-14 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-lg font-bold text-white hover:bg-ink/90 disabled:opacity-60"
        >
          <Save aria-hidden="true" className="size-6" />
          {t('staff.save')}
        </button>
      </form>
    </div>
  );
}
