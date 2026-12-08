import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { UI_LANGUAGES, type UiLanguage } from '@barangay/shared';
import en from './en.json';
import tl from './tl.json';

// Makes translation keys type-checked: t('home.imSafe') compiles, t('home.imSave') doesn't.
// en.json is the source of truth; every other language file must have the same keys.
// staff.en.json holds the responder/admin screens' text; it is loaded with those screens
// (see staff/i18n.ts), so it is only a type here — not part of the residents' download.
type StaffStrings = typeof import('./staff.en.json');
// The public demo's portfolio page has its own namespace, `showcase` (showcase/i18n.ts); no other
// build loads it, and keeping its keys apart keeps the app's own key types small.
type ShowcaseStrings = (typeof import('./showcase.en.json'))['showcase'];
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en & StaffStrings; showcase: ShowcaseStrings };
  }
}
tl satisfies typeof en;

const STORAGE_KEY = 'lang';

function isUiLanguage(value: unknown): value is UiLanguage {
  return typeof value === 'string' && (UI_LANGUAGES as readonly string[]).includes(value);
}

function initialLanguage(): UiLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isUiLanguage(saved)) return saved;
  } catch {
    // Storage can be blocked (private mode, full disk) — fall back to the phone's language.
  }
  // Phones set to Filipino report "fil-PH" or "tl".
  const phoneLanguage = navigator.language.toLowerCase();
  return phoneLanguage.startsWith('fil') || phoneLanguage.startsWith('tl') ? 'tl' : 'en';
}

export function setLanguage(lang: UiLanguage) {
  void i18n.changeLanguage(lang);
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Not fatal: the choice just won't be remembered next time.
  }
}

// Keep <html lang> correct so screen readers pronounce Tagalog as Tagalog.
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, tl: { translation: tl } },
  lng: initialLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes output
});

export default i18n;
