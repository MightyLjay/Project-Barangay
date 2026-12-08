import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Centers } from './pages/Centers';
import { Hotlines } from './pages/Hotlines';
import { Safe } from './pages/Safe';
import { Setup } from './pages/Setup';
import { MyInfo } from './pages/MyInfo';
import { Privacy } from './pages/Privacy';
import { RequestHelp } from './pages/RequestHelp';
import { HelpStatus } from './pages/HelpStatus';
import { About } from './pages/About';
import { lazyScreen } from './components/LazyScreen';

// Responder screens are a separate download: residents' phones never fetch them. If it can't load
// (no signal, or an app update replaced the files), say why and offer to try again.
const StaffApp = lazyScreen(() => import('./staff/StaffApp'));

// The public demo's portfolio page (lib/showcase.ts). Also a separate download, never precached.
// The test is written out here, not imported, so any other build can drop the page's files.
const Showcase =
  import.meta.env.VITE_SHOWCASE === 'true' ? lazyScreen(() => import('./showcase/Showcase')) : null;

export function App() {
  return (
    <Routes>
      {Showcase && <Route index element={<Showcase />} />}
      <Route element={<Layout />}>
        {Showcase ? <Route path="home" element={<Home />} /> : <Route index element={<Home />} />}
        <Route path="help" element={<RequestHelp />} />
        <Route path="help/:id" element={<HelpStatus />} />
        <Route path="safe" element={<Safe />} />
        <Route path="setup" element={<Setup />} />
        <Route path="me" element={<MyInfo />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="centers" element={<Centers />} />
        <Route path="hotlines" element={<Hotlines />} />
        <Route path="about" element={<About />} />
        <Route path="staff/*" element={<StaffApp />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
