import { describe, expect, it } from 'vitest';
import { Temporal } from 'temporal-polyfill';
// The basic polyfill knows no calendar whose months differ from the Gregorian ones.
import { Temporal as FullTemporal } from 'temporal-polyfill/full';
import { formatDay, formatDaySpan } from '@src/foundation/i18n';

const fields: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };

/** What the runtime writes for the day, its instant at UTC midnight. */
const intl = (locale: string, day: string): string =>
  new Intl.DateTimeFormat(locale, { ...fields, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

describe('formatDay', () => {
  it('keeps the months of a locale that counts by another calendar', () => {
    // 25 March 2026 is in Farvardin, while the middle of the Gregorian March is still in Esfand.
    const day = Temporal.PlainDate.from('2026-03-25');
    expect(formatDay(day, 'fa-IR', fields)).toBe(intl('fa-IR', '2026-03-25'));
  });

  it('names the Gregorian month of a day that states another calendar', () => {
    const day = FullTemporal.PlainDate.from('2026-03-25').withCalendar('hebrew') as unknown as Temporal.PlainDate;
    expect(formatDay(day, 'uz', fields)).toBe(intl('uz', '2026-03-25'));
  });
});

describe('formatDaySpan', () => {
  it('writes both years only where the span crosses one', () => {
    const first = Temporal.PlainDate.from('2026-11-15');
    expect(formatDaySpan(first, first.add({ days: 6 }), 'en')).toBe('Nov 15 – Nov 21');
    expect(formatDaySpan(first, first.add({ months: 2 }), 'en')).toBe('Nov 15, 2026 – Jan 15, 2027');
  });
});
