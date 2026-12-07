import { useEffect } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { ConnectivityBanner } from './ConnectivityBanner';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PwaStatus } from './PwaStatus';
import { PendingBanner } from './PendingBanner';

/** Frame for every resident screen: identity header, status notices, content, and a fixed 911 strip. */
export function Layout() {
  const { t } = useTranslation();
  // Staff screens (dashboard tables, map) use a laptop's width; resident screens stay
  // phone-width even on a big screen, so nothing is stretched out of reach.
  const { pathname } = useLocation();
  const wide = pathname.startsWith('/staff') && pathname !== '/staff/login';

  // A new screen opens at the top, not wherever the last one was scrolled to (Back keeps the
  // browser's own restore). Only the path counts, so changing a filter doesn't jump the page.
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return (
    <div
      className={`mx-auto flex min-h-dvh flex-col bg-surface ${wide ? 'max-w-6xl' : 'max-w-xl'}`}
    >
      <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <img src="/logo.svg" alt="" className="size-9 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate text-base leading-tight font-bold">{t('app.name')}</h1>
            <p className="truncate text-sm text-white/75">{t('app.subtitle')}</p>
          </div>
        </div>
        <LanguageSwitcher />
      </header>

      <ConnectivityBanner />
      <PendingBanner />
      <PwaStatus />

      <main className="flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-white px-4 py-3">
        <a
          href="tel:911"
          aria-label={t('emergency.callAria')}
          className="flex min-h-16 items-center gap-3 rounded-lg border-2 border-help px-4 text-help hover:bg-red-50"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-help text-white">
            <Phone aria-hidden="true" className="size-5" strokeWidth={2.25} />
          </span>
          <span className="flex flex-1 flex-col leading-tight">
            <span className="text-xs font-semibold uppercase">{t('emergency.hotlineLabel')}</span>
            <span className="text-2xl font-bold">911</span>
          </span>
          <span className="text-base font-bold">{t('emergency.call')}</span>
        </a>
      </footer>
    </div>
  );
}
