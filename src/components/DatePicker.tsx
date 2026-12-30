import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import moment from 'moment-timezone';
import { Field } from './Field';
import { timeZone } from '../utils/format';
interface Props {
  label: string;
  value: string;
  today: string;
  error?: string;
  onChange: (v: string) => void;
  onCheck: () => void;
}
const monthName = new Intl.DateTimeFormat('th-TH-u-ca-gregory', { month: 'long', timeZone });
export function DatePicker({ label, value, today, error, onChange, onCheck }: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => moment.tz(today, timeZone).startOf('month'));
  const [year, setYear] = useState(String(month.year()));
  function show(next: moment.Moment) {
    setMonth(next);
    setYear(String(next.year()));
  }
  function toggle() {
    const current = moment.tz(value, 'DD/MM/YYYY', true, timeZone);
    if (!open) show((current.isValid() ? current : moment.tz(today, timeZone)).startOf('month'));
    setOpen(!open);
  }
  return (
    <div>
      <Field
        label={label + ' (ค.ศ.)'}
        inputMode="numeric"
        value={value}
        placeholder="วว/ดด/ค.ศ."
        error={error}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onCheck}
        onBlur={onCheck}
        actions={
          <>
            {value && (
              <button
                type="button"
                className="shrink-0 p-1"
                aria-label={'ล้าง' + label}
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
              >
                <X />
              </button>
            )}
            <button
              type="button"
              className="shrink-0 p-1"
              aria-label={'เปิดปฏิทิน' + label}
              aria-expanded={open}
              onClick={toggle}
            >
              <CalendarDays />
            </button>
          </>
        }
      />
      {open && (
        <div className="mt-2 rounded-xl border border-solid border-slate-200 p-2 text-sm">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="เดือนก่อน"
              onClick={() => show(month.clone().subtract(1, 'month'))}
            >
              <ChevronLeft />
            </button>
            {monthName.format(month.valueOf())}
            <div className="w-20">
              <Field
                label="ปี ค.ศ."
                hiddenLabel
                value={year}
                maxLength={4}
                inputMode="numeric"
                onChange={(e) => {
                  const v = e.target.value;
                  setYear(v);
                  if (/^\d{4}$/.test(v) && +v > 0) setMonth(month.clone().year(+v));
                }}
                onBlur={() => setYear(String(month.year()))}
              />
            </div>
            <button
              type="button"
              aria-label="เดือนถัดไป"
              onClick={() => show(month.clone().add(1, 'month'))}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center">
            {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((day) => (
              <span key={day}>{day}</span>
            ))}
            {Array.from({ length: month.day() }, (_, i) => (
              <span key={'gap' + i} />
            ))}
            {Array.from({ length: month.daysInMonth() }, (_, i) => {
              const text = month
                .clone()
                .date(i + 1)
                .format('DD/MM/YYYY');
              return (
                <button
                  type="button"
                  key={text}
                  className="day"
                  aria-label={text}
                  aria-pressed={value === text}
                  onClick={() => {
                    onChange(text);
                    setOpen(false);
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
