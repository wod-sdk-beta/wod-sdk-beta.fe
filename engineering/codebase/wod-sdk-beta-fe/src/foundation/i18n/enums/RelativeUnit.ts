/** Defines the unit of a relative time, the singular spelling of `Intl.RelativeTimeFormatUnit`. */
export const RelativeUnit = {
  /** Refers to seconds. */
  Second: 'second',
  /** Refers to minutes. */
  Minute: 'minute',
  /** Refers to hours. */
  Hour: 'hour',
  /** Refers to days. */
  Day: 'day',
  /** Refers to weeks. */
  Week: 'week',
  /** Refers to months. */
  Month: 'month',
  /** Refers to quarters. */
  Quarter: 'quarter',
  /** Refers to years. */
  Year: 'year',
} as const;

export type RelativeUnit = (typeof RelativeUnit)[keyof typeof RelativeUnit];
