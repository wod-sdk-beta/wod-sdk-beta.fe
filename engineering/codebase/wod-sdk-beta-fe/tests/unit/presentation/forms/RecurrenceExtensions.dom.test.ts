import { describe, expect, it } from 'vitest';
import { Temporal } from 'temporal-polyfill';
import { RecurrenceExtensions } from '@src/presentation/forms/recurrenceEditor/RecurrenceExtensions';
import {
  RecurrenceFreq,
  RecurrenceWeekday,
  type RecurrenceRule,
} from '@src/presentation/forms/recurrenceEditor/RecurrenceRule';

const date = (text: string) => Temporal.PlainDate.from(text);

const list = (rule: RecurrenceRule, from: string, count = 4): Array<string> =>
  RecurrenceExtensions.occurrences(rule, date(from), count).map(String);

const { Daily, Weekly, Monthly, Yearly } = RecurrenceFreq;
const { Monday, Tuesday, Sunday } = RecurrenceWeekday;

describe('RecurrenceExtensions.occurrences', () => {
  it('counts each month from the anchor, and skips one without the day', () => {
    expect(list({ freq: Monthly, interval: 1 }, '2026-01-31')).toEqual([
      '2026-01-31',
      '2026-03-31',
      '2026-05-31',
      '2026-07-31',
    ]);
    expect(list({ freq: Monthly, interval: 1, byMonthDay: 30 }, '2026-01-31', 2)).toEqual(['2026-03-30', '2026-04-30']);
    expect(list({ freq: Monthly, interval: 3, byMonthDay: 15 }, '2026-01-01', 3)).toEqual([
      '2026-01-15',
      '2026-04-15',
      '2026-07-15',
    ]);
  });

  it('repeats 29 February in leap years alone', () => {
    expect(list({ freq: Yearly, interval: 1 }, '2024-02-29', 3)).toEqual(['2024-02-29', '2028-02-29', '2032-02-29']);
    expect(list({ freq: Yearly, interval: 2 }, '2026-05-10', 2)).toEqual(['2026-05-10', '2028-05-10']);
  });

  /* The two-week example of RFC 5545, section 3.8.5.3, with its default Monday start of the week. */
  it('skips whole weeks, each starting on Monday', () => {
    const rule = { freq: Weekly, interval: 2, byDay: [Tuesday, Sunday], count: 4 };
    expect(list(rule, '1997-08-05', 9)).toEqual(['1997-08-05', '1997-08-10', '1997-08-19', '1997-08-24']);
  });

  it('starts on the first day the rule names, from the anchor on', () => {
    expect(list({ freq: Weekly, interval: 1, byDay: [Monday] }, '2026-12-30', 2)).toEqual(['2027-01-04', '2027-01-11']);
    expect(list({ freq: Weekly, interval: 1, byDay: [] }, '2026-12-30', 2)).toEqual(['2026-12-30', '2027-01-06']);
    expect(list({ freq: Daily, interval: 3 }, '2026-12-30', 3)).toEqual(['2026-12-30', '2027-01-02', '2027-01-05']);
  });

  it('ends by its count, and on its last date included', () => {
    expect(list({ freq: Daily, interval: 1, count: 2 }, '2026-01-01')).toHaveLength(2);
    expect(list({ freq: Daily, interval: 1, until: date('2026-01-03') }, '2026-01-01', 9)).toEqual([
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
    ]);
    expect(list({ freq: Daily, interval: 1, until: date('2025-12-31') }, '2026-01-01')).toEqual([]);
  });

  it('lists nothing for a day its months never have', () => {
    expect(list({ freq: Monthly, interval: 12, byMonthDay: 31 }, '2026-02-01')).toEqual([]);
  });
});

describe('RecurrenceExtensions.toRrule', () => {
  it('writes only the parts the rule sets', () => {
    expect(RecurrenceExtensions.toRrule({ freq: Daily, interval: 1 })).toBe('RRULE:FREQ=DAILY');
    expect(RecurrenceExtensions.toRrule({ freq: Weekly, interval: 2, byDay: [Monday, Sunday], count: 6 })).toBe(
      'RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,SU;COUNT=6',
    );
    expect(
      RecurrenceExtensions.toRrule({ freq: Monthly, interval: 1, byMonthDay: 31, until: date('2026-12-31') }),
    ).toBe('RRULE:FREQ=MONTHLY;BYMONTHDAY=31;UNTIL=20261231');
  });
});
