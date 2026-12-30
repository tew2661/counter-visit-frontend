import type { Report } from '../../services/types';
import {
  Eye,
  Users,
  UserRoundCheck,
  Layers,
  TrendingUp,
  TrendingDown,
  CircleHelp,
} from 'lucide-react';
import { number } from '../../utils/format';
import { blue, teal, purple, orange, sparklinePath } from './chartUtils';

const metrics = [
  {
    label: 'จำนวนครั้งเข้าชม',
    Icon: Eye,
    color: blue,
    key: 'totalVisits',
    description: 'นับทุกครั้งที่โหลดหน้าเว็บ รวมการรีเฟรชหน้า',
  },
  {
    label: 'ผู้เข้าชมไม่ซ้ำ',
    Icon: Users,
    color: teal,
    key: 'uniqueVisitors',
    description: 'นับรหัสเบราว์เซอร์ครั้งเดียวต่อเว็บไซต์ในช่วงวันที่เลือก',
  },
  {
    label: 'ผู้เข้าชมซ้ำ',
    Icon: UserRoundCheck,
    color: purple,
    key: 'returningVisitors',
    description: 'รหัสเบราว์เซอร์ที่เข้าชมเว็บเดียวกันมากกว่าหนึ่งครั้งในช่วงที่เลือก',
  },
  {
    label: 'ครั้งต่อผู้เข้าชม',
    Icon: Layers,
    color: orange,
    key: 'visitsPerVisitor',

    description: 'จำนวนครั้งเข้าชมหารด้วยผู้เข้าชมไม่ซ้ำในช่วงที่เลือก',
  },
] as const;

function Sparkline({ values, ink, id }: { values: number[]; ink: string; id: string }) {
  const path = sparklinePath(values);
  return (
    <svg className="spark" viewBox="0 0 100 52" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={ink} stopOpacity=".24" />
          <stop offset="100%" stopColor={ink} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={path + ' L100,52 L0,52 Z'} />
      <path
        d={path}
        stroke={ink}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function Metrics({ report: { summary, changes, daily } }: { report: Report }) {
  return (
    <div className="metrics">
      {metrics.map(({ label, Icon, color, key, description }, i) => {
        const n = summary[key];
        const diff = changes[key];
        const Trend = diff !== null && diff < 0 ? TrendingDown : TrendingUp;
        return (
          <section
            className="panel metric"
            key={label}
            style={{ '--accent': color } as React.CSSProperties}
          >
            <div className="metric-label">
              <span className="icon-box">
                <Icon />
              </span>
              {label}
              <span className="help" tabIndex={0} role="note" aria-label={description}>
                <CircleHelp />
                <span role="tooltip">{description} เส้นเล็กแสดงค่ารายวัน</span>
              </span>
            </div>
            <div className="value">{key === 'visitsPerVisitor' ? n.toFixed(2) : number(n)}</div>
            <div className="compare">
              {diff === null ? (
                'ไม่มีฐานเปรียบเทียบ'
              ) : (
                <>
                  <span className={'delta ' + (diff < 0 ? 'negative' : '')}>
                    <Trend />
                    {Math.abs(diff).toFixed(1)}%
                  </span>{' '}
                  เทียบช่วงก่อน
                </>
              )}
            </div>
            <Sparkline values={daily.map((day) => day[key])} ink={color} id={'mini' + i} />
          </section>
        );
      })}
    </div>
  );
}
