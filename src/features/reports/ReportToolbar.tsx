import type { SitesPage } from '../../services/types';
interface Props {
  overview: boolean;
  meta: SitesPage;
  site: string;
  siteName: string;
  from: string;
  to: string;
  busy: boolean;
  updated?: number;
  onRefresh: () => void;
  changeSite: (id: string, label: string) => void;
  updateRange: (from: string, to: string) => void;
  download: () => void;
  exporting: boolean;
}
import { RotateCw, Globe2, CalendarDays, Download } from 'lucide-react';
import { Picker } from '../../components/Picker';
import { DateBox } from '../../components/DateBox';
import { Popup } from '../../components/Popup';
import { shortDay, clock } from '../../utils/format';

export function ReportToolbar({
  overview,
  meta,
  site,
  siteName,
  from,
  to,
  busy,
  updated,
  onRefresh,
  changeSite,
  updateRange,
  download,
  exporting,
}: Props) {
  const label =
    !from && !to
      ? '14 วันล่าสุด'
      : !from
        ? 'ถึง ' + shortDay(to, true)
        : !to
          ? 'ตั้งแต่ ' + shortDay(from, true)
          : from === to
            ? shortDay(to, true)
            : (from.slice(0, 7) === to.slice(0, 7)
                ? +from.slice(-2)
                : shortDay(from, from.slice(0, 4) !== to.slice(0, 4))) +
              ' – ' +
              shortDay(to, true);
  return (
    <div className="topline">
      <div className="title">
        <h1>{overview ? 'ภาพรวมการเข้าชม' : 'ประวัติการเข้าชม'}</h1>
        <div className="sync" role="status">
          <i />
          {busy ? 'กำลังอัปเดต…' : updated ? 'อัปเดตล่าสุด ' + clock(updated) + ' น.' : 'รอข้อมูล'}
          <button title="รีเฟรชข้อมูล" aria-label="รีเฟรชข้อมูล" disabled={busy} onClick={onRefresh}>
            <RotateCw />
          </button>
        </div>
      </div>
      <div className="filters">
        <Picker
          Icon={Globe2}
          extra="sitepick"
          label="เว็บไซต์"
          value={site}
          onChange={changeSite}
          options={[['', 'ทุกเว็บไซต์']]}
          remoteSites
          selectedName={siteName}
        />
        <Popup
          extra="datepick"
          label={'ช่วงวันที่ ' + label}
          content={
            <>
              <CalendarDays />
              {label}
            </>
          }
        >
          {(close) => (
            <DateBox from={from} to={to} today={meta.today} onChange={updateRange} close={close} />
          )}
        </Popup>
        <button className="btn primary export" onClick={download} disabled={exporting}>
          <Download />
          {exporting ? 'กำลังส่งออก…' : 'ส่งออก CSV'}
        </button>
      </div>
    </div>
  );
}
