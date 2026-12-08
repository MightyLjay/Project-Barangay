import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import {
  AGE_GROUPS,
  MAX_HOUSEHOLD_MEMBERS,
  normalizePhMobile,
  type Barangay,
  type HouseholdMember,
  type UiLanguage,
} from '@barangay/shared';
import type { ProfileForm as ProfileValues } from '../lib/resident';
import { inputClass } from './formStyles';

type Props = {
  barangays: Barangay[];
  initial?: Partial<ProfileValues>;
  submitLabel: string;
  onSubmit: (values: ProfileValues) => Promise<void> | void;
};

type Errors = Partial<Record<'displayName' | 'barangayId' | 'phone', string>>;

/** Name, barangay, optional mobile number, SMS alerts, and household members. */
export function ProfileForm({ barangays, initial, submitLabel, onSubmit }: Props) {
  const { t, i18n } = useTranslation();
  const ids = useId();
  const [displayName, setDisplayName] = useState(initial?.displayName ?? '');
  const [barangayId, setBarangayId] = useState<number | ''>(initial?.barangayId ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [smsAlerts, setSmsAlerts] = useState(initial?.smsAlerts ?? true);
  const [household, setHousehold] = useState<HouseholdMember[]>(initial?.household ?? []);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  function updateMember(id: string, changes: Partial<HouseholdMember>) {
    setHousehold((rows) => rows.map((m) => (m.id === id ? { ...m, ...changes } : m)));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Errors = {};
    const name = displayName.trim();
    if (!name) next.displayName = t('profile.nameRequired');
    if (barangayId === '') next.barangayId = t('profile.barangayRequired');
    const normalizedPhone = phone.trim() ? normalizePhMobile(phone) : null;
    if (phone.trim() && !normalizedPhone) next.phone = t('profile.phoneInvalid');
    setErrors(next);
    if (Object.keys(next).length > 0 || barangayId === '') return;

    setBusy(true);
    try {
      await onSubmit({
        displayName: name,
        barangayId,
        phone: normalizedPhone,
        smsAlerts: normalizedPhone ? smsAlerts : false,
        // Blank rows are simply dropped.
        household: household
          .map((m) => ({ ...m, name: m.name.trim() }))
          .filter((m) => m.name.length > 0),
        language: i18n.language as UiLanguage,
      });
    } finally {
      setBusy(false);
    }
  }

  if (barangays.length === 0) {
    return (
      <p className="rounded-md border border-mark bg-mark-tint p-4 text-base">
        {t('profile.noBarangays')}
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${ids}-name`} className="text-base font-semibold text-ink">
          {t('profile.name')}
        </label>
        <p id={`${ids}-name-hint`} className="text-sm text-muted">
          {t('profile.nameHint')}
        </p>
        <input
          id={`${ids}-name`}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          autoComplete="name"
          maxLength={80}
          aria-invalid={Boolean(errors.displayName)}
          aria-describedby={`${ids}-name-hint ${ids}-name-error`}
          className={inputClass}
        />
        {errors.displayName && (
          <p id={`${ids}-name-error`} className="text-base font-medium text-amber-800">
            {errors.displayName}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${ids}-brgy`} className="text-base font-semibold text-ink">
          {t('profile.barangay')}
        </label>
        <select
          id={`${ids}-brgy`}
          value={barangayId}
          onChange={(e) => setBarangayId(e.target.value ? Number(e.target.value) : '')}
          aria-invalid={Boolean(errors.barangayId)}
          aria-describedby={`${ids}-brgy-error`}
          className={inputClass}
        >
          <option value="">{t('profile.chooseBarangay')}</option>
          {barangays.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        {errors.barangayId && (
          <p id={`${ids}-brgy-error`} className="text-base font-medium text-amber-800">
            {errors.barangayId}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${ids}-phone`} className="text-base font-semibold text-ink">
          {t('profile.phone')}
        </label>
        <p id={`${ids}-phone-hint`} className="text-sm text-muted">
          {t('profile.phoneHint')}
        </p>
        <input
          id={`${ids}-phone`}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={`${ids}-phone-hint ${ids}-phone-error`}
          className={inputClass}
        />
        {errors.phone && (
          <p id={`${ids}-phone-error`} className="text-base font-medium text-amber-800">
            {errors.phone}
          </p>
        )}
        {phone.trim() && (
          <label className="mt-1 flex min-h-11 items-center gap-3 text-base">
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={(e) => setSmsAlerts(e.target.checked)}
              className="size-6 accent-ink"
            />
            {t('profile.smsAlerts')}
          </label>
        )}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-base font-semibold text-ink">{t('profile.household')}</legend>
        <p className="text-sm text-muted">{t('profile.householdHint')}</p>
        {household.map((member, index) => (
          <div
            key={member.id}
            className="flex flex-col gap-2 rounded-md border border-line bg-white p-3"
          >
            <div className="flex items-end gap-2">
              <label className="flex flex-1 flex-col gap-1 text-sm font-semibold text-ink">
                {t('profile.memberName')}
                <input
                  value={member.name}
                  onChange={(e) => updateMember(member.id, { name: e.target.value })}
                  maxLength={80}
                  // Only right after "Add household member" was pressed: typing goes to the new row.
                  // eslint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus={index === household.length - 1 && !member.name}
                  className={inputClass}
                />
              </label>
              <button
                type="button"
                onClick={() => setHousehold((rows) => rows.filter((m) => m.id !== member.id))}
                aria-label={t('profile.removeMember', { name: member.name || '—' })}
                className="flex size-12 shrink-0 items-center justify-center rounded-md border border-line text-muted hover:bg-surface"
              >
                <Trash2 aria-hidden="true" className="size-5" />
              </button>
            </div>
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
              {t('profile.ageGroup')}
              <select
                value={member.ageGroup}
                onChange={(e) =>
                  updateMember(member.id, {
                    ageGroup: e.target.value as HouseholdMember['ageGroup'],
                  })
                }
                className={inputClass}
              >
                {AGE_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {t(`profile.age.${group}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ))}
        {household.length < MAX_HOUSEHOLD_MEMBERS && (
          <button
            type="button"
            onClick={() =>
              setHousehold((rows) => [
                ...rows,
                { id: crypto.randomUUID(), name: '', ageGroup: 'adult' },
              ])
            }
            className="flex min-h-12 items-center justify-center gap-2 rounded-md border-2 border-dashed border-line bg-white text-base font-semibold text-ink hover:bg-surface"
          >
            <Plus aria-hidden="true" className="size-5" />
            {t('profile.addMember')}
          </button>
        )}
      </fieldset>

      <button
        type="submit"
        disabled={busy}
        className="type-heading min-h-14 rounded-md bg-ink px-5 text-xl tracking-[0.03em] text-white transition-colors duration-150 ease-out hover:bg-ink/85 disabled:opacity-60"
      >
        {submitLabel}
      </button>
    </form>
  );
}
