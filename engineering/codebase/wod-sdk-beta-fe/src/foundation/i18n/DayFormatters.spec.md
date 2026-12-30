# DayFormatters

A `Temporal.PlainDate` written for a locale, with the SDK's month and weekday words where the runtime has no data.
Source: [DayFormatters.ts](DayFormatters.ts), names through [DateNames.ts](DateNames.ts).

Public import: `import { formatDay, formatDaySpan } from '@wod-sdk-beta/fe/foundation/i18n';`.

## Contract

- `formatDay(day, locale, options)` writes what `Intl.DateTimeFormat` writes; `options` take no `timeZone`.
- For a locale with an SDK table (Uzbek), a `long` or `short` month or weekday the runtime lacks is swapped in.
- `narrow`, numbers and the order of the fields stay as the runtime writes them.
- A date formatted by `Intl` options alone takes the same words ([Date names](DateNames.spec.md)).
- A locale without a table is never touched, so a calendar of its own (`fa-IR`) keeps its months.
- `formatDaySpan(first, last, locale)` writes `Nov 15 – Nov 21`, with both years when the span crosses one.

## Readers

The calendar views of `presentation/display`, and the trigger text of `DatePicker` and `DateRangePicker`.

## Verification

- [DayFormatters.test.ts](../../../tests/unit/foundation/i18n/DayFormatters.test.ts): another calendar, spans.
- [EventCalendarViewerDateNames.dom.test.ts](../../../tests/unit/presentation/display/EventCalendarViewerDateNames.dom.test.ts):
  a runtime without Uzbek.
