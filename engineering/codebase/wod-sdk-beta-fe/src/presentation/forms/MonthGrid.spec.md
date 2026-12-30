# MonthGrid

Renders the 42-cell month grid the calendars share: month nav, weekday row and keyboard-navigable day cells.

Source: [MonthGrid.vue](MonthGrid.vue) · look: [MonthGrid.variants.ts](MonthGrid.variants.ts), [CalendarStyles.ts](CalendarStyles.ts).

## Contract

Internal implementation: composed by `CalendarPicker` and `RangeCalendarPicker`.

- The view month and the focused day are the caller's; the grid asks for a change through `update:viewMonth` and `update:focusedDate`.
- A row starts on `weekStartsOn`, else on the locale's first day through `weekStartOf`: Sunday for `en`, Monday for `ru` and `uz`. The weekday row, the week rows and Home and End follow it.
- A render reads today once and asks `isDayDisabled` and `dayProps` about each day once.
- One roving tab stop: the focused day while it is on view and enabled, else the month's first enabled day.
- Keyboard: arrows move a day or a week, ArrowLeft and ArrowRight mirrored in a right-to-left page, Home and End reach the week's edges, PageUp and PageDown move a month (a year with Shift) and keep the day of month where the month has it, Enter and Space pick. Moves skip disabled days.
- DOM focus follows only after a keyboard move or a click, so mounting never takes it; inside an open popover it moves from the first tabbable onto the tab stop ([useGridEntryFocus](UseGridEntryFocus.spec.md)).
- `label` names the grid; `class` merges into the frame.
- A day shows its number and is named by its weekday and whole date; today carries `aria-current="date"`.
- Month, weekday and day names follow `LocaleProvider`, through the SDK's own words where the runtime has no data for the locale; the buttons are `MonthGrid.previousMonth` and `MonthGrid.nextMonth`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `label` | `string` | yes | — | The grid's accessible name. |
| `viewMonth` | `Temporal.PlainDate` | yes | — | The first day of the visible month. |
| `focusedDate` | `Temporal.PlainDate` | yes | — | The focused day. |
| `weekStartsOn` | `Weekday` | no | the locale's | The first weekday of a row, any of the seven. |
| `isDayDisabled` | `(date: Temporal.PlainDate) => boolean` | no | — | The predicate marking a day as disabled. |
| `onDayActivate` | `(date: Temporal.PlainDate) => void` | no | — | Takes the day activated by click, Enter or Space. |
| `dayProps` | `(date: Temporal.PlainDate, meta: MonthGridDayMeta) => MonthGridDayProps \| undefined` | no | — | A day's extra attributes, classes and hover listeners; `meta` is `{ isOutOfMonth, isToday }`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:viewMonth` | `[date: Temporal.PlainDate]` | Asks for another month on view. |
| `update:focusedDate` | `[date: Temporal.PlainDate]` | Asks for another focused day. |

## Slots

None declared.

## Exposed handle

`{ el }` — the root element.

## Verification

- [DateGrids.dom.test.ts](../../../tests/unit/presentation/forms/DateGrids.dom.test.ts): right-to-left arrows, day names, the grid's name.
- [WeekStartsOn.dom.test.ts](../../../tests/unit/presentation/forms/WeekStartsOn.dom.test.ts): every first weekday, Home and End, the locale's default.
- Exercised through [DateTimeControls.dom.test.ts](../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts) and [DateControlWiring.dom.test.ts](../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts).
