import { Navigate, Outlet, Route, Routes } from 'react-router';
import { StaffLogin } from './StaffLogin';
import { StaffRequests } from './StaffRequests';
import { StaffRequestDetail } from './StaffRequestDetail';
import { StaffNewRequest } from './StaffNewRequest';
import { useStaffSession } from './hooks';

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
      </Route>
    </Routes>
  );
}

function RequireStaff() {
  const { loaded, session } = useStaffSession();
  if (!loaded) return null;
  if (!session) return <Navigate to="/staff/login" replace />;
  return <Outlet />;
}
