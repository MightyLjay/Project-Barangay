import { useTranslation } from 'react-i18next';
import { PRIVACY_NOTICE_VERSION } from '@barangay/shared';
import { useReference } from '../hooks/useReference';
import { LABEL } from './bulletin';

const SECTIONS = [
  ['privacy.collectHeading', 'privacy.collect'],
  ['privacy.whyHeading', 'privacy.why'],
  ['privacy.whoHeading', 'privacy.who'],
  ['privacy.smsHeading', 'privacy.sms'],
  ['privacy.deviceHeading', 'privacy.device'],
  ['privacy.keepHeading', 'privacy.keep'],
  ['privacy.rightsHeading', 'privacy.rights'],
] as const;

/**
 * Plain-language privacy notice (Data Privacy Act, RA 10173). Shown before registering and on
 * its own page, set as a ruled notice: each question in the label style, its answer beside it.
 * Changing the meaning of this text means bumping PRIVACY_NOTICE_VERSION: people who agreed to
 * an older version are then asked to read it again (see PrivacyChanged).
 * Needs review by the LGU's Data Protection Officer before a pilot.
 */
export function PrivacyNotice() {
  const { t } = useTranslation();
  const { meta } = useReference();
  // Older saved copies of the reference data don't have this field yet.
  const contact = meta?.org.privacyContact ?? null;
  return (
    <div className="flex flex-col gap-4 text-base">
      <p className="text-lg">
        {t('privacy.intro', { org: meta?.org.name ?? t('privacy.yourLgu') })}
      </p>
      <dl className="border-t-2 border-chart">
        {SECTIONS.map(([heading, body]) => (
          <div
            key={heading}
            className="grid gap-1 border-b border-rule py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-5"
          >
            <dt className={`${LABEL} pt-0.5 text-chart-2`}>{t(heading)}</dt>
            <dd>{t(body)}</dd>
          </div>
        ))}
      </dl>
      {contact && <p className="break-words">{t('privacy.contact', { contact })}</p>}
      <p className="text-chart-2">{t('privacy.householdNote')}</p>
      <p className={`${LABEL} text-chart-2 tabular-nums`}>
        {t('privacy.version', { version: PRIVACY_NOTICE_VERSION })}
      </p>
    </div>
  );
}
