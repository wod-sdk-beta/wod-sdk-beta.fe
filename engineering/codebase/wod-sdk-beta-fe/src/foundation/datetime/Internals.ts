/** Copies a `Date`; every result of this folder starts as a copy, so no input is mutated. */
export function cloneDate(date: Date): Date {
  return new Date(date.getTime());
}

/** Returns the length of month `monthIndex` (0-11); years 0-99 are not read as 1900 and on. */
export function daysInMonth(year: number, monthIndex: number): number {
  const probe = new Date(2000, 0, 1, 12);
  probe.setFullYear(year, monthIndex + 1, 0);
  return probe.getDate();
}
