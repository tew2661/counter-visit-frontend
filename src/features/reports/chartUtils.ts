import type { Day, Share } from '../../services/types';
export const blue = '#315ff4';
export const teal = '#10b6a0';
export const purple = '#9063ef';
export const orange = '#f58d38';

const palette = [blue, teal, purple, orange, '#eb6795', '#5597bd', '#93a6c2', '#577185'];
const tickIntervals = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10];

// Monotone cubic segments stay within each pair of observations.
function curve(points: [number, number][]) {
  if (!points.length) return '';
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  function tangent(index: number) {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes[slopes.length - 1];
    const previous = slopes[index - 1],
      next = slopes[index];
    return previous * next > 0 ? (2 * previous * next) / (previous + next) : 0;
  }
  let path = 'M' + points[0];
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1],
      [x, y] = points[i];
    const h = (x - px) / 3;
    path += ` C${px + h},${py + tangent(i - 1) * h} ${x - h},${y - tangent(i) * h} ${x},${y}`;
  }
  return path;
}

export function sparklinePath(values: number[]) {
  const data = values.length > 1 ? values : [values[0], values[0]];
  const min = Math.min(...data),
    range = Math.max(...data) - min;
  return curve(
    data.map((v, i) => [(100 * i) / (data.length - 1), range ? 40 - (34 * (v - min)) / range : 29]),
  );
}

// Four equally spaced, whole-number intervals cover the highest daily count.
function tickStep(data: Day[]) {
  const max = Math.max(4, ...data.map((day) => day.totalVisits));
  const rough = max / 4;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const interval = tickIntervals.find((n) => n * unit >= rough) ?? 10;
  return Math.ceil(interval * unit);
}

export function plotLayout(data: Day[], width: number) {
  const height = 248,
    left = 44,
    bottom = 213,
    right = width - 22,
    top = 12;
  const span = right - left;
  const step = tickStep(data);
  const levels = [0, 1, 2, 3, 4].map((i) => i * step);
  const last = data.length - 1;
  const x = (i: number) => left + span * (last ? i / last : 0.5);
  const y = (n: number) => bottom - ((bottom - top) * n) / (4 * step);
  const labels = Math.max(2, Math.min(data.length, Math.floor(span / 54) + 1));
  const marks = data.length
    ? [...new Set(Array.from({ length: labels }, (_, i) => Math.round((last * i) / (labels - 1))))]
    : [];

  function indexAt(position: number) {
    return Math.max(0, Math.min(last, Math.round(((position - left) / span) * last)));
  }
  function tooltipLeft(i: number) {
    const anchor = x(i);
    return Math.max(0, Math.min(width - 181, anchor + (anchor > width / 2 ? -190 : 15)));
  }
  function seriesPath(key: 'totalVisits' | 'uniqueVisitors') {
    return curve(data.map((day, i) => [x(i), y(day[key])]));
  }
  return {
    height,
    left,
    bottom,
    right,
    top,
    levels,
    last,
    x,
    y,
    marks,
    indexAt,
    tooltipLeft,
    seriesPath,
  };
}

export function ringSegments(rows: Share[], total: number) {
  if (!total) return [];
  let start = 0;
  return rows.map(({ name, count, percentage: percent }, index) => {
    const gap = rows.length > 1 ? Math.min(percent * 0.15, 0.65) : 0;
    const offset = -start;
    start += percent;
    return {
      name,
      count,
      color: palette[index % palette.length],
      offset,
      dashArray: `${percent - gap} ${100 - percent + gap}`,
      share: percent.toFixed(1) + '%',
    };
  });
}
