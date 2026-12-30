import type { HistoryPage, Paging } from '../../services/types';
import type { LucideIcon } from 'lucide-react';
import { Pager } from '../../components/Pager';
import { VirtualRows } from '../../components/VirtualRows';
import { ArrowRight, MonitorSmartphone, Globe2, Trees, Sun, Hexagon } from 'lucide-react';
import { number, shortDay, clock } from '../../utils/format';
import { deviceIcons } from '../../components/deviceIcons';

function SiteName({ site }: { site: { id: string; name: string } }) {
  const [Logo, theme] = (
    {
      demo_web1: [Globe2, 'mint'],
      demo_web2: [Globe2, 'amber'],
      demo_web3: [Globe2, 'violet'],
      demo_store: [Trees, 'mint'],
      demo_blog: [Sun, 'amber'],
      demo_studio: [Hexagon, 'violet'],
    } as Record<string, [LucideIcon, string]>
  )[site.id] || [Globe2, ''];
  return (
    <span className="sitename">
      <span className={'logobox ' + theme}>
        <Logo />
      </span>
      <span className="truncate" title={site.name}>{site.name}</span>
    </span>
  );
}

export function Records({
  history,
  overview,
  onPage,
  children,
}: {
  history: HistoryPage;
  overview: boolean;
  onPage: (page: Paging) => void;
  children: React.ReactNode;
}) {
  const { page, total, rows, size } = history;
  return (
    <section className="panel records">
      <div className="panel-header">
        <h2>
          {overview ? (
            'การเข้าชมล่าสุด'
          ) : (
            <>
              รายการเข้าชม <small>{number(total)} รายการ</small>
            </>
          )}
        </h2>
        {overview ? (
          <a href="#history" className="link">
            ดูทั้งหมด <ArrowRight />
          </a>
        ) : (
          children
        )}
      </div>
      {!rows.length ? (
        <div className="empty">ไม่พบรายการในช่วงวันที่และตัวกรองนี้</div>
      ) : (
        <VirtualRows
          key={page + '-' + size}
          rows={rows} fitted={!overview}
          id={(r) => r.id}
          logicalCount={total}
          start={(page - 1) * size}
          headings={['เว็บไซต์', 'วันที่และเวลา', 'IP Address', 'อุปกรณ์', 'เบราว์เซอร์', 'หน้าที่เข้าชม']}
          render={(r) => {
            const Icon = deviceIcons[r.device] || MonitorSmartphone;
            return (
              <>
                <td>
                  <SiteName site={{ id: r.siteId, name: r.siteName }} />
                </td>
                <td>
                  {shortDay(r.visitedAt, true)}
                  <span className="time">{clock(r.visitedAt)}</span>
                </td>
                <td>{r.ip}</td>
                <td>
                  <span className="machine">
                    <Icon />
                    {r.device}
                  </span>
                </td>
                <td>
                  <span className="machine">
                    <i className={'browser ' + r.browser.split(' ')[0]} />
                    {r.browser}
                  </span>
                </td>
                <td>
                  <span className="path" title={r.path}>
                    {r.path}
                  </span>
                </td>
              </>
            );
          }}
        />
      )}
      {!overview && total > 0 && <Pager info={history} onPage={onPage} />}
    </section>
  );
}
