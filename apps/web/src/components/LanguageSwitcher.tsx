import { useTranslation } from 'react-i18next';
import { UI_LANGUAGES } from '@barangay/shared';
import { setLanguage } from '../i18n';
import { useBulletin } from './bulletin';

/**
 * Segmented control. Short codes on phones (so the app name isn't cut off), full names on wider
 * screens. The accessible name is always the full language name, in that language.
 */
export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  // Resident screens use the bulletin's ink; staff screens keep the navy.
  const pressed = useBulletin() ? 'bg-white text-chart' : 'bg-white text-ink';

  return (
    <div
      role="group"
      aria-label={t('language.label')}
      className="flex shrink-0 rounded-md border border-white/40 p-0.5"
    >
      {UI_LANGUAGES.map((lang) => {
        const active = i18n.resolvedLanguage === lang;
        return (
          <button
            key={lang}
            type="button"
            aria-pressed={active}
            aria-label={t(`language.${lang}`)}
            lang={lang}
            onClick={() => setLanguage(lang)}
            className={`min-h-11 min-w-11 rounded px-2.5 text-sm font-semibold sm:px-3 ${
              active ? pressed : 'text-white/90 hover:bg-white/10'
            }`}
          >
            <span className="sm:hidden">{t(`language.${lang}Short`)}</span>
            <span className="hidden sm:inline">{t(`language.${lang}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
