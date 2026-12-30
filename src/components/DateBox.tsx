import { useState } from 'react';
import moment from 'moment-timezone';
import { DatePicker } from './DatePicker';
import { focusError } from '../utils/forms';
import { timeZone, offset } from '../utils/format';
interface Props {
  from: string;
  to: string;
  today: string;
  onChange: (from: string, to: string) => void;
  close: () => void;
}
const display = (value: string) => value.split('-').reverse().join('/');
const parse = (value: string) => moment.tz(value.trim(), 'DD/MM/YYYY', true, timeZone);
export function DateBox({ from, to, today, onChange, close }: Props) {
  const [start, setStart] = useState(display(from));
  const [end, setEnd] = useState(display(to));
  const [touched, setTouched] = useState({ start: false, end: false });
  const first = parse(start || display(offset(today, -13)));
  const last = parse(end || display(today));
  const days = last.diff(first, 'days') + 1;
  const invalid = 'กรุณาระบุวันที่จริงในรูปแบบ วว/ดด/ค.ศ.';
  const problem = days < 1 ? 'วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น' : days > 366 ? 'เลือกช่วงวันที่ไม่เกิน 366 วัน' : '';
  return (
    <form
      className="datebox"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched({ start: true, end: true });
        if (!first.isValid() || !last.isValid() || problem) {
          focusError(e.currentTarget);
          return;
        }
        for (const date of [first, last]) {
          if (
            (date.year() < 2000 || date.year() > 2100) &&
            !window.confirm('ยืนยันวันที่ ' + date.format('DD/MM/YYYY') + ' (ค.ศ.) ใช่ไหม')
          )
            return;
        }
        onChange(start ? first.format('YYYY-MM-DD') : '', end ? last.format('YYYY-MM-DD') : '');
        close();
      }}
    >
      <h3>เลือกช่วงวันที่</h3>
      <div className="presets">
        {[
          [1, 'วันนี้'],
          [7, '7 วัน'],
          [14, '14 วัน'],
          [30, '30 วัน'],
          [90, '90 วัน'],
        ].map(([n, title]) => (
          <button
            key={n}
            type="button"
            className={days === n && end === display(today) ? 'picked' : ''}
            onClick={() => {
              setStart(display(offset(today, 1 - Number(n))));
              setEnd(display(today));
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <DatePicker
        label="วันเริ่มต้น"
        today={today}
        value={start}
        onChange={(v) => {
          setStart(v);
          setTouched((t) => ({ ...t, start: false }));
        }}
        onCheck={() => setTouched((t) => ({ ...t, start: true }))}
        error={touched.start && !first.isValid() ? invalid : undefined}
      />
      <DatePicker
        label="วันสิ้นสุด"
        today={today}
        value={end}
        onChange={(v) => {
          setEnd(v);
          setTouched((t) => ({ ...t, end: false }));
        }}
        onCheck={() => setTouched((t) => ({ ...t, end: true }))}
        error={touched.end ? (!last.isValid() ? invalid : problem) : undefined}
      />
      <p>
        เวลาไทย UTC+7 · {days > 0 ? 'รวม ' + days + ' วัน' : 'เลือกช่วงวันที่'}
        {!start && ' · เริ่ม 13 วันก่อนวันนี้'}
        {!end && ' · ถึงวันนี้'}
      </p>
      <div className="actions">
        <button className="btn" type="button" onClick={close}>
          ยกเลิก
        </button>
        <button className="btn primary">ใช้ช่วงวันที่</button>
      </div>
    </form>
  );
}
