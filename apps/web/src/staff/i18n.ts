import i18n from '../i18n';
import en from '../i18n/staff.en.json';
import tl from '../i18n/staff.tl.json';

// The staff screens' text ships with the staff screens instead of in every resident's download
// (about 7 KB gzipped). Merged into the same namespace, so keys read like any other: t('staff.x').
tl satisfies typeof en;
i18n.addResourceBundle('en', 'translation', en, true, false);
i18n.addResourceBundle('tl', 'translation', tl, true, false);
