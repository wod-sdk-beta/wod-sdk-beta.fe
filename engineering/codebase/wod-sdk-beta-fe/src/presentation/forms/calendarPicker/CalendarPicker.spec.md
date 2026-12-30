# CalendarPicker

Renders a month grid where one day is picked, navigated by keyboard and bounded by `min` and `max`.

Source: [CalendarPicker.vue](CalendarPicker.vue) · look: [CalendarPicker.variants.ts](CalendarPicker.variants.ts).

Public import: `import { CalendarPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The grid is [MonthGrid](../MonthGrid.spec.md) and the field wiring [UseCalendarControl](../UseCalendarControl.spec.md).
- The calendar's rows start on `weekStartsOn`, else on the locale's first day: Sunday for `en`, Monday for `ru` and `uz` ([WeekStart](../../../foundation/datetime/WeekStart.spec.md)).
- Inside a `Field`, or while read-only, the root is a `group` that the field's label names and its messages, the caller's `aria-describedby` and a "Read only" hint describe.
- A caller's `aria-label` names the grid, else `CalendarPicker.label` (`Calendar`); `class` merges into the root and other attributes reach it.
- `isDisabled` and `isReadOnly` lock every day and are separate from `isDateDisabled`.
- The value follows the shared controlled-state helper. With a `name` the picked date submits as an ISO date, an empty string for none. A native form reset of the surrounding form restores the default.

## Props

| Prop             | Type                                    | Required | Default      | Meaning                                                      |
| ---------------- | --------------------------------------- | -------- | ------------ | ------------------------------------------------------------ |
| `modelValue`     | `Temporal.PlainDate \| null`            | no       | —            | The picked date, controlled.                                 |
| `defaultValue`   | `Temporal.PlainDate \| null`            | no       | —            | The initial date when uncontrolled.                          |
| `defaultMonth`   | `Temporal.PlainDate`                    | no       | —            | The month shown first; else the picked date's, else today's. |
| `min` / `max`    | `Temporal.PlainDate \| null`            | no       | —            | The inclusive bounds.                                        |
| `isDateDisabled` | `(date: Temporal.PlainDate) => boolean` | no       | —            | The custom per-day disable predicate.                        |
| `weekStartsOn`   | `Weekday`                               | no       | the locale's | The first weekday of the calendar's rows, any of the seven.  |
| `isDisabled`     | `boolean`                               | no       | Field state  | Blocks every day.                                            |
| `isReadOnly`     | `boolean`                               | no       | Field state  | Keeps the value but blocks changes.                          |
| `name`           | `string`                                | no       | —            | The hidden input's name, which submits the ISO date.         |

## Emits

| Event               | Signature                            | Meaning                                                                           |
| ------------------- | ------------------------------------ | --------------------------------------------------------------------------------- |
| `update:modelValue` | `[date: Temporal.PlainDate \| null]` | Fires when the reader picks another day.                                          |
| `select`            | `[date: Temporal.PlainDate]`         | Fires on every pick, the picked day pressed again included, so a panel can close. |

## Slots

None declared.

## Exposed handle

`{ el }` — the root element.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Focused tests: [DateGrids.dom.test.ts](../../../../tests/unit/presentation/forms/DateGrids.dom.test.ts), [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts), [WeekStartsOn.dom.test.ts](../../../../tests/unit/presentation/forms/WeekStartsOn.dom.test.ts).
