import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  CircleHelp,
  Droplets,
  HeartPulse,
  House,
  LifeBuoy,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Send,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  HELP_REQUEST_TYPES,
  MAX_PEOPLE,
  distanceKm,
  normalizePhMobile,
  type HelpRequestType,
} from '@barangay/shared';
import { Alert } from '../components/Alert';
import { PageHeader } from '../components/PageHeader';
import { errorClass, inputClass } from '../components/formStyles';
import { useOpenHelpRequests } from '../hooks/useHelpRequests';
import { useProfile } from '../hooks/useProfile';
import { useReference } from '../hooks/useReference';
import { createHelpRequest } from '../lib/help';
import { getPosition, type Position } from '../lib/location';

const TYPE_ICONS: Record<HelpRequestType, LucideIcon> = {
  rescue: LifeBuoy,
  medical: HeartPulse,
  food_water: Droplets,
  shelter: House,
  other: CircleHelp,
};

type LocationState =
  | { kind: 'none' }
  | { kind: 'locating' }
  | { kind: 'found'; position: Position }
  | { kind: 'failed' };

type Errors = Partial<Record<'type' | 'barangayId' | 'phone', string>>;

/**
 * Request Help. Designed for someone frightened, on a cheap phone, maybe in the dark:
 * - Only two things are required: what you need, and your barangay. Everything else helps but
 *   never blocks sending.
 * - No registration and no signal needed: it is saved on the phone and sent automatically.
 * - Location is asked for only when the person taps the button.
 */
