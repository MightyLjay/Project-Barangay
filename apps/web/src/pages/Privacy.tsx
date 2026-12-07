import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/PageHeader';
import { PrivacyNotice } from '../components/PrivacyNotice';

export function Privacy() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t('privacy.title')} />
      <div className="rounded-lg border border-line bg-white p-4">
        <PrivacyNotice />
      </div>
    </div>
  );
}
