import { useTranslation } from 'react-i18next';
import { PRIVACY_NOTICE_VERSION } from '@barangay/shared';
import { useReference } from '../hooks/useReference';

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
 * its own page. Changing the meaning of this text means bumping PRIVACY_NOTICE_VERSION: people
 * who agreed to an older version are then asked to read it again (see PrivacyChanged).
 * Needs review by the LGU's Data Protection Officer before a pilot.
 */
export function PrivacyNotice() {
  const { t } = useTranslation();
  const { meta } = useReference();
  // Older saved copies of the reference data don't have this field yet.
  const contact = meta?.org.privacyContact ?? null;
  return (
    <div className="flex max-w-[68ch] flex-col gap-3 text-base">
      <p>{t('privacy.intro', { org: meta?.org.name ?? t('privacy.yourLgu') })}</p>
      {SECTIONS.map(([heading, body]) => (
        <section key={heading}>
          <h3 className="type-heading text-lg text-ink">{t(heading)}</h3>
          <p>{t(body)}</p>
        </section>
      ))}
      {contact && <p className="break-words">{t('privacy.contact', { contact })}</p>}
      <p className="text-muted">{t('privacy.householdNote')}</p>
      <p className="text-sm text-muted">
        {t('privacy.version', { version: PRIVACY_NOTICE_VERSION })}
      </p>
    </div>
  );
}
