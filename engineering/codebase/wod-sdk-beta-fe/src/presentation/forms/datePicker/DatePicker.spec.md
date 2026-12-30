# DatePicker

Renders a trigger button that opens a popover `CalendarPicker` and shows the picked date.

Source: [DatePicker.vue](DatePicker.vue).

Public import: `import { DatePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The trigger is [PickerTrigger](../PickerTrigger.spec.md); `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper.
- The panel is a dialog named as the trigger is, else by the placeholder.
- The calendar's rows start on `weekStartsOn`, else on the locale's first day: Sunday for `en`, Monday for `ru` and `uz` ([WeekStart](../../../foundation/datetime/WeekStart.spec.md)).
- Read-only keeps the trigger focusable, never opens the panel and describes it as "Read only"; a required picker is described as "Required", since a button has no `aria-readonly` or `aria-required`.
- The field's helper and error and a caller's `aria-describedby` are all announced. Other attributes and `class` reach the trigger.
- A `name` always submits, empty with none picked; a disabled picker submits nothing. `form` reaches the hidden input, and a native form reset restores the default.
- A pick closes the popover, the day already picked included, which emits nothing. The calendar opens on the picked month, else today's.
- The trigger shows the locale's short date unless `format` is supplied, with the SDK's month words where the runtime has none for the locale ([formatDay](../../../foundation/i18n/DayFormatters.spec.md)); the form gets ISO `YYYY-MM-DD`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `modelValue` | `Temporal.PlainDate \| null` | no | — | The picked date, controlled. |
| `defaultValue` | `Temporal.PlainDate \| null` | no | — | The initial date when uncontrolled. |
| `placeholder` | `string` | no | `'Pick a date'` | The trigger text with no date; localized as `DatePicker.placeholder`. |
| `format` | `(date: Temporal.PlainDate) => string` | no | — | The trigger's date formatter. |
| `min` / `max` | `Temporal.PlainDate \| null` | no | — | The inclusive bounds. |
| `isDateDisabled` | `(date: Temporal.PlainDate) => boolean` | no | — | The custom per-day disable predicate. |
| `weekStartsOn` | `Weekday` | no | the locale's | The first weekday of the calendar's rows, any of the seven. |
| `name` | `string` | no | — | The hidden input name. |
| `isClearable` | `boolean` | no | — | A × button on the trigger empties the picker while it holds a value and is not locked. |
| `clearLabel` | `string` | no | `'Clear selection'` | The × button's accessible name; localized as `SelectPicker.clearLabel`. |
| `size` | `InputSize` | no | — | The trigger size. |
| `id` | `string` | no | Field id | The control's id. |
| `isDisabled` | `boolean` | no | Field state | Blocks interaction. |
| `isReadOnly` | `boolean` | no | Field state | Keeps the value but blocks changes. |
| `isRequired` | `boolean` | no | Field state | The required state. |
| `isInvalid` | `boolean` | no | Field state | Draws the invalid surface. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `[date: Temporal.PlainDate \| null]` | Fires when the reader picks a day or clears the pick. |

## Slots

None declared.

## Exposed handle

`{ el }` — the trigger element.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Focused tests: [DateGrids.dom.test.ts](../../../../tests/unit/presentation/forms/DateGrids.dom.test.ts), [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts), [WeekStartsOn.dom.test.ts](../../../../tests/unit/presentation/forms/WeekStartsOn.dom.test.ts).
