import './i18n'; // first: registers the staff screens' text
import { lazy, Suspense, type ComponentType } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Building2, LayoutDashboard, ListChecks, Megaphone, Settings, WifiOff } from 'lucide-react';
import { Alert } from '../components/Alert';
import { StaffLogin } from './StaffLogin';
import { StaffRequests } from './StaffRequests';
import { StaffRequestDetail } from './StaffRequestDetail';
import { StaffNewRequest } from './StaffNewRequest';
import { useStaffSession } from './hooks';

/**
 * Screens that only work online (dashboard, centers, management) are separate downloads, so a
 * responder's phone fetches the request screens first. If one can't load without signal, say so.
 */
function onlineScreen(load: () => Promise<{ default: ComponentType }>) {
  const Screen = lazy(() => load().catch(() => ({ default: ScreenUnavailable })));
  return function OnlineScreen() {
    return (
      <Suspense fallback={null}>
        <Screen />
      </Suspense>
    );
  };
}

function ScreenUnavailable() {
  const { t } = useTranslation();
  return (
    <Alert tone="warning" icon={WifiOff}>
      {t('staff.needsInternet')}
    </Alert>
  );
}

const StaffDashboard = onlineScreen(() => import('./dashboard/StaffDashboard'));
const StaffCenters = onlineScreen(() => import('./centers/StaffCenters'));
const StaffCenterEdit = onlineScreen(() => import('./centers/StaffCenterEdit'));
const ManageHome = onlineScreen(() => import('./manage/ManageHome'));
const ManageIncident = onlineScreen(() => import('./manage/ManageIncident'));
const ManageBarangays = onlineScreen(() => import('./manage/ManageBarangays'));
const ManageHotlines = onlineScreen(() => import('./manage/ManageHotlines'));
const ManageUsers = onlineScreen(() => import('./manage/ManageUsers'));
const ManageOrganization = onlineScreen(() => import('./manage/ManageOrganization'));
const ManageAudit = onlineScreen(() => import('./manage/ManageAudit'));
const ManageTexts = onlineScreen(() => import('./manage/ManageTexts'));
const StaffTexts = onlineScreen(() => import('./texts/StaffTexts'));
const StaffAlerts = onlineScreen(() => import('./alerts/StaffAlerts'));

/**
 * The responder area, loaded only when someone opens /staff — residents never download it.
 * A responder whose session expired can still read the list saved on the phone; their updates
 * wait in the outbox until they sign in again.
 */
export default function StaffApp() {
  return (
    <Routes>
      <Route path="login" element={<StaffLogin />} />
      <Route element={<RequireStaff />}>
        <Route index element={<StaffRequests />} />
        <Route path="requests/:id" element={<StaffRequestDetail />} />
        <Route path="new" element={<StaffNewRequest />} />
        <Route path="dashboard" element={<StaffDashboard />} />
        <Route path="centers" element={<StaffCenters />} />
        <Route path="centers/new" element={<StaffCenterEdit />} />
        <Route path="centers/:id" element={<StaffCenterEdit />} />
        <Route path="texts" element={<StaffTexts />} />
        <Route path="alerts" element={<StaffAlerts />} />
        <Route element={<RequireAdmin />}>
          <Route path="manage" element={<ManageHome />} />
          <Route path="manage/incident" element={<ManageIncident />} />
          <Route path="manage/barangays" element={<ManageBarangays />} />
          <Route path="manage/hotlines" element={<ManageHotlines />} />
          <Route path="manage/users" element={<ManageUsers />} />
          <Route path="manage/organization" element={<ManageOrganization />} />
          <Route path="manage/audit" element={<ManageAudit />} />
          <Route path="manage/texts" element={<ManageTexts />} />
        </Route>
      </Route>
    </Routes>
  );
}

function RequireStaff() {
  const { loaded, session } = useStaffSession();
  const { pathname } = useLocation();
  if (!loaded) return null;
  if (!session) return <Navigate to="/staff/login" replace />;
  // The request screens are read on phones: keep them one readable column on a laptop too.
  const requestScreen =
    pathname === '/staff' || pathname === '/staff/new' || pathname.startsWith('/staff/requests');
  return (
    <div className="flex flex-col gap-5">
      <StaffNav isAdmin={session.user.role === 'admin'} requestScreen={requestScreen} />
      <div className={requestScreen ? 'mx-auto w-full max-w-2xl' : 'w-full'}>
        <Outlet />
      </div>
    </div>
  );
}

function RequireAdmin() {
  const { loaded, session } = useStaffSession();
  // Wait for the saved session to be read, or a reload would bounce an admin to the list.
  if (!loaded) return null;
  if (session?.user.role !== 'admin') return <Navigate to="/staff" replace />;
  return <Outlet />;
}

function StaffNav({ isAdmin, requestScreen }: { isAdmin: boolean; requestScreen: boolean }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const items = [
    { to: '/staff', icon: ListChecks, label: t('staff.nav.requests'), active: requestScreen },
    { to: '/staff/dashboard', icon: LayoutDashboard, label: t('staff.nav.dashboard') },
    { to: '/staff/centers', icon: Building2, label: t('staff.nav.centers') },
    { to: '/staff/alerts', icon: Megaphone, label: t('staff.nav.alerts') },
    ...(isAdmin ? [{ to: '/staff/manage', icon: Settings, label: t('staff.nav.manage') }] : []),
  ].map((item) => ({ ...item, active: item.active ?? pathname.startsWith(item.to) }));
  return (
    <nav
      aria-label={t('staff.nav.label')}
      className="-mx-4 -mt-6 border-b border-line bg-white px-2"
    >
      <ul className="flex">
        {items.map(({ to, icon: Icon, label, active }) => (
          <li key={to} className="flex-1 sm:flex-none">
            <Link
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-b-4 px-2 text-center text-sm leading-tight font-semibold sm:flex-row sm:gap-2 sm:px-3 sm:text-base ${
                active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
