import { Temporal } from 'temporal-polyfill';
import { addDays, addMonths, daysInMonth } from '../../../foundation/datetime/TemporalExtensions';
import { RecurrenceFreq, RecurrenceWeekday, type RecurrenceRule } from './RecurrenceRule';

/** Extends `RecurrenceRule` with its RFC 5545 text and the dates it lands on. */
export const RecurrenceExtensions = {
  /** Contains the weekdays in ISO order: index 0 is Monday, RFC 5545's default start of the week. */
  IsoWeekdays: Object.values(RecurrenceWeekday),

  /** @internal The periods in a row that may hold no date before a rule counts as never landing on one. */
  MaxEmptyPeriods: 48,

  /** Writes a rule as the `RRULE:` line a calendar reads. */
  toRrule(rule: RecurrenceRule): string {
    const parts = [`FREQ=${rule.freq}`];
    if (rule.interval > 1) parts.push(`INTERVAL=${rule.interval}`);
    if (rule.byDay?.length) parts.push(`BYDAY=${rule.byDay.join(',')}`);
    if (rule.byMonthDay) parts.push(`BYMONTHDAY=${rule.byMonthDay}`);
    if (rule.count) parts.push(`COUNT=${rule.count}`);
    if (rule.until) parts.push(`UNTIL=${rule.until.toString().replaceAll('-', '')}`);
    return `RRULE:${parts.join(';')}`;
  },

  /** Lists the first `count` dates the rule lands on, from the anchor date on. */
  occurrences(rule: RecurrenceRule, from: Temporal.PlainDate, count: number): ReadonlyArray<Temporal.PlainDate> {
    const limit = Math.min(count, rule.count || Infinity);
    const dates: Array<Temporal.PlainDate> = [];
    let emptyPeriods = 0;

    // Each period is counted from the anchor: stepping from the last date would keep a shortened month's day.
    for (let period = 0; dates.length < limit && emptyPeriods < RecurrenceExtensions.MaxEmptyPeriods; period += 1) {
      const landed = RecurrenceExtensions.periodDates(rule, from, period * rule.interval);
      emptyPeriods = landed.length === 0 ? emptyPeriods + 1 : 0;

      for (const date of landed) {
        if (rule.until && Temporal.PlainDate.compare(date, rule.until) > 0) return dates;
        if (Temporal.PlainDate.compare(date, from) >= 0 && dates.length < limit) dates.push(date);
      }
    }
    return dates;
  },

  /** @internal Returns the dates of the period `offset` days, weeks, months or years after the anchor's. */
  periodDates(rule: RecurrenceRule, from: Temporal.PlainDate, offset: number): ReadonlyArray<Temporal.PlainDate> {
    switch (rule.freq) {
      case RecurrenceFreq.Daily:
        return [addDays(from, offset)];
      case RecurrenceFreq.Weekly: {
        const monday = addDays(from, 1 - from.dayOfWeek + 7 * offset);
        const { IsoWeekdays } = RecurrenceExtensions;
        const weekdays = rule.byDay?.length ? rule.byDay : [IsoWeekdays[from.dayOfWeek - 1]!];
        return IsoWeekdays.flatMap((weekday, index) => (weekdays.includes(weekday) ? [addDays(monday, index)] : []));
      }
      case RecurrenceFreq.Monthly:
        return RecurrenceExtensions.dayOfMonth(addMonths(from, offset), rule.byMonthDay || from.day);
      case RecurrenceFreq.Yearly:
        return RecurrenceExtensions.dayOfMonth(from.add({ years: offset }), from.day);
    }
  },

  /** @internal Returns one day of a date's month, or none where the month is too short for it. */
  dayOfMonth(date: Temporal.PlainDate, day: number): ReadonlyArray<Temporal.PlainDate> {
    return day <= daysInMonth(date.year, date.month) ? [date.with({ day })] : [];
  },
} as const;
