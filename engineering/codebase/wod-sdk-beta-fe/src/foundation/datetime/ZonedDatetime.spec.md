# Time units and zoned readings

Public import: `@wod-sdk-beta/fe/foundation/datetime`.

## Units

- The unit constants (`MillisecondsPerDay`, `SecondsPerHour`, `MinutesPerWeek`, `MonthsPerYear`, …) are the one place
  a time unit is declared. A day here is 24 hours; a day with a clock change is 23 or 25.

## Weekdays

- `Weekday` numbers Sunday 0, as cron and `Date.getDay` do. `WeekFromMonday` lists the week Monday first, and
  `isoWeekdayOf` gives the Monday 1 to Sunday 7 number `weekdayName` takes.

## Another zone's clocks

- `wallClockIn(instant, timeZone)` is a `Date` whose local fields read that zone's clocks, for calendar math only: its
  timestamp is not the instant. `instantAt(reading, timeZone)` turns a reading held in UTC fields back.
- A repeated hour takes the earlier instant; a skipped one moves ahead by the gap, as `Date` does.
- `instantOf(value, timeZone)` reads a stated value: a day alone or a time with no offset on that zone's clocks, a
  value with an offset as it is. A missing or unreadable value, or a day the calendar does not have (`2026-02-30`),
  yields `undefined`. `isDayOnly` tells a day from a moment.
- `TemporalCodecs` stays the contract of declared wire fields; `parseIsoDate` stays the local-calendar reader.
