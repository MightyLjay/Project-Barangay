import { useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { MessageSquareText, Share2, ShieldCheck, UserRoundPen } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { combinedDelivery, DeliveryStatus } from '../components/DeliveryStatus';
import { useProfile } from '../hooks/useProfile';
import { useNow, useReference } from '../hooks/useReference';
import { useConnectivity } from '../hooks/useConnectivity';
import { db, type LocalCheckIn } from '../lib/db';
import { markSafe, type SafePerson } from '../lib/resident';
import { formatRelativeTime, intlLocale } from '../lib/format';

type Where = 'home' | 'center';

/** The latest "I'm Safe" sent from this phone (all people ticked in that one tap). */
function useLatestGroup(): LocalCheckIn[] | undefined {
  return useLiveQuery(async () => {
    const latest = await db.checkIns.orderBy('createdAt').last();
    if (!latest) return [];
    const group = await db.checkIns.where('groupId').equals(latest.groupId).toArray();
    // The person themself first, then household members.
    return group.sort(
      (a, b) =>
        Number(a.memberId !== null) - Number(b.memberId !== null) ||
        a.personName.localeCompare(b.personName),
    );
  });
}

/**
 * "I'm Safe": where you are, who is with you, one tap to send. Saved on the phone first; the
 * label says honestly whether it has reached the barangay yet. Then share it with family.
 */
export function Safe() {
  const { t, i18n } = useTranslation();
  const { loaded, profile } = useProfile();
  const { meta, facilities, barangays } = useReference();
  const online = useConnectivity();
  const latest = useLatestGroup();
  useNow();

  const [where, setWhere] = useState<Where>('home');
  const [facilityId, setFacilityId] = useState<number | ''>('');
  const [unticked, setUnticked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [justSent, setJustSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const centers = useMemo(
    () =>
      facilities
        .filter((f) => f.kind === 'evacuation_center')
        .sort(
          (a, b) =>
            Number(b.barangayId === profile?.barangayId) -
              Number(a.barangayId === profile?.barangayId) || a.name.localeCompare(b.name),
        ),
    [facilities, profile?.barangayId],
  );

  if (!loaded) return null;
  if (!profile) return <Navigate to="/setup?next=/safe" replace />;

  const people: (SafePerson & { key: string; label: string })[] = [
    {
      key: 'self',
      memberId: null,
      personName: profile.displayName,
      label: t('safe.you', { name: profile.displayName }),
    },
    ...profile.household.map((m) => ({
      key: m.id,
      memberId: m.id,
      personName: m.name,
      label: m.name,
    })),
  ];
  const selected = people.filter((p) => !unticked.has(p.key));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (selected.length === 0) return setError(t('safe.noneSelected'));
    if (where === 'center' && facilityId === '') return setError(t('safe.centerRequired'));
    setError(null);
    setBusy(true);
    try {
      await markSafe({
        status: where === 'center' ? 'evacuated' : 'safe',
        facilityId: where === 'center' && facilityId !== '' ? facilityId : null,
        people: selected,
      });
      setJustSent(true);
      window.scrollTo({ top: 0 });
    } finally {
      setBusy(false);
    }
  }

  const facilityName = (id: number | null) => facilities.find((f) => f.id === id)?.name;
  const latestFirst = latest?.[0];
  const latestPlace = latestFirst
    ? latestFirst.status === 'evacuated'
      ? t('safe.shareCenter', { center: facilityName(latestFirst.facilityId) ?? '—' })
      : t('safe.shareHome')
    : '';
  const latestDelivery = latest?.length ? combinedDelivery(latest.map((c) => c.delivery)) : null;

  const shareText = latestFirst
    ? t('safe.shareText', {
        names: latest!.map((c) => c.personName).join(', '),
        place: latestPlace,
        time: new Intl.DateTimeFormat(intlLocale(i18n.language), {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(latestFirst.createdAt),
      })
    : '';

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text: shareText });
        return;
      } catch {
        // Cancelled, or the share sheet failed — fall through to SMS.
      }
    }
    window.location.href = `sms:?body=${encodeURIComponent(shareText)}`;
  }

  // DESIGN §6: SAFE [count] [name] [barangay] — LIGTAS for Tagalog.
  const smsNumber = meta?.org.smsNumber;
  const barangayName = barangays.find((b) => b.id === profile.barangayId)?.name ?? '';
  const smsBody = latest?.length
    ? `${i18n.language === 'tl' ? 'LIGTAS' : 'SAFE'} ${latest.length} ${profile.displayName} ${barangayName}`
    : '';

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('home.imSafe')} />

      {latestFirst && latestDelivery && (
        <section
          className={`flex flex-col gap-3 rounded-md border-2 bg-white p-4 ${
            justSent ? 'border-safe' : 'border-line'
          }`}
        >
          <h3 className="type-label text-muted">
            {justSent ? t('safe.doneTitle') : t('safe.lastHeading')}
          </h3>
          <div>
            <p className="text-lg font-semibold text-ink">
              {latest!.map((c) => c.personName).join(', ')}
            </p>
            <p className="text-base text-muted">
              {latestPlace} · {formatRelativeTime(latestFirst.createdAt, i18n.language)}
            </p>
          </div>
          <DeliveryStatus state={latestDelivery} label={t(`safe.${latestDelivery}`)} />
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={share}
              className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-ink px-4 text-base font-semibold text-white hover:bg-ink/85"
            >
              <Share2 aria-hidden="true" className="size-5" />
              {t('safe.tellFamily')}
            </button>
            {smsNumber && latestDelivery === 'queued' && !online && (
              <a
                href={`sms:${smsNumber}?body=${encodeURIComponent(smsBody)}`}
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border-2 border-ink px-4 text-base font-semibold text-ink hover:bg-surface"
              >
                <MessageSquareText aria-hidden="true" className="size-5" />
                {t('safe.bySms')}
              </a>
            )}
          </div>
        </section>
      )}

      <form onSubmit={submit} className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 type-heading text-xl text-ink">{t('safe.whereHeading')}</legend>
          {(['home', 'center'] as const).map((option) => (
            <label
              key={option}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-md border-2 px-4 text-base font-semibold ${
                where === option
                  ? 'border-safe bg-safe-tint'
                  : 'border-line bg-white hover:border-field'
              }`}
            >
              <input
                type="radio"
                name="where"
                checked={where === option}
                onChange={() => setWhere(option)}
                className="size-6 accent-safe"
              />
              {t(option === 'home' ? 'safe.atHome' : 'safe.atCenter')}
            </label>
          ))}
          {where === 'center' && (
            <label className="flex flex-col gap-1 text-base font-semibold text-ink">
              {t('safe.chooseCenter')}
              <select
                value={facilityId}
                onChange={(e) => setFacilityId(e.target.value ? Number(e.target.value) : '')}
                className="min-h-12 rounded-md border border-field bg-white px-3 text-base font-normal text-ink"
              >
                <option value="">—</option>
                {centers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 type-heading text-xl text-ink">{t('safe.whoHeading')}</legend>
          <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-white">
            {people.map((person) => (
              <li key={person.key}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 text-base font-semibold hover:bg-surface">
                  <input
                    type="checkbox"
                    checked={!unticked.has(person.key)}
                    onChange={(e) =>
                      setUnticked((current) => {
                        const next = new Set(current);
                        if (e.target.checked) next.delete(person.key);
                        else next.add(person.key);
                        return next;
                      })
                    }
                    className="size-6 accent-safe"
                  />
                  {person.label}
                </label>
              </li>
            ))}
          </ul>
          <Link
            to="/me"
            className="flex min-h-11 items-center gap-2 self-start text-base font-semibold text-info underline-offset-4 hover:underline"
          >
            <UserRoundPen aria-hidden="true" className="size-5" />
            {t('safe.editHousehold')}
          </Link>
        </fieldset>

        {error && (
          <p role="alert" className="text-base font-semibold text-amber-800">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="type-heading flex min-h-16 items-center justify-center gap-3 rounded-md bg-safe px-4 text-2xl tracking-[0.03em] text-white transition-colors duration-150 ease-out hover:bg-safe/90 disabled:opacity-60"
        >
          <ShieldCheck aria-hidden="true" className="size-7" />
          {justSent ? t('safe.another') : t('safe.send')}
        </button>
      </form>
    </div>
  );
}
