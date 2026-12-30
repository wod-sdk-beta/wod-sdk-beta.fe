import type { Temporal } from 'temporal-polyfill';

/** Defines how often a rule repeats, as the RFC 5545 `FREQ=` value. */
export const RecurrenceFreq = {
  /** Refers to a daily recurrence. */
  Daily: 'DAILY',
  /** Refers to a weekly recurrence. */
  Weekly: 'WEEKLY',
  /** Refers to a monthly recurrence. */
  Monthly: 'MONTHLY',
  /** Refers to a yearly recurrence. */
  Yearly: 'YEARLY',
} as const;

export type RecurrenceFreq = (typeof RecurrenceFreq)[keyof typeof RecurrenceFreq];

/** Defines a weekday, as the RFC 5545 `BYDAY=` value. */
export const RecurrenceWeekday = {
  /** Refers to Monday. */
  Monday: 'MO',
  /** Refers to Tuesday. */
  Tuesday: 'TU',
  /** Refers to Wednesday. */
  Wednesday: 'WE',
  /** Refers to Thursday. */
  Thursday: 'TH',
  /** Refers to Friday. */
  Friday: 'FR',
  /** Refers to Saturday. */
  Saturday: 'SA',
  /** Refers to Sunday. */
  Sunday: 'SU',
} as const;

export type RecurrenceWeekday = (typeof RecurrenceWeekday)[keyof typeof RecurrenceWeekday];

/** Defines how a recurrence ends. */
export const RecurrenceEndMode = {
  /** Refers to a recurrence with no end. */
  Never: 'never',
  /** Refers to an end after a number of occurrences. */
  Count: 'count',
  /** Refers to an end on a date. */
  Until: 'until',
} as const;

export type RecurrenceEndMode = (typeof RecurrenceEndMode)[keyof typeof RecurrenceEndMode];

/** Defines a repeating schedule, counted from an anchor date the rule does not carry. */
export interface RecurrenceRule {
  readonly freq: RecurrenceFreq;

  /** How many periods lie between two occurrences: `2` with a weekly rule is every other week. */
  readonly interval: number;

  /** The weekdays of a weekly rule. Default the anchor's own. */
  readonly byDay?: ReadonlyArray<RecurrenceWeekday>;

  /** The day of a monthly rule, 1 to 31; a month without it is skipped. Default the anchor's own. */
  readonly byMonthDay?: number;

  /** The number of occurrences the rule ends after. */
  readonly count?: number;

  /** The last date the rule may land on. */
  readonly until?: Temporal.PlainDate | null;
}
