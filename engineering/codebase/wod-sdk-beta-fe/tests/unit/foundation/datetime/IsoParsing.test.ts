import { describe, expect, it } from 'vitest';
import { parseIsoDate } from '../../../../src/foundation/datetime/IsoDate';
import {
  parsePlainDate,
  parsePlainDateTime,
  parsePlainTime,
} from '../../../../src/foundation/datetime/TemporalExtensions';

/*
 * One reader per ISO text shape, two constructors on top of it: `parseIsoDate` builds a `Date`, the
 * `parsePlain*` family builds Temporal values. The shared tables below run the same text through both, so a
 * drift in what counts as a real day or a real clock time shows up as one red row, not as two parsers that
 * quietly disagree.
 */

const RealDays = ['2026-03-15', '2024-02-29', '2000-02-29', '0000-01-01', '0099-12-31', '9999-12-31'];
const NotDays = [
  '2026-02-30',
  '2025-02-29',
  '1900-02-29',
  '2026-13-01',
  '2026-00-10',
  '2026-04-31',
  '2026-03-00',
  '26-03-15',
  '2026-3-5',
  '2026/03/15',
  '2026-03-15x',
  '20260315',
  '',
  'tomorrow',
];

const RealTimes = ['00:00', '09:05', '23:59', '09:05:30', '23:59:59', '09:05:30.5', '09:05:30.123456789'];
/** `12:00:60` and `24:00` are the rows where the two old parsers disagreed: see the rule tests below. */
const NotTimes = [
  '24:00',
  '12:60',
  '12:00:60',
  '12:30.5',
  '9:05',
  '12:00:00.1234567890',
  '12:00:',
  'T12:00',
  '',
  'noon',
];

describe('one reader for a calendar day', () => {
  it.each(RealDays)('both parsers accept %s and read the same day', (text) => {
    const plain = parsePlainDate(text);
    const local = parseIsoDate(text);
    expect(plain?.toString()).toBe(text);
    expect(local).not.toBeNull();
    expect([local?.getFullYear(), local?.getMonth(), local?.getDate()]).toEqual([
      plain?.year,
      (plain?.month ?? 0) - 1,
      plain?.day,
    ]);
    expect([local?.getHours(), local?.getMinutes(), local?.getSeconds(), local?.getMilliseconds()]).toEqual([
      0, 0, 0, 0,
    ]);
  });

  it.each(NotDays)('both parsers reject %j', (text) => {
    expect(parsePlainDate(text)).toBeNull();
    expect(parseIsoDate(text)).toBeNull();
  });

  it('answers an absent value with null', () => {
    expect(parsePlainDate(null)).toBeNull();
    expect(parsePlainDate(undefined)).toBeNull();
    expect(parsePlainTime(null)).toBeNull();
    expect(parsePlainDateTime(undefined)).toBeNull();
    expect(parseIsoDate(null as unknown as string)).toBeNull();
  });
});

describe('one reader for a clock time', () => {
  it.each(RealTimes)('accepts %s in a Plain time and in both date-time parsers', (time) => {
    expect(parsePlainTime(time)?.toString({ smallestUnit: 'minute' }).slice(0, 5)).toBe(time.slice(0, 5));
    expect(parsePlainDateTime(`2026-03-15T${time}`)).not.toBeNull();
    expect(parseIsoDate(`2026-03-15T${time}`)).not.toBeNull();
  });

  it.each(NotTimes)('rejects %j everywhere', (time) => {
    expect(parsePlainTime(time)).toBeNull();
    expect(parsePlainDateTime(`2026-03-15T${time}`)).toBeNull();
    expect(parseIsoDate(`2026-03-15T${time}`)).toBeNull();
  });
});

describe('what the Temporal parsers keep from before', () => {
  it('reads a Plain date-time with the T separator and optional seconds', () => {
    expect(parsePlainDateTime('2026-03-15T09:05')?.toString()).toBe('2026-03-15T09:05:00');
    expect(parsePlainDateTime('2026-03-15T09:05:30.25')?.toString()).toBe('2026-03-15T09:05:30.25');
  });

  it('keeps a date-time without an offset: a Plain date-time is a wall clock, not an instant', () => {
    expect(parsePlainDateTime('2026-03-15T09:05Z')).toBeNull();
    expect(parsePlainDateTime('2026-03-15T09:05+02:00')).toBeNull();
    expect(parsePlainDateTime('2026-03-15 09:05')).toBeNull();
    expect(parsePlainDateTime('2026-03-15')).toBeNull();
  });

  it('does not trim: the caller decides what a stray space means', () => {
    expect(parsePlainDate(' 2026-03-15')).toBeNull();
    expect(parsePlainTime('09:05 ')).toBeNull();
    expect(parsePlainDateTime('2026-03-15T09:05 ')).toBeNull();
  });

  it('rejects an impossible day inside a date-time', () => {
    expect(parsePlainDateTime('2026-02-30T10:00')).toBeNull();
    expect(parsePlainDateTime('2025-02-29T10:00:00')).toBeNull();
    expect(parsePlainDateTime('2024-02-29T10:00:00')?.toString()).toBe('2024-02-29T10:00:00');
  });
});

