import { Route, Routes } from 'react-router-dom';
import { BRAND } from '../brand/brand.config';
import { t } from './copy';

function Hello() {
  return (
    <main style={{ padding: 24, maxWidth: 560, margin: '0 auto' }}>
      <p style={{ color: 'var(--text-2)', margin: 0 }}>{BRAND.displayName}</p>
      <h1>{t('app.hello.title')}</h1>
      <section className="glass" style={{ padding: 20 }}>
        <p>{t('app.hello.body')}</p>
        <p style={{ color: 'var(--text-2)', fontSize: 14 }}>{t('app.safety.notice')}</p>
      </section>
    </main>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="*" element={<Hello />} />
    </Routes>
  );
}
