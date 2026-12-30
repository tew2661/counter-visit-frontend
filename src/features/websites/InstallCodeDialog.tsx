import { apiUrl } from '../../core/http';
import type { Site } from '../../services/types';
import { useRef, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import SiteDialog from './SiteDialog';

function buildInstallCode(origin: string, siteId: string, metric: string) {
  return `<span id="visit-count">—</span>
<script defer src="${origin}/api/counter.js"
  data-site="${siteId}"
  data-target="#visit-count"
  data-metric="${metric}"></script>`;
}

export default function InstallCodeDialog({
  site,
  origin,
  onClose,
  demo,
}: {
  site: Site;
  origin: string;
  onClose: () => void;
  demo: boolean;
}) {
  const [metric, setMetric] = useState('totalVisits');
  const [copyState, setCopyState] = useState('');
  const codeBox = useRef<HTMLTextAreaElement>(null);
  const code = buildInstallCode(new URL(apiUrl).origin, site.id, metric);

  const scoped = site.pathPrefix && site.pathPrefix !== '/';
  const pageUrl = scoped
    ? site.pathPrefix.replace(/\/$/, '') + '/'
    : '/api/example.html?site=' + encodeURIComponent(site.id);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState('done');
    } catch {
      codeBox.current?.select();
      setCopyState('manual');
    }
  }

  return (
    <SiteDialog title="โค้ดติดตั้ง" onClose={onClose}>
      <p className="ws-instruction">
        วางโค้ดนี้ใน HTML ตรงตำแหน่งที่ต้องการแสดงตัวนับบน{' '}
        <strong>
          {site.origin}
          {scoped ? site.pathPrefix.replace(/\/$/, '') + '/' : ''}
        </strong>{' '}
        ทุกหน้าที่ต้องการนับ
      </p>
      <fieldset className="ws-options" onChange={() => setCopyState('')}>
        <legend>ยอดสะสมที่ต้องการแสดง</legend>
        <label>
          <input
            type="radio"
            name="metric"
            checked={metric === 'totalVisits'}
            onChange={() => setMetric('totalVisits')}
          />
          จำนวนครั้งเข้าชม
        </label>
        <label>
          <input
            type="radio"
            name="metric"
            checked={metric === 'uniqueVisitors'}
            onChange={() => setMetric('uniqueVisitors')}
          />
          ผู้เข้าชมไม่ซ้ำ
        </label>
      </fieldset>
      <textarea
        className="ws-code"
        ref={codeBox}
        readOnly
        spellCheck={false}
        rows={6}
        aria-label="โค้ด HTML สำหรับติดตั้ง"
        value={code}
        onFocus={(event) => event.target.select()}
      />
      {demo && <p>โค้ดนี้ใช้กับเซิร์ฟเวอร์สาธิตในเครื่อง</p>}
      {copyState === 'manual' && (
        <p className="ws-error" role="alert">
          เบราว์เซอร์ไม่อนุญาตให้คัดลอกอัตโนมัติ โปรดคัดลอกข้อความที่เลือกไว้
        </p>
      )}
      <div className="ws-actions">
        {scoped && site.origin === origin && (
          <a className="btn" href={pageUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink />
            เปิดตัวอย่าง
          </a>
        )}
        <button className="btn primary" type="button" onClick={copy} aria-live="polite">
          {copyState === 'done' ? (
            <>
              <Check />
              คัดลอกแล้ว
            </>
          ) : (
            <>
              <Copy />
              คัดลอกโค้ด
            </>
          )}
        </button>
      </div>
    </SiteDialog>
  );
}
