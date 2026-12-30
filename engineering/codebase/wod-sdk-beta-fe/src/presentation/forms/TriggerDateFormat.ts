/** Contains how a date picker's trigger writes a day in the locale, such as `Mar 4, 2026`. */
export const TriggerDateFormat: Readonly<Intl.DateTimeFormatOptions> = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};
