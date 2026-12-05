import { Route, Routes } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { NotReady } from './pages/NotReady';
import { Centers } from './pages/Centers';
import { Hotlines } from './pages/Hotlines';

export function App() {
  const { t } = useTranslation();

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        {/* Placeholders — each is replaced by a real screen in its build step (docs/PROGRESS.md). */}
        <Route path="help" element={<NotReady title={t('home.requestHelp')} />} />
        <Route path="safe" element={<NotReady title={t('home.imSafe')} />} />
        <Route path="centers" element={<Centers />} />
        <Route path="hotlines" element={<Hotlines />} />
        <Route path="*" element={<NotReady title={t('app.name')} />} />
      </Route>
    </Routes>
  );
}
