import type { SitesPage } from '../services/types';
import { apiUrl } from '../core/http';
import {
  LayoutDashboard,
  History,
  Globe2,
  FlaskConical,
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  CodeXml,
  LogOut,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { Popup } from '../components/Popup';

const tabs = [
  ['overview', 'ภาพรวม', LayoutDashboard],
  ['history', 'ประวัติการเข้าชม', History],
  ['sites', 'จัดการเว็บไซต์', Globe2],
] as const;
export function Header({
  tab,
  meta,
  onLogout,
}: {
  tab: string;
  meta: SitesPage;
  onLogout: () => void;
}) {
  return (
    <header>
      <div className="shell bar">
        <Brand />
        <nav aria-label="เมนูหลัก">
          {tabs.map(([id, label, Icon]) => (
            <a key={id} href={'#' + id} aria-current={tab === id ? 'page' : undefined}>
              <Icon />
              {label}
            </a>
          ))}
        </nav>
        <div className="account">
          {meta.demo && (
            <a
              className="badge"
              href="/web1/"
              target="_blank"
              rel="noreferrer"
              title="เปิดหน้าทดลองนับ"
            >
              <FlaskConical />
              ข้อมูลตัวอย่าง
              <ArrowUpRight />
            </a>
          )}
          <Popup
            label="เมนูผู้ดูแลระบบ"
            extra="user"
            content={
              <>
                <span className="avatar">AD</span>
                <span>ผู้ดูแลระบบ</span>
              </>
            }
          >
            {(close) => (
              <>
                <a
                  href={apiUrl + '/docs'}
                  target="_blank"
                  className="option"
                  rel="noreferrer"
                  onClick={close}
                >
                  <BookOpen />
                  Swagger API
                  <ExternalLink />
                </a>
                <a className="option" href="#sites" onClick={close}>
                  <CodeXml />
                  โค้ดติดตั้ง
                </a>
                {
                  <button className="option" onClick={onLogout}>
                    <LogOut />
                    ออกจากระบบ
                  </button>
                }
              </>
            )}
          </Popup>
        </div>
      </div>
    </header>
  );
}
