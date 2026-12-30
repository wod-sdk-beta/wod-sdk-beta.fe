import { describe, expect, it } from 'vitest';
import { weekStartOf } from '@src/foundation/datetime';
import { weekColumnOf } from '@src/foundation/datetime/WeekStart';
import { Weekday, WeekFromMonday, isoWeekdayOf } from '@src/foundation/datetime/Weekday';

/** The members a runtime may answer week data through: a method in newer engines, a getter in older ones. */
const WeekDataMembers = ['getWeekInfo', 'weekInfo'] as const;

/** Runs `run` on a runtime without the named members of `Intl.Locale`. */
function without<T>(members: ReadonlyArray<(typeof WeekDataMembers)[number]>, run: () => T): T {
  const saved = members.map((name) => [name, Object.getOwnPropertyDescriptor(Intl.Locale.prototype, name)] as const);
  for (const [name] of saved) Reflect.deleteProperty(Intl.Locale.prototype, name);
  try {
    return run();
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(Intl.Locale.prototype, name, descriptor);
    }
  }
}

/** The SDK's own languages, bare and as their tags name them, and a spread of other regions. */
const Locales: ReadonlyArray<readonly [string, Weekday]> = [
  ['en', Weekday.Sunday],
  ['en-US', Weekday.Sunday],
  ['ru', Weekday.Monday],
  ['ru-RU', Weekday.Monday],
  ['uz', Weekday.Monday],
  ['uz-Latn-UZ', Weekday.Monday],
  ['uz-Cyrl', Weekday.Monday],
  ['en-GB', Weekday.Monday],
  ['de', Weekday.Monday],
  ['ja-JP', Weekday.Sunday],
  ['pt', Weekday.Sunday],
  ['he', Weekday.Sunday],
  ['ar-EG', Weekday.Saturday],
  ['fa', Weekday.Saturday],
  ['dv-MV', Weekday.Friday],
];

describe('weekStartOf', () => {
  it.each(Locales)('%s starts on the same day with and without the runtime week data', (locale, day) => {
    expect(weekStartOf(locale)).toBe(day);
    expect(without(WeekDataMembers, () => weekStartOf(locale))).toBe(day);
  });

  it.each(WeekDataMembers)('reads the week data of a runtime that lacks `%s`', (missing) => {
    for (const [locale, day] of Locales) expect(without([missing], () => weekStartOf(locale))).toBe(day);
  });

  it('puts the runtime members back', () => {
    expect(WeekDataMembers.filter((name) => name in Intl.Locale.prototype)).not.toEqual([]);
  });

  it('refuses a tag that is none, as `Intl` does', () => {
    expect(() => weekStartOf('en_US')).toThrow(RangeError);
  });
});

describe('weekColumnOf', () => {
  it('counts the columns from the first day, whichever of the seven it is', () => {
    for (const first of WeekFromMonday) {
      const columns = WeekFromMonday.map((day) => weekColumnOf(isoWeekdayOf(day), first));
      expect([...columns].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
      expect(weekColumnOf(isoWeekdayOf(first), first)).toBe(0);
    }
    expect(weekColumnOf(7, Weekday.Monday)).toBe(6);
    expect(weekColumnOf(1, Weekday.Sunday)).toBe(1);
  });
});
