# WeekStart

The weekday a calendar week starts on in a locale, and a day's column in such a week. Source: [WeekStart.ts](WeekStart.ts).

Public import: `import { weekStartOf } from '@wod-sdk-beta/fe/foundation/datetime';`.

## Contract

- `weekStartOf(locale)` returns a `Weekday` for a BCP 47 tag; an invalid tag throws a `RangeError`, as `Intl` does.
- It reads the runtime's week data, `Intl.Locale`'s `getWeekInfo()` or `weekInfo`, whose `firstDay` counts Sunday as 7.
- A runtime with neither answers by region, from the CLDR 47 lists: Sunday, Saturday or Friday, else Monday.
- A tag without a region takes its likely one through `maximize()`: `en` is `US`, `ru` is `RU`, `uz` is `UZ`.
- Server and client give one answer for the SDK's languages, whichever of the two paths each takes.
- `weekColumnOf(isoDay, weekStartsOn)` is internal: a day's column, 0 to 6, in a week that starts on `weekStartsOn`.

| Locale | Week starts on |
|---|---|
| `en`, `en-US` | Sunday |
| `ru`, `uz`, `en-GB`, `de-DE` | Monday |
| `ar-EG`, `fa-IR` | Saturday |

## Readers

`EventCalendarViewer`, `HeatmapCalendarGrid` and the month grid of the date pickers take `weekStartsOn`, and read the
week start of their locale without it. The `Date` helpers (`startOfWeek`) stay ISO 8601 and never read the locale.

## Verification

- [WeekStart.test.ts](../../../tests/unit/foundation/datetime/WeekStart.test.ts): both paths against each other.
