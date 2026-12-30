import type { Report } from '../../services/types';
import { useState } from 'react';
import { Globe2 } from 'lucide-react';
import { deviceIcons } from '../../components/deviceIcons';
import { number } from '../../utils/format';
import { ringSegments } from './chartUtils';

export function Breakdown({
  report,
  onDetail,
}: {
  report: Report;
  onDetail: (field: string, value: string) => void;
}) {
  const [devices, setDevices] = useState(true);
  const rows = devices ? report.devices : report.browsers;
  const total = report.summary.totalVisits;
  const [focus, setFocus] = useState<number | null>(null);
  const current = rows[focus ?? -1];
  const segments = ringSegments(rows, total);
  return (
    <section className="panel breakdown">
      <div className="panel-header">
        <h2>สัดส่วนการเข้าชม</h2>
        <div className="segment">
          <button
            aria-pressed={devices}
            onClick={() => {
              setDevices(true);
              setFocus(null);
            }}
          >
            อุปกรณ์
          </button>
          <button
            aria-pressed={!devices}
            onClick={() => {
              setDevices(false);
              setFocus(null);
            }}
          >
            เบราว์เซอร์
          </button>
        </div>
      </div>
      {!total ? (
        <p className="empty">ยังไม่มีการเข้าชมในช่วงนี้</p>
      ) : (
        <>
          <div className="share-ring">
            <svg viewBox="0 0 140 140" aria-hidden>
              {segments.map(({ name, color, dashArray, offset }, i) => {
                return (
                  <circle
                    key={name}
                    r="57"
                    cy="70"
                    cx="70"
                    fill="none"
                    stroke={color}
                    transform="rotate(-90 70 70)"
                    strokeWidth={focus === i ? 23 : 20}
                    pathLength="100"
                    strokeDasharray={dashArray}
                    strokeDashoffset={offset}
                    onMouseEnter={() => setFocus(i)}
                    onMouseLeave={() => setFocus(null)}
                  />
                );
              })}
            </svg>
            <div>
              <b>{number(current?.count ?? total)}</b>
              <span>{current?.name || 'ครั้งเข้าชม'}</span>
            </div>
          </div>
          <div className="shares">
            {segments.map(({ name, count, color, share }, i) => {
              const Icon = devices ? deviceIcons[name] || Globe2 : Globe2;
              return (
                <button
                  key={name}
                  onMouseEnter={() => setFocus(i)}
                  onMouseLeave={() => setFocus(null)}
                  title={'ดูประวัติ ' + name}
                  onClick={() => onDetail(devices ? 'device' : 'browser', name)}
                >
                  <i style={{ background: color }} />
                  <Icon />
                  <span>{name}</span>
                  <b>{number(count)}</b>
                  <small>{share}</small>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
