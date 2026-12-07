import { useTranslation } from 'react-i18next';
import { Megaphone } from 'lucide-react';
import { ALERT_VISIBLE_HOURS, type Alert as LguAlert } from '@barangay/shared';
import { useProfile } from '../hooks/useProfile';
import { useNow, useReference } from '../hooks/useReference';
import { formatRelativeTime } from '../lib/format';

/**
 * Alerts from the LGU on the home screen: the newest in full, older ones folded away so Request
 * Help stays near the top. They arrive with the reference data, so they are readable offline.
 * Blue, not red: red is only for Request Help and 911 (DESIGN §9).
 */
export function LguAlerts() {
  const { t } = useTranslation();
  const { meta, barangays } = useReference();
  const { profile } = useProfile();
  const now = useNow();
  const oldest = now - ALERT_VISIBLE_HOURS * 3_600_000;
  const alerts = (meta?.alerts ?? []).filter(
    (alert) =>
      // A phone that was offline for days may hold alerts the server has already dropped.
      Date.parse(alert.createdAt) >= oldest &&
      // Registered: everyone's alerts and their barangay's. Not registered: show all, labelled.
      (alert.targetBarangayIds.length === 0 ||
        !profile ||
        alert.targetBarangayIds.includes(profile.barangayId)),
  );
  if (alerts.length === 0) return null;
  const [newest, ...earlier] = alerts;
  const placeNames = (ids: number[]) =>
    ids
      .map((id) => barangays.find((b) => b.id === id)?.name)
      .filter(Boolean)
      .join(', ');

  return (
    <section
      aria-labelledby="lgu-alerts-heading"
      className="flex flex-col gap-3 rounded-lg border border-line border-l-4 border-l-info bg-white px-4 py-3"
    >
      <h2
        id="lgu-alerts-heading"
        className="flex items-center gap-2 text-sm font-semibold text-info uppercase"
      >
        <Megaphone aria-hidden="true" className="size-5 shrink-0" />
        {t('alerts.from', { org: meta?.org.name ?? '' })}
      </h2>
      <AlertText alert={newest!} places={placeNames(newest!.targetBarangayIds)} />
      {earlier.length > 0 && (
        <details className="group border-t border-line pt-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-base font-semibold text-info">
            {t('alerts.earlier', { count: earlier.length })}
          </summary>
          <div className="flex flex-col gap-3 pt-2">
            {earlier.map((alert) => (
              <AlertText
                key={alert.id}
                alert={alert}
                places={placeNames(alert.targetBarangayIds)}
              />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

function AlertText({ alert, places }: { alert: LguAlert; places: string }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  // Tagalog readers get the Tagalog version when the LGU wrote one; everyone else English.
  const tagalog = lang === 'tl' && alert.bodyTl !== null;
  return (
    <div className="flex flex-col gap-1">
      <p
        lang={tagalog ? 'tl' : 'en'}
        className="text-lg leading-snug font-semibold break-words whitespace-pre-wrap text-ink"
      >
        {tagalog ? alert.bodyTl : alert.bodyEn}
      </p>
      <p className="text-sm text-muted">
        {formatRelativeTime(alert.createdAt, lang)}
        {places && ` · ${t('alerts.for', { who: places })}`}
      </p>
    </div>
  );
}
