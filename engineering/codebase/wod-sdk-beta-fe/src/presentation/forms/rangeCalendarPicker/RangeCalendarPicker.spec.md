# RangeCalendarPicker

Renders a month grid where two clicks set a range, previewing the span under the pointer.

Source: [RangeCalendarPicker.vue](RangeCalendarPicker.vue) · look: [RangeCalendarPicker.variants.ts](RangeCalendarPicker.variants.ts).

Public import: `import { RangeCalendarPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The grid is [MonthGrid](../MonthGrid.spec.md) and the field wiring [UseCalendarControl](../UseCalendarControl.spec.md).
- The calendar's rows start on `weekStartsOn`, else on the locale's first day: Sunday for `en`, Monday for `ru` and `uz` ([WeekStart](../../../foundation/datetime/WeekStart.spec.md)).
- Inside a `Field`, or while read-only, the root is a `group` that the field's label names and its messages, the caller's `aria-describedby` and a "Read only" hint describe.
- A caller's `aria-label` names the grid, else `RangeCalendarPicker.label` (`Date range`); `class` merges into the root and other attributes reach it.
- `isDisabled` and `isReadOnly` lock every day and are separate from `isDateDisabled`.
- The value follows the shared controlled-state helper. A `name` submits `{name}_start` and `{name}_end` as ISO dates, both empty with no range. A native form reset of the surrounding form restores the default.
- The first click opens a range and clears the value; the second completes it, in either order. A form reset drops an open range.
- `DateRange` is `{ start, end }`, both set.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `modelValue` | `DateRange \| null` | no | — | The picked range, controlled. |
| `defaultValue` | `DateRange \| null` | no | — | The initial range when uncontrolled. |
| `defaultMonth` | `Temporal.PlainDate` | no | — | The month shown first; else the picked date's, else today's. |
| `min` / `max` | `Temporal.PlainDate \| null` | no | — | The inclusive bounds. |
| `isDateDisabled` | `(date: Temporal.PlainDate) => boolean` | no | — | The custom per-day disable predicate. |
| `weekStartsOn` | `Weekday` | no | the locale's | The first weekday of the calendar's rows, any of the seven. |
| `isDisabled` | `boolean` | no | Field state | Blocks every day. |
| `isReadOnly` | `boolean` | no | Field state | Keeps the value but blocks changes. |
| `name` | `string` | no | — | The name stem of the two hidden inputs. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `[range: DateRange \| null]` | Fires when the second click completes the range, or the first clears it. |

## Slots

None declared.

## Exposed handle

`{ el }` — the root element.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Focused tests: [DateGrids.dom.test.ts](../../../../tests/unit/presentation/forms/DateGrids.dom.test.ts), [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts), [WeekStartsOn.dom.test.ts](../../../../tests/unit/presentation/forms/WeekStartsOn.dom.test.ts).
