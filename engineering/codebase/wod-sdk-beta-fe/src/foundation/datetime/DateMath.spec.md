# Local date math

Public import: `@wod-sdk-beta/fe/foundation/datetime`. Display formatting belongs to `foundation/i18n` and
`foundation/formatters`; declared wire fields use `TemporalCodecs`.

## Contracts

- Every operation returns a new `Date`; no input is mutated.
- Boundaries, day math and date-only text use local wall-clock fields. `toISOString().slice(0, 10)` shifts the day
  off UTC, so `toIsoDateString` reads the local fields and `parseIsoDate` reads a day as local midnight.
- Every predicate that depends on now takes `now` as its last parameter, defaulting in the signature.
- A reversed range is empty: `isBetween`, `isWithinInterval` and `overlaps` are `false`, `eachDayOfInterval` is `[]`.
- An invalid date gives `false`, `NaN` or `[]`. `toIsoDateString` throws a `RangeError` instead.
- `differenceIn*` take `(from, to)` and are positive when `to` is later, the reverse of `date-fns`.

## Clock changes

- `addDays` to `addYears` keep the wall-clock time; `addHours`, `addMinutes` and `addSeconds` add elapsed time.
- `differenceInDays` counts calendar days: 23:00 to 01:00 the next day is 1.
- Where a zone skips midnight, `startOfDay` is 01:00, the first instant of that day. Where the last hour repeats,
  `endOfDay` is the second 23:59:59.999: the end of a day is always 1 ms before the start of the next.
- `eachDayOfInterval` steps by calendar day, so a clock change neither repeats nor skips one.

## Ranges

- `isWithinInterval` includes both bounds. `overlaps` is half-open unless `isInclusive` is set, so back-to-back
  ranges do not collide.

## Weeks

- A week starts on Monday (ISO 8601) unless `weekStartsOn` names another `Weekday`; these helpers never read the
  locale. [weekStartOf](WeekStart.spec.md) gives a locale's first day.

## ISO text

- `parseIsoDate` and the internal `parsePlain*` readers share one strict reader: a leap second, `T24:00`, a
  fraction after the minutes and an impossible day are all refused. It never trims; a caller that wants that does it.
