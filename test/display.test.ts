import { describe, it, expect } from 'vitest';
import { offset, clock, shortDay } from '../src/utils/format';
import { normalize } from '../src/utils/forms';
import { plotLayout, ringSegments } from '../src/features/reports/chartUtils';
describe('report presentation', () => {
  it('keeps Thai time and Gregorian dates across midnight and leap days', () => {
    expect(offset('2028-03-01', -1)).toBe('2028-02-29');
    expect(offset('2027-03-01', -1)).toBe('2027-02-28');
    const t = Date.parse('2026-12-31T17:00:00Z');
    expect(clock(t)).toBe('00:00:00');
    expect(shortDay(t, true)).toContain('2027');
  });
  it('normalizes ordinary text while preserving passwords', () => {
    expect(normalize('  a   b ')).toBe('a   b');
    expect(normalize('   ')).toBe('');
    expect(normalize('  password ', false)).toBe('  password ');
  });
  it('uses server percentages and a single tick for one day', () => {
    const result = ringSegments([{ name: 'Mobile', count: 7, percentage: 66.67 }], 10);
    expect(result[0].share).toBe('66.7%');
    expect(
      plotLayout(
        [
          {
            date: '2026-11-19',
            totalVisits: 7,
            uniqueVisitors: 6,
            visitsPerVisitor: 1.17,
            returningVisitors: 1,
          },
        ],
        280,
      ).marks,
    ).toEqual([0]);
  });
});
