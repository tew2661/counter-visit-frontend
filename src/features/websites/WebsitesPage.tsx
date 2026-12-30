import { useCallback } from 'react';
import type { Site, SitesPage } from '../../services/types';
import { Search } from '../../components/Search';
import { Pager } from '../../components/Pager';
import { VirtualRows } from '../../components/VirtualRows';
import { useSearch } from '../../hooks/useSearch';
import { websitesService } from '../../services/websites.service';
import { useRead } from '../../hooks/useRead';
import { useState } from 'react';
import { ChartColumn, CodeXml, ExternalLink, Globe, Plus } from 'lucide-react';
import InstallCodeDialog from './InstallCodeDialog';
import NewSiteDialog from './NewSiteDialog';

const thaiDate = new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
  timeZone: 'Asia/Bangkok',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export default function WebsitesPage({
  onView,
  onUpdate,
}: {
  onView: (site: Site) => void;
  onUpdate: (page: SitesPage) => void;
}) {
  const search = useSearch();
  const [paging, setPaging] = useState({ page: 1, size: 30, query: '' });
  const page = paging.query === search.query ? paging.page : 1;
  const [revision, setRevision] = useState(0);

  const load = useCallback(
    async (signal: AbortSignal) => {
      const result = await websitesService.list({
        page,
        size: paging.size,
        search: search.query,
        signal,
      });
      if (!signal.aborted && !search.query) onUpdate(result);
      return result;
    },
    [page, paging.size, search.query, onUpdate],
  );
  const { loading: busy, error, data } = useRead(search.query, load, true, revision);
  const reload = () => setRevision((i) => i + 1);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Site | null>(null);

  return (
    <section className="ws-page">
      <div className="ws-heading">
        <div>
          <h1>จัดการเว็บไซต์</h1>
          <p>{data?.total.toLocaleString('th-TH') ?? '—'} เว็บไซต์ · เวลาไทย (UTC+7)</p>
        </div>
        <button className="btn primary" onClick={() => setAdding(true)}>
          <Plus />
          เพิ่มเว็บไซต์
        </button>
      </div>
      <div className="mt-3 max-w-sm">
        <Search search={search} label="ค้นหาชื่อหรือที่อยู่เว็บไซต์" />
      </div>
      {error && (
        <div className="alert" role="alert">
          {error}{' '}
          <button className="link" onClick={reload}>
            ลองอีกครั้ง
          </button>
        </div>
      )}
      {busy && (
        <span role="status" className="sr-only">
          กำลังโหลดเว็บไซต์
        </span>
      )}
      {data && data.sites.length ? (
        <div className="panel ws-list">
          <div className="ws-grid ws-columns" aria-hidden="true">
            <span>เว็บไซต์</span>
            <span>ยอดเข้าชมสะสม</span>
            <span>เข้าชมล่าสุด</span>
            <span>จัดการ</span>
          </div>
          <VirtualRows
            key={data.page + '-' + data.size + '-' + search.query}
            rows={data.sites} fitted
            id={(s) => s.id}
            logicalCount={data.total}
            start={(data.page - 1) * data.size}
            estimate={95}
            render={(site) => (
              <article key={site.id} className="ws-grid ws-row" aria-label={site.name}>
                <div className="ws-site">
                  <span className="ws-icon">
                    <Globe />
                  </span>
                  <div>
                    <h2>{site.name}</h2>
                    {site.pathPrefix && site.pathPrefix !== '/' ? (
                      <a
                        className="link"
                        href={site.origin + site.pathPrefix.replace(/\/$/, '') + '/'}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {site.origin + site.pathPrefix.replace(/\/$/, '') + '/'} <ExternalLink />
                      </a>
                    ) : (
                      <p>{site.origin}</p>
                    )}
                  </div>
                </div>
                <div className="ws-total">
                  <span className="ws-label">ยอดเข้าชมสะสม</span>
                  {site.totalVisits.toLocaleString('th-TH')}
                </div>
                <div className="ws-time">
                  <span className="ws-label">เข้าชมล่าสุด</span>
                  {site.lastVisit == null ? (
                    'ยังไม่มีการเข้าชม'
                  ) : (
                    <time dateTime={new Date(site.lastVisit).toISOString()}>
                      {thaiDate.format(site.lastVisit)}
                    </time>
                  )}
                </div>
                <div className="ws-actions">
                  <button className="btn" onClick={() => setSelected(site)}>
                    <CodeXml />
                    โค้ดติดตั้ง
                  </button>
                  <button className="btn ws-report" onClick={() => onView(site)}>
                    <ChartColumn />
                    ดูรายงาน
                  </button>
                </div>
              </article>
            )}
          />
          <Pager info={data} onPage={(next) => setPaging({ ...next, query: search.query })} />
        </div>
      ) : (
        !busy &&
        !error && (
          <div className="panel ws-empty">
            <span className="ws-icon">
              <Globe />
            </span>
            <h2>{search.query ? 'ไม่พบเว็บไซต์ที่ค้นหา' : 'ยังไม่มีเว็บไซต์'}</h2>
            {!search.query && <p>เพิ่มเว็บไซต์แรกเพื่อรับโค้ดติดตั้งตัวนับผู้เข้าชม</p>}
          </div>
        )
      )}
      {adding && (
        <NewSiteDialog
          onClose={() => setAdding(false)}
          onCreated={(site) => {
            setAdding(false);
            search.setDraft('');
            setPaging((p) => ({ ...p, page: 1, query: '' }));
            reload();
            setSelected(site);
          }}
        />
      )}
      {selected && (
        <InstallCodeDialog
          site={selected}
          origin={import.meta.env.VITE_PUBLIC_ORIGIN}
          demo={false}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
