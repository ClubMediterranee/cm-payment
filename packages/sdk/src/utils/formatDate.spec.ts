import { formatDate } from './formatDate';

const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };

describe('formatDate', () => {
  it('formats an iso date with the given locale', () => {
    expect(formatDate('2026-06-15', 'fr-FR', options)).toBe('15/06/2026');
    expect(formatDate('2026-06-15', 'en-US', options)).toBe('06/15/2026');
  });

  it('formats a yyyymmdd date', () => {
    expect(formatDate('20260615', 'fr-FR', options)).toBe('15/06/2026');
  });

  it('returns an empty string for an unparseable date', () => {
    expect(formatDate(undefined, 'fr-FR')).toBe('');
    expect(formatDate(null, 'fr-FR')).toBe('');
    expect(formatDate('not-a-date', 'fr-FR')).toBe('');
  });
});