export function RequestHelp() {
  const { t } = useTranslation();
  const ids = useId();
  const navigate = useNavigate();
  const { loaded, profile } = useProfile();
  const { meta, barangays } = useReference();
  const open = useOpenHelpRequests();

  const [type, setType] = useState<HelpRequestType | null>(null);
  const [peopleCount, setPeopleCount] = useState<number | null>(null);
  const [barangayId, setBarangayId] = useState<number | '' | null>(null);
  const [landmark, setLandmark] = useState('');
  const [location, setLocation] = useState<LocationState>({ kind: 'none' });
  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  if (!loaded) return null;

  // Prefilled from the profile when there is one; the person can still change anything.
  const people = peopleCount ?? 1 + (profile?.household.length ?? 0);
  const brgy = barangayId ?? profile?.barangayId ?? '';
  const reporterName = name ?? profile?.displayName ?? '';
  const reporterPhone = phone ?? profile?.phone ?? '';
  const activeBarangays = barangays.filter((b) => !b.archived);
  const sameType = type ? open.find((r) => r.type === type) : undefined;

  async function locate() {
    setLocation({ kind: 'locating' });
    try {
      const position = await getPosition();
      setLocation({ kind: 'found', position });
      // No barangay chosen yet: suggest the nearest one. The person can still change it.
      if (brgy === '') {
        const nearest = activeBarangays
          .filter((b) => b.centerLat !== null && b.centerLng !== null)
          .map((b) => ({
            id: b.id,
            km: distanceKm(position, { lat: b.centerLat!, lng: b.centerLng! }),
          }))
          .sort((a, b) => a.km - b.km)[0];
        if (nearest) setBarangayId(nearest.id);
      }
    } catch {
      setLocation({ kind: 'failed' });
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Errors = {};
    if (!type) next.type = t('help.typeRequired');
    if (brgy === '') next.barangayId = t('help.barangayRequired');
    const normalizedPhone = reporterPhone.trim() ? normalizePhMobile(reporterPhone) : null;
    if (reporterPhone.trim() && !normalizedPhone) next.phone = t('profile.phoneInvalid');
    setErrors(next);
    if (Object.keys(next).length > 0 || !type || brgy === '') {
      // Move to the first problem once the messages are on screen.
      requestAnimationFrame(() => {
        const target = next.type ? 'input[name="type"]' : '[aria-invalid="true"]';
        document.querySelector<HTMLElement>(target)?.focus();
      });
      return;
    }

    setBusy(true);
    try {
      const found = location.kind === 'found' ? location.position : null;
      const id = await createHelpRequest({
        type,
        peopleCount: people,
        barangayId: brgy,
        landmark: landmark.trim() || null,
        lat: found?.lat ?? null,
        lng: found?.lng ?? null,
        accuracyM: found?.accuracyM ?? null,
        notes: notes.trim() || null,
        reporterName: reporterName.trim() || null,
        reporterPhone: normalizedPhone,
      });
      navigate(`/help/${id}`, { replace: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('home.requestHelp')}>
        <p className="text-base text-muted">{t('help.intro')}</p>
      </PageHeader>

      {open.length > 0 && (
        <Alert
          tone="warning"
          icon={TriangleAlert}
          actions={
            <Link
              to={`/help/${open[0]!.id}`}
              className="flex min-h-11 items-center rounded-md border-2 border-amber-700 px-3 text-base font-semibold text-amber-950 hover:bg-amber-100"
            >
              {t('help.view')}
            </Link>
          }
        >
          {t('help.alreadyOpen', { count: open.length })}
        </Alert>
      )}

      <form onSubmit={submit} noValidate className="flex flex-col gap-6">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-lg font-bold text-ink">{t('help.typeHeading')}</legend>
          <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
            {HELP_REQUEST_TYPES.map((option) => {
              const Icon = TYPE_ICONS[option];
              const selected = type === option;
              return (
                <label
                  key={option}
                  className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border-2 bg-white px-3 py-2 has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-info ${
                    selected ? 'border-help bg-red-50' : 'border-line hover:border-slate-400'
                  } ${option === 'other' ? 'min-[360px]:col-span-2' : ''}`}
                >
                  <input
                    type="radio"
                    name="type"
                    value={option}
                    checked={selected}
                    onChange={() => setType(option)}
                    className="sr-only"
                  />
                  <Icon
                    aria-hidden="true"
                    className={`size-7 shrink-0 ${selected ? 'text-help' : 'text-ink'}`}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-base leading-tight font-bold text-ink">
                      {t(`help.type.${option}`)}
                    </span>
                    <span className="text-sm text-muted">{t(`help.typeHint.${option}`)}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.type && <p className={errorClass}>{errors.type}</p>}
          {sameType && (
            <p className="text-base text-amber-800">
              {t('help.sameTypeOpen', { type: t(`help.type.${sameType.type}`) })}
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-2">
          <span id={`${ids}-people`} className="text-lg font-bold text-ink">
            {t('help.peopleHeading')}
          </span>
          <div className="flex items-center gap-2" role="group" aria-labelledby={`${ids}-people`}>
            <button
              type="button"
              onClick={() => setPeopleCount(Math.max(1, people - 1))}
              disabled={people <= 1}
              aria-label={t('help.fewer')}
              className="flex size-14 items-center justify-center rounded-md border-2 border-ink text-ink hover:bg-slate-50 disabled:opacity-40"
            >
              <Minus aria-hidden="true" className="size-6" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_PEOPLE}
              value={people}
              onChange={(e) => {
                const value = Math.round(Number(e.target.value));
                if (Number.isFinite(value))
                  setPeopleCount(Math.min(MAX_PEOPLE, Math.max(1, value)));
              }}
              aria-labelledby={`${ids}-people`}
              className="h-14 w-24 rounded-md border border-line bg-white text-center text-2xl font-bold text-ink"
            />
            <button
              type="button"
              onClick={() => setPeopleCount(Math.min(MAX_PEOPLE, people + 1))}
              aria-label={t('help.more')}
              className="flex size-14 items-center justify-center rounded-md border-2 border-ink text-ink hover:bg-slate-50"
            >
              <Plus aria-hidden="true" className="size-6" />
            </button>
          </div>
        </div>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-lg font-bold text-ink">{t('help.whereHeading')}</legend>

          <div className="flex flex-col gap-2">
            {location.kind === 'found' ? (
              <div className="flex items-center gap-3 rounded-lg border-2 border-safe bg-green-50 px-3 py-2">
                <MapPin aria-hidden="true" className="size-6 shrink-0 text-safe" />
                <p className="min-w-0 flex-1 text-base font-semibold text-slate-900">
                  {t('help.locationAdded', { meters: location.position.accuracyM })}
                </p>
                <button
                  type="button"
                  onClick={() => setLocation({ kind: 'none' })}
                  aria-label={t('help.locationRemove')}
                  className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-white"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={locate}
                disabled={location.kind === 'locating'}
                className="flex min-h-14 items-center justify-center gap-2 rounded-lg border-2 border-ink bg-white px-4 text-base font-semibold text-ink hover:bg-slate-50 disabled:opacity-70"
              >
                {location.kind === 'locating' ? (
                  <LoaderCircle aria-hidden="true" className="size-6 animate-spin" />
                ) : (
                  <LocateFixed aria-hidden="true" className="size-6" />
                )}
                {location.kind === 'locating' ? t('help.locating') : t('help.locationAdd')}
              </button>
            )}
            <p className="text-sm text-muted" role="status">
              {location.kind === 'failed' ? t('help.locationFailed') : t('help.locationHint')}
            </p>
          </div>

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
              <option value="">{t('profile.chooseBarangay')}</option>
              {activeBarangays.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            {errors.barangayId && <p className={errorClass}>{errors.barangayId}</p>}
            {activeBarangays.length === 0 && (
              <p className={errorClass}>{t('profile.noBarangays')}</p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={`${ids}-landmark`} className="text-base font-semibold text-ink">
              {t('help.landmark')}
            </label>
            <p id={`${ids}-landmark-hint`} className="text-sm text-muted">
              {t('help.landmarkHint')}
            </p>
            <input
              id={`${ids}-landmark`}
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              maxLength={200}
              aria-describedby={`${ids}-landmark-hint`}
              className={inputClass}
            />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 text-lg font-bold text-ink">{t('help.contactHeading')}</legend>
          <p className="-mt-2 text-sm text-muted">{t('help.contactHint')}</p>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${ids}-name`} className="text-base font-semibold text-ink">
              {t('help.name')}
            </label>
            <input
              id={`${ids}-name`}
              value={reporterName}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={80}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${ids}-phone`} className="text-base font-semibold text-ink">
              {t('help.phone')}
            </label>
            <input
              id={`${ids}-phone`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={reporterPhone}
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
            <p id={`${ids}-notes-hint`} className="text-sm text-muted">
              {t('help.notesHint')}
            </p>
            <textarea
              id={`${ids}-notes`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
              rows={3}
              aria-describedby={`${ids}-notes-hint`}
              className={`${inputClass} py-2`}
            />
          </div>
        </fieldset>

        <p className="text-sm text-muted">
          {t('help.privacy', { org: meta?.org.name ?? t('privacy.yourLgu') })}{' '}
          <Link to="/privacy" className="font-semibold text-info underline underline-offset-4">
            {t('help.privacyLink')}
          </Link>
        </p>

        <button
          type="submit"
          disabled={busy}
          className="flex min-h-16 items-center justify-center gap-3 rounded-lg bg-help px-4 text-xl font-bold text-white shadow-md hover:bg-help-dark disabled:opacity-60"
        >
          <Send aria-hidden="true" className="size-7" />
          {t('help.send')}
        </button>
      </form>
    </div>
  );
}
