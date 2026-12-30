import { useState } from 'react';
import { Clock3, ExternalLink } from 'lucide-react';
import { Header } from './Header';
import { useRoute } from '../hooks/useRoute';
import WebsitesPage from '../features/websites/WebsitesPage';
import { ReportsPage } from '../features/reports/ReportsPage';
import { offset } from '../utils/format';
import type { Site, Filters, SitesPage } from '../services/types';
import { apiUrl, messageOf } from '../core/http';
import { websitesService } from '../services/websites.service';

export function Dashboard({ initial, onLogout }: { initial: SitesPage; onLogout: () => void }) {
  const tab = useRoute();
  const [meta, setMeta] = useState(initial);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<Filters>(() => ({
    site: '',
    siteName: '',
    from: offset(initial.today, -13),
    to: initial.today,
    device: '',
    browser: '',
  }));
  function showSite(site: Site) {
    setFilters((previous) => ({ ...previous, site: site.id, siteName: site.name }));
    window.location.hash = 'overview';
  }
  async function reload() {
    try {
      setError('');
      setMeta(await websitesService.list());
    } catch (e) {
      setError(messageOf(e));
    }
  }
  return (
    <div className={tab === 'overview' ? '' : 'fitted flex flex-col'}>
      <Header tab={tab} meta={meta} onLogout={onLogout} />
      <main className="shell">
        {error && (
          <div role="alert" className="alert">
            {error}{' '}
            <button className="link" onClick={reload}>
              ลองอีกครั้ง
            </button>
          </div>
        )}
        {tab === 'sites' ? (
          <WebsitesPage onView={showSite} onUpdate={setMeta} />
        ) : (
          <ReportsPage
            key={tab}
            overview={tab === 'overview'}
            meta={meta}
            reloadSites={reload}
            filters={filters}
            setFilters={setFilters}
          />
        )}
        <footer>
          <span>
            <Clock3 />
            เวลาไทย (UTC+7)
          </span>
          <a href={apiUrl + '/docs'} rel="noreferrer" target="_blank">
            Swagger API <ExternalLink />
          </a>
        </footer>
      </main>
    </div>
  );
}
