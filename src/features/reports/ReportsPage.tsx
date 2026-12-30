import type { SitesPage, Filters } from '../../services/types';
import { ArrowRight, Globe2 } from 'lucide-react';
import { useReports } from './useReports';
import { ReportToolbar } from './ReportToolbar';
import { HistoryFilters } from './HistoryFilters';
import { Metrics } from './Metrics';
import { Records } from './Records';
import { TrendPanel } from './TrendPanel';
import { Breakdown } from './Breakdown';

function EmptyWebsites() {
  return (
    <div className="panel onboarding">
      <Globe2 />
      <h2>เริ่มนับผู้เข้าชมเว็บไซต์</h2>
      <p>เพิ่มเว็บไซต์ แล้วนำโค้ดตัวนับไปวางในหน้า HTML ที่ต้องการเก็บสถิติ</p>
      <a href="#sites" className="btn primary">
        จัดการเว็บไซต์ <ArrowRight />
      </a>
    </div>
  );
}

export function ReportsPage({
  overview,
  meta,
  reloadSites,
  filters,
  setFilters,
}: {
  overview: boolean;
  meta: SitesPage;
  reloadSites: () => void;
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
}) {
  const hasSites = meta.total > 0;
  const { data, error, loading, exporting, download, refresh, changePage } = useReports({
    overview,
    filters,
    hasSites,
  });

  function changeFilter(changes: Partial<Filters>) {
    setFilters((previous) => ({ ...previous, ...changes }));
    changePage();
  }
  function showHistory(field: string, value: string) {
    changeFilter({
      device: '',
      browser: '',
      ...(field === 'day' ? { from: value, to: value } : { [field]: value }),
    });
    window.location.hash = 'history';
  }

  return (
    <>
      {error && (
        <div className="alert" role="alert">
          {error}{' '}
          <button className="link" onClick={refresh}>
            ลองอีกครั้ง
          </button>
        </div>
      )}
      <ReportToolbar
        overview={overview}
        meta={meta}
        site={filters.site}
        siteName={filters.siteName}
        from={filters.from}
        to={filters.to}
        busy={loading}
        updated={data?.updated}
        onRefresh={() => {
          reloadSites();
          refresh();
        }}
        changeSite={(site, siteName) => changeFilter({ site, siteName })}
        updateRange={(from, to) => changeFilter({ from, to })}
        download={download}
        exporting={exporting}
      />
      {!hasSites && <EmptyWebsites />}
      {hasSites && !data && loading && <p className="empty">กำลังโหลดรายงาน…</p>}
      {data && (
        <>
          {overview && data.report && (
            <>
              <Metrics report={data.report} />
              <div className="charts">
                <TrendPanel
                  daily={data.report.daily}
                  onDay={(value) => showHistory('day', value)}
                />
                <Breakdown report={data.report} onDetail={showHistory} />
              </div>
            </>
          )}
          <Records
            history={data.history}
            overview={overview}
            onPage={(page) => {
              changePage(page);
            }}
          >
            <HistoryFilters
              device={filters.device}
              browser={filters.browser}
              onFilter={changeFilter}
            />
          </Records>
        </>
      )}
    </>
  );
}
