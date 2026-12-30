import { Temporal } from 'temporal-polyfill';
import { MonthsPerYear } from '../../foundation/datetime/TimeUnits';

/** Defines the period a month or year grid pages through. */
export const PeriodKind = {
  /** Refers to months, one year per page. */
  Month: 'month',
  /** Refers to years, one decade per page. */
  Year: 'year',
} as const;

export type PeriodKind = (typeof PeriodKind)[keyof typeof PeriodKind];

/** Extends period indexes, where a month is `year × 12 + month − 1` and a year is itself. */
export const PeriodExtensions = {
  /** @internal The years one page of the year grid holds. */
  YearsPerPage: 10,

  /** Returns how far one page of the grid moves: twelve months or ten years. */
  pageSpan(kind: PeriodKind): number {
    return kind === PeriodKind.Month ? MonthsPerYear : PeriodExtensions.YearsPerPage;
  },

  /** Returns the index of a year-month, so consecutive months differ by one. */
  indexOfMonth(month: Temporal.PlainYearMonth): number {
    return month.year * MonthsPerYear + month.month - 1;
  },

  /** Returns the year-month of a month index. */
  monthAt(index: number): Temporal.PlainYearMonth {
    const year = Math.floor(index / MonthsPerYear);
    return Temporal.PlainYearMonth.from({ year, month: index - year * MonthsPerYear + 1 });
  },

  /** Returns the first day of an index's period, a date that formats under any calendar of a locale. */
  startDate(kind: PeriodKind, index: number): Temporal.PlainDate {
    if (kind === PeriodKind.Year) return Temporal.PlainDate.from({ year: index, month: 1, day: 1 });
    const month = PeriodExtensions.monthAt(index);
    return Temporal.PlainDate.from({ year: month.year, month: month.month, day: 1 });
  },

  /** Returns the index of the current month or year. */
  currentIndex(kind: PeriodKind): number {
    const now = Temporal.Now.plainDateISO();
    return kind === PeriodKind.Month ? PeriodExtensions.indexOfMonth(now.toPlainYearMonth()) : now.year;
  },
} as const;
