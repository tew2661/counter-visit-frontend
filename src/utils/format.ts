import moment from 'moment-timezone';
export const timeZone = import.meta.env.VITE_APP_TIMEZONE;

const numeric = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const dateOptions: Intl.DateTimeFormatOptions = { timeZone, day: 'numeric', month: 'short' };
const monthDay = new Intl.DateTimeFormat('th-TH-u-ca-gregory', dateOptions);
const fullDate = new Intl.DateTimeFormat('th-TH-u-ca-gregory', { ...dateOptions, year: 'numeric' });
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour12: false,
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

export function number(value: number) {
  return numeric.format(value);
}

export function shortDay(day: string | number, year = false) {
  return (year ? fullDate : monthDay).format(new Date(day));
}

export function clock(ms: number) {
  return time.format(new Date(ms));
}

export function offset(date: string, days: number) {
  return moment.tz(date, 'YYYY-MM-DD', true, timeZone).add(days, 'days').format('YYYY-MM-DD');
}