describe('what parseIsoDate keeps from before', () => {
  it('reads a date-only string as LOCAL midnight, not UTC midnight', () => {
    expect(parseIsoDate('2026-03-15')?.getTime()).toBe(new Date(2026, 2, 15).getTime());
  });

  it('trims surrounding whitespace', () => {
    expect(parseIsoDate('  2026-03-15  ')?.getTime()).toBe(new Date(2026, 2, 15).getTime());
    expect(parseIsoDate('\n2026-03-15T09:05\t')?.getTime()).toBe(new Date(2026, 2, 15, 9, 5).getTime());
  });

  it('reads a date-time without an offset as local wall-clock', () => {
    expect(parseIsoDate('2026-03-15T09:05')?.getTime()).toBe(new Date(2026, 2, 15, 9, 5).getTime());
    expect(parseIsoDate('2026-03-15T09:05:30.5')?.getTime()).toBe(new Date(2026, 2, 15, 9, 5, 30, 500).getTime());
  });

  it('reads a date-time with an offset as that absolute instant', () => {
    expect(parseIsoDate('2026-03-15T12:00:00Z')?.toISOString()).toBe('2026-03-15T12:00:00.000Z');
    expect(parseIsoDate('2026-03-15T12:00:00+05:30')?.toISOString()).toBe('2026-03-15T06:30:00.000Z');
    expect(parseIsoDate('2026-03-15T12:00:00-0800')?.toISOString()).toBe('2026-03-15T20:00:00.000Z');
  });

  it('rejects impossible days before native Date normalization, offset or not', () => {
    expect(parseIsoDate('2026-02-30T12:00:00Z')).toBeNull();
    expect(parseIsoDate('2025-02-29T12:00:00+05:00')).toBeNull();
    expect(parseIsoDate('2024-02-29T12:00:00Z')).not.toBeNull();
  });

  it('rejects a malformed offset', () => {
    expect(parseIsoDate('2026-03-15T12:00:00+5')).toBeNull();
    expect(parseIsoDate('2026-03-15T12:00:00+99:99')).toBeNull();
    expect(parseIsoDate('2026-03-15T12:00:00 Z')).toBeNull();
  });

  it('never returns an Invalid Date', () => {
    for (const text of [...NotDays, '2026-03-15T', 'T09:05', '2026-03-15T09']) {
      expect(parseIsoDate(text)).toBeNull();
    }
  });
});

/*
 * The two places the old parsers disagreed on the same text. The strict reading wins in both, because each
 * disagreement was the lenient side silently turning one value into another:
 *  - `12:00:60` (a leap second): the Temporal parsers clamped it to `12:00:59`, `parseIsoDate` rejected it.
 *  - `T24:00`: `parseIsoDate` rolled it into midnight of the NEXT day, the Temporal parsers rejected it.
 * A native date or time input never emits either, so rejecting costs a real user nothing, and a stored value that
 * says one thing no longer reads back as another.
 */
describe('where the old parsers disagreed, the strict reading wins', () => {
  it('rejects a leap second instead of clamping it to :59', () => {
    expect(parsePlainTime('12:00:60')).toBeNull();
    expect(parsePlainTime('23:59:60')).toBeNull();
    expect(parsePlainDateTime('2026-03-15T12:00:60')).toBeNull();
  });

  it('rejects T24:00 instead of rolling into the next day', () => {
    expect(parseIsoDate('2026-03-15T24:00')).toBeNull();
    expect(parseIsoDate('2026-03-15T24:00:00Z')).toBeNull();
    expect(parsePlainDateTime('2026-03-15T24:00')).toBeNull();
  });
});

/*
 * A guard, not a change: the old `parseIsoDate` already returned `null` for these under V8, because `new Date` refuses
 * a fraction straight after the minutes. Its regex let the text through and left the answer to the engine, so another
 * engine could have read it. This test fails only if the shape check is loosened.
 */
describe('a fraction straight after the minutes', () => {
  it('is rejected by the shape check itself, not by the engine', () => {
    expect(parseIsoDate('2026-03-15T10:30.5')).toBeNull();
    expect(parseIsoDate('2026-03-15T10:30.5Z')).toBeNull();
    expect(parsePlainDateTime('2026-03-15T10:30.5')).toBeNull();
  });
});
