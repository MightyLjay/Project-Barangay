import i18n from '../i18n';
import en from '../i18n/showcase.en.json';
import tl from '../i18n/showcase.tl.json';

// The portfolio page's text ships with the page itself (like the staff screens' text), so the
// resident app never downloads it. Its own namespace: components read it with
// useTranslation('showcase'), and the app's shared strings (app name, languages) stay in reach.
tl satisfies typeof en;
i18n.addResourceBundle('en', 'showcase', en.showcase, true, false);
i18n.addResourceBundle('tl', 'showcase', tl.showcase, true, false);
