// The one reader for ISO-8601 text, shared by every parser in this slice. Private: absent from `index.ts`.
//
// `parseIsoDate` (a local `Date`) and the `parsePlain*` family in TemporalExtensions (Temporal values) used to
// each carry their own shape check, and the two disagreed on the same text. Both now ask the readers below
// "is this text a real day / a real clock time?", then build their own type from the answer. The answer is
// STRICT, because each place the old parsers differed was the lenient side turning one value into another:
//  - a leap second `12:00:60` was clamped to `12:00:59` by Temporal's string parser;
//  - `T24:00` rolled into midnight of the NEXT day through `new Date(text)`;
//  - `10:30.5` (a fraction straight after the minutes) was left to the engine's `Date` parser: V8 refused it, so no
//    change there, but the shape check now refuses it on any engine.
// No whitespace handling lives here: a reader sees the text as given, and a caller that wants a trim does it first.

import { daysInMonth } from './Internals';

const DatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const TimePattern = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?$/;
const DateTimePattern = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?)(Z|[+-]\d{2}:?\d{2})?$/;

/** The calendar fields of a real day: `month` is 1-12, `day` is 1 to the month's length. */
export interface IsoDateFields {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Reads `YYYY-MM-DD`; `null` for any other shape and for a day the calendar does not have (`2026-02-30`). */
export function readIsoDate(text: string): IsoDateFields | null {
  const match = DatePattern.exec(text);
  if (match === null) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month - 1)) return null;
  return { year, month, day };
}

/** Whether `text` is `HH:MM`, `HH:MM:SS` or `HH:MM:SS.f` (1-9 digits) with hour 0-23 and minute and second 0-59. */
export function isIsoTime(text: string): boolean {
  const match = TimePattern.exec(text);
  if (match === null) return false;
  return Number(match[1]) <= 23 && Number(match[2]) <= 59 && (match[3] === undefined || Number(match[3]) <= 59);
}

/**
 * Whether `text` is `YYYY-MM-DDTHH:MM[:SS[.f]]`, followed by an offset (`Z`, `±HH:MM`, `±HHMM`) only when
 * `allowOffset` is set. The date half and the time half are each read by the strict readers above.
 */
export function isIsoDateTime(text: string, allowOffset: boolean): boolean {
  const match = DateTimePattern.exec(text);
  if (match === null) return false;
  if (match[3] !== undefined && !allowOffset) return false;
  return readIsoDate(match[1]!) !== null && isIsoTime(match[2]!);
}
