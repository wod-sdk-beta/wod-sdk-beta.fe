# DateRangePicker

Renders a trigger button that opens a popover `RangeCalendarPicker` and closes once both ends are set.

Source: [DateRangePicker.vue](DateRangePicker.vue).

Public import: `import { DateRangePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The trigger is [PickerTrigger](../PickerTrigger.spec.md); `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper.
- The panel is a dialog named as the trigger is, else by the placeholder.
- The calendar's rows start on `weekStartsOn`, else on the locale's first day: Sunday for `en`, Monday for `ru` and `uz` ([WeekStart](../../../foundation/datetime/WeekStart.spec.md)).
- Read-only keeps the trigger focusable, never opens the panel and describes it as "Read only"; a required picker is described as "Required", since a button has no `aria-readonly` or `aria-required`.
- The field's helper and error and a caller's `aria-describedby` are all announced. Other attributes and `class` reach the trigger.
- A `name` submits `{name}_start` and `{name}_end` as ISO dates, both empty with none picked; a disabled picker submits nothing. `form` reaches both, and a native form reset restores the default.
- The first click of a new range clears the value; the second completes it and closes the popover.
- The trigger shows each end as the locale's short date unless `format` is supplied, with the SDK's month words where the runtime has none for the locale ([formatDay](../../../foundation/i18n/DayFormatters.spec.md)).

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                           | Touch change                                                                                               | Kind           |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------- |
| trigger box, sizes `sm` and `md`  | 32px / 40px → at least 44px tall, text centred                                                             | visible height |
| trigger text, sizes `sm` and `md` | 14px → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into the field; `lg` is already 16px | text size      |

## Props

| Prop             | Type                                    | Required | Default             | Meaning                                                                                |
| ---------------- | --------------------------------------- | -------- | ------------------- | -------------------------------------------------------------------------------------- |
| `modelValue`     | `DateRange \| null`                     | no       | —                   | The picked range, controlled.                                                          |
| `defaultValue`   | `DateRange \| null`                     | no       | —                   | The initial range when uncontrolled.                                                   |
| `placeholder`    | `string`                                | no       | `'Pick a range'`    | The trigger text with no range; localized as `DateRangePicker.placeholder`.            |
| `format`         | `(date: Temporal.PlainDate) => string`  | no       | —                   | The trigger's formatter of one end.                                                    |
| `min` / `max`    | `Temporal.PlainDate \| null`            | no       | —                   | The inclusive bounds.                                                                  |
| `isDateDisabled` | `(date: Temporal.PlainDate) => boolean` | no       | —                   | The custom per-day disable predicate.                                                  |
| `weekStartsOn`   | `Weekday`                               | no       | the locale's        | The first weekday of the calendar's rows, any of the seven.                            |
| `name`           | `string`                                | no       | —                   | The name stem of the two hidden inputs.                                                |
| `isClearable`    | `boolean`                               | no       | —                   | A × button on the trigger empties the picker while it holds a value and is not locked. |
| `clearLabel`     | `string`                                | no       | `'Clear selection'` | The × button's accessible name; localized as `SelectPicker.clearLabel`.                |
| `size`           | `InputSize`                      | no       | —                   | The trigger size.                                                                      |
| `id`             | `string`                                | no       | Field id            | The control's id.                                                                      |
| `isDisabled`     | `boolean`                               | no       | Field state         | Blocks interaction.                                                                    |
| `isReadOnly`     | `boolean`                               | no       | Field state         | Keeps the value but blocks changes.                                                    |
| `isRequired`     | `boolean`                               | no       | Field state         | The required state.                                                                    |
| `isInvalid`      | `boolean`                               | no       | Field state         | Draws the invalid surface.                                                             |

## Emits

| Event               | Signature                    | Meaning                                                                          |
| ------------------- | ---------------------------- | -------------------------------------------------------------------------------- |
| `update:modelValue` | `[range: DateRange \| null]` | Fires when a click completes or clears the range, or the reader clears the pick. |

## Slots

None declared.

## Exposed handle

`{ el }` — the trigger element.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Focused tests: [DateGrids.dom.test.ts](../../../../tests/unit/presentation/forms/DateGrids.dom.test.ts), [DateRangePicker.dom.test.ts](../../../../tests/unit/presentation/forms/DateRangePicker.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts), [WeekStartsOn.dom.test.ts](../../../../tests/unit/presentation/forms/WeekStartsOn.dom.test.ts).
