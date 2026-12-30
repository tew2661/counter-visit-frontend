import type { Day } from '../../services/types';
import { VirtualRows } from '../../components/VirtualRows';
interface TrendProps {
  daily: Day[];
  onDay: (date: string) => void;
}
import { useEffect, useRef, useState } from 'react';
import { ChartSpline, Table2 } from 'lucide-react';
import { number, shortDay } from '../../utils/format';
import { blue, teal, plotLayout } from './chartUtils';

function Plot({ data }: { data: Day[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(220, entry.contentRect.width)),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  const {
    height,
    left,
    right,
    bottom,
    top,
    last,
    levels,
    marks,
    x,
    y,
    seriesPath,
    indexAt,
    tooltipLeft,
  } = plotLayout(data, width);
  const point = data[hover ?? -1];
  const pick = (event: React.PointerEvent<HTMLDivElement>) =>
    setHover(indexAt(event.clientX - event.currentTarget.getBoundingClientRect().left));
  return (
    <div
      ref={ref}
      className="plot"
      onPointerMove={pick}
      onPointerDown={pick}
      onPointerLeave={() => setHover(null)}
      onBlur={() => setHover(null)}
      tabIndex={0}
      role="group"
      aria-label="กราฟรายวัน กดลูกศรซ้ายหรือขวาเพื่อดูแต่ละวัน หรือเลือกแสดงเป็นตาราง"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setHover(null);
        if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
          e.preventDefault();
          const step = e.key === 'ArrowRight' ? 1 : -1;
          setHover((i) =>
            i === null ? (step > 0 ? 0 : last) : Math.min(last, Math.max(0, i + step)),
          );
        }
      }}
    >
      <svg width="100%" height={height} aria-hidden>
        {levels.map((n) => (
          <g key={n}>
            <line
              x1={left}
              x2={right}
              y1={y(n)}
              y2={y(n)}
              stroke="#e0e6ef"
              strokeDasharray={n ? '4 5' : undefined}
            />
            <text x={left - 13} y={y(n) + 4} textAnchor="end">
              {number(n)}
            </text>
          </g>
        ))}
        {marks.map((i) => (
          <text key={i} x={x(i)} textAnchor="middle" y={height - 7}>
            {shortDay(data[i].date)}
          </text>
        ))}
        {(
          [
            ['totalVisits', blue],
            ['uniqueVisitors', teal],
          ] as const
        ).map(([key, color]) => {
          const path = seriesPath(key);
          return (
            <g key={key}>
              <defs>
                <linearGradient id={key} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={color}
                    stopOpacity={key === 'totalVisits' ? 0.19 : 0.1}
                  />
                  <stop offset="100%" stopColor={color} stopOpacity=".008" />
                </linearGradient>
              </defs>
              <path d={path + ` L${x(last)},${bottom} L${x(0)},${bottom}Z`} fill={`url(#${key})`} />
              <path
                d={path}
                stroke={color}
                strokeWidth="2.8"
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {data.length <= 16 &&
                data.map((d, i) => (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={y(d[key])}
                    r={last ? 3 : 5}
                    stroke={color}
                    fill="white"
                    strokeWidth="1.9"
                  />
                ))}
            </g>
          );
        })}
        {point && (
          <g>
            <line
              x1={x(hover!)}
              x2={x(hover!)}
              y1={top}
              y2={bottom}
              stroke="#8192ab"
              strokeDasharray="4 4"
            />
            <circle
              r="5"
              cx={x(hover!)}
              cy={y(point.totalVisits)}
              fill={blue}
              stroke="white"
              strokeWidth="2"
            />
            <circle
              r="5"
              cx={x(hover!)}
              cy={y(point.uniqueVisitors)}
              fill={teal}
              stroke="white"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
      {point && (
        <div role="status" className="tip" style={{ left: tooltipLeft(hover!) }}>
          <b>{shortDay(point.date, true)}</b>
          <div>
            ครั้งเข้าชม <b>{number(point.totalVisits)}</b>
          </div>
          <div>
            ผู้เข้าชมไม่ซ้ำ <b>{number(point.uniqueVisitors)}</b>
          </div>
        </div>
      )}
    </div>
  );
}

function DailyTable({ daily, onDay }: TrendProps) {
  return (
    <VirtualRows
      rows={[...daily].reverse()}
      estimate={41}
      className="daily-table"
      id={(d) => d.date}
      headings={['วันที่', 'ครั้งเข้าชม', 'ผู้เข้าชมไม่ซ้ำ', 'ผู้เข้าชมซ้ำ']}
      render={(d) => (
        <>
          <td>
            <button className="link" onClick={() => onDay(d.date)}>
              {shortDay(d.date, true)}
            </button>
          </td>
          <td>{number(d.totalVisits)}</td>
          <td>{number(d.uniqueVisitors)}</td>
          <td>{number(d.returningVisitors)}</td>
        </>
      )}
    />
  );
}
export function TrendPanel({ daily, onDay }: TrendProps) {
  const [table, setTable] = useState(false);
  return (
    <section className="panel trends">
      <div className="panel-header">
        <h2>การเข้าชมรายวัน</h2>
        <div className="segment">
          <button
            aria-pressed={!table}
            onClick={() => setTable(false)}
            title="แสดงกราฟ"
            aria-label="แสดงกราฟ"
          >
            <ChartSpline />
          </button>
          <button
            aria-pressed={table}
            onClick={() => setTable(true)}
            title="แสดงตารางรายวัน"
            aria-label="แสดงตารางรายวัน"
          >
            <Table2 />
          </button>
        </div>
      </div>
      {table ? (
        <DailyTable daily={daily} onDay={onDay} />
      ) : (
        <>
          <div className="legend">
            <span>
              <i style={{ background: blue }} />
              จำนวนครั้งเข้าชม
            </span>
            <span>
              <i style={{ background: teal }} />
              ผู้เข้าชมไม่ซ้ำ
            </span>
          </div>
          <Plot data={daily} />
        </>
      )}
    </section>
  );
}
