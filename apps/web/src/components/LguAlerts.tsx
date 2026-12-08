import { useTranslation } from 'react-i18next';
import { ALERT_VISIBLE_HOURS, type Alert as LguAlert } from '@barangay/shared';
import { useProfile } from '../hooks/useProfile';
import { useNow, useReference } from '../hooks/useReference';
import { formatClock, formatRelativeTime } from '../lib/format';
import { SectionHeading } from './SectionHeading';

/**
 * Alerts from the LGU on the home screen, right after Request Help and I'm Safe: the newest in
 * full, older ones folded away. They arrive with the reference data, so they are readable offline.
 * Ink and sea, never red: red is only for Request Help and 911 (DESIGN §9).
 */
export function LguAlerts() {
  const { t, i18n } = useTranslation();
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
    <section aria-labelledby="lgu-alerts-heading" className="flex flex-col gap-3">
      <SectionHeading
        id="lgu-alerts-heading"
        title={t('alerts.from', { org: meta?.org.name ?? '' })}
        stamp={formatClock(newest!.createdAt, i18n.language)}
      />
      <AlertText alert={newest!} places={placeNames(newest!.targetBarangayIds)} />
      {earlier.length > 0 && (
        <details className="group border-t border-line pt-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-base font-semibold text-info underline-offset-4 hover:underline">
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
        className="text-lg leading-snug font-semibold break-words whitespace-pre-wrap text-ink lg:text-xl"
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
