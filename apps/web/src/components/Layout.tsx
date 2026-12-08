import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LifeBuoy, Phone } from 'lucide-react';
import { ConnectivityBanner } from './ConnectivityBanner';
import { DemoBanner } from './DemoBanner';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PwaStatus } from './PwaStatus';
import { PendingBanner } from './PendingBanner';
import { SiteFooter } from './SiteFooter';
import { HOME_PATH } from '../lib/showcase';

// The resident site's main menu, shown on laptop-sized screens. On phones, Home is the menu.
const NAV = [
  { to: HOME_PATH, label: 'nav.home', end: true },
  { to: '/help', label: 'home.requestHelp', help: true },
  { to: '/safe', label: 'home.imSafe' },
  { to: '/centers', label: 'home.evacuationCenters' },
  { to: '/hotlines', label: 'home.hotlines' },
  { to: '/me', label: 'nav.myInfo' },
] as const;

/** Underlined tabs in the bulletin's condensed face; Request Help keeps its red (DESIGN §9). */
function navLinkClass(active: boolean, help: boolean): string {
  const base =
    'type-heading flex min-h-14 items-center gap-2 border-b-[3px] px-2.5 pt-[3px] text-lg tracking-[0.03em] transition-colors duration-150 ease-out xl:px-3';
  if (help)
    return `${base} text-help ${active ? 'border-help' : 'border-transparent hover:border-help/40'}`;
  return `${base} ${active ? 'border-ink text-ink' : 'border-transparent text-muted hover:border-line hover:text-ink'}`;
}

// Forms and the notice read best in about two-thirds of a wide screen (a line of 18 px text
// stays under ~90 characters); lists, the home screen and staff screens use the full width.
const FORM_ROUTE = /^\/(help|safe|setup|me|privacy)(\/|$)/;

/**
 * Frame for every screen: ink masthead, status notices, content, footer, and 911 always in
 * reach (a fixed strip on phones and tablets, a button in the masthead on laptops).
 */
export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const staff = pathname.startsWith('/staff');
  // Staff screens (dashboard tables, map) use a laptop's width at every size. Resident screens
  // are one phone-width column until the screen is laptop-sized, so nothing is out of reach.
  const width = staff
    ? pathname === '/staff/login'
      ? 'max-w-xl'
      : 'max-w-6xl'
    : 'max-w-xl lg:max-w-6xl';
  // The masthead always spans the site's full width, even above the narrow sign-in form.
  const frame = staff ? 'max-w-6xl' : width;
  const content = !staff && FORM_ROUTE.test(pathname) ? 'lg:max-w-3xl' : '';

  // A new screen opens at the top, not wherever the last one was scrolled to (Back keeps the
  // browser's own restore). Only the path counts, so changing a filter doesn't jump the page.
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
    // eslint-disable-next-line react/exhaustive-effect-dependencies -- the path is the trigger
  }, [pathname, navigationType]);

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <DemoBanner width={frame} />
      <header className="on-ink bg-ink text-white">
        <div
          className={`mx-auto flex w-full items-center justify-between gap-3 px-4 py-3 lg:px-8 ${frame}`}
        >
          <Link
            to={staff ? '/staff' : HOME_PATH}
            className="flex min-w-0 items-center gap-3 rounded-sm py-1"
          >
            <img src="/logo.svg" alt="" className="size-9 shrink-0 lg:size-10" />
            <div className="min-w-0">
              <h1 className="type-heading truncate text-base tracking-[0.03em] min-[400px]:text-xl lg:text-2xl">
                {t('app.name')}
              </h1>
              <p className="truncate text-sm text-ink-soft">{t('app.subtitle')}</p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-3">
            <LanguageSwitcher />
            <a
              href="tel:911"
              aria-label={t('emergency.callAria')}
              className="hidden min-h-11 items-center gap-2 rounded-md bg-help px-4 text-base font-bold text-white ring-1 ring-white/25 transition-colors duration-150 ease-out hover:bg-help-dark lg:flex"
            >
              <Phone aria-hidden="true" className="size-5" strokeWidth={2.25} />
              <span className="tabular-nums">911</span>
              <span className="font-semibold text-white/90">{t('emergency.call')}</span>
            </a>
          </div>
        </div>
      </header>

      {!staff && (
        <nav aria-label={t('nav.main')} className="hidden border-b border-line bg-white lg:block">
          <ul className={`mx-auto flex w-full gap-1 px-5 ${width}`}>
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={'end' in item}
                  className={({ isActive }) => navLinkClass(isActive, 'help' in item)}
                >
                  {'help' in item && <LifeBuoy aria-hidden="true" className="size-5" />}
                  {t(item.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div
        className={`mx-auto flex w-full flex-col empty:hidden lg:gap-2 lg:px-8 lg:pt-6 ${width}`}
      >
        <ConnectivityBanner />
        <PendingBanner />
        <PwaStatus />
      </div>

      <main className={`mx-auto w-full flex-1 px-4 py-6 lg:px-8 lg:pt-8 lg:pb-14 ${width}`}>
        <div className={content}>
          <Outlet />
        </div>
      </main>

      {!staff && <SiteFooter />}

      {/* Phones and tablets: 911 stays on screen while scrolling. Laptops have it in the masthead. */}
      <div className="sticky bottom-0 border-t border-line bg-white lg:hidden">
        <div className={`mx-auto w-full px-4 py-3 ${width}`}>
          <a
            href="tel:911"
            aria-label={t('emergency.callAria')}
            className="flex min-h-16 items-center gap-3 rounded-md border-2 border-help px-4 text-help hover:bg-red-50"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-help text-white">
              <Phone aria-hidden="true" className="size-5" strokeWidth={2.25} />
            </span>
            <span className="flex flex-1 flex-col leading-tight">
              <span className="type-label">{t('emergency.hotlineLabel')}</span>
              <span className="type-heading text-3xl tabular-nums">911</span>
            </span>
            <span className="text-base font-bold">{t('emergency.call')}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
