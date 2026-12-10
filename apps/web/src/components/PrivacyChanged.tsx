import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ChevronRight, FileText } from 'lucide-react';
import { useProfile } from '../hooks/useProfile';
import { needsNewConsent } from '../lib/resident';

/**
 * Home-screen reminder when the privacy notice changed after this person agreed to it.
 * Quiet styling: it matters, but it must not compete with Request Help.
 */
export function PrivacyChanged({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const { profile } = useProfile();
  if (!needsNewConsent(profile)) return null;
  return (
    <Link
      to="/privacy"
      className={`flex min-h-16 items-center gap-3 rounded-md border border-sea/40 bg-sea-wash px-4 py-3 transition-colors duration-150 ease-out hover:border-sea ${className}`}
    >
      <FileText aria-hidden="true" className="size-6 shrink-0 text-sea" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-bold text-chart">{t('privacy.changedTitle')}</span>
        <span className="text-base text-chart-2">{t('privacy.changedHint')}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-sea" />
    </Link>
  );
}
