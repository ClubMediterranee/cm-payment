import { parseApiDate, toIsoDate } from './parseApiDate.js';

describe('parseApiDate', () => {
  it('parses yyyymmdd and yyyy-mm-dd', () => {
    expect(parseApiDate('20270129')?.getDate()).toBe(29);
    expect(parseApiDate('2027-01-29')?.getMonth()).toBe(0);
  });

  it('returns null for nullish or invalid dates', () => {
    expect(parseApiDate(undefined)).toBeNull();
    expect(parseApiDate('20270230')).toBeNull();
    expect(parseApiDate('29-01-2027')).toBeNull();
  });
});

describe('toIsoDate', () => {
  it('normalizes both formats to yyyy-mm-dd', () => {
    expect(toIsoDate('20270107')).toBe('2027-01-07');
    expect(toIsoDate('2027-01-29')).toBe('2027-01-29');
  });

  it('returns undefined for nullish or invalid dates', () => {
    expect(toIsoDate(null)).toBeUndefined();
    expect(toIsoDate('nope')).toBeUndefined();
  });
});
