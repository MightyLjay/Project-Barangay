import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { House } from 'lucide-react';
import { BUTTON_INK } from '../components/Field';
import { ResidentPage } from '../components/ResidentPage';
import { HOME_PATH } from '../lib/showcase';

/** A mistyped or outdated address: say so plainly and offer the way back. */
export function NotFound() {
  const { t } = useTranslation();

  return (
    <ResidentPage title={t('notFound.title')} intro={t('notFound.body')} form>
      <Link to={HOME_PATH} className={`${BUTTON_INK} self-start px-5 sm:inline-flex`}>
        <House aria-hidden="true" className="size-5" />
        {t('notFound.home')}
      </Link>
    </ResidentPage>
  );
}
