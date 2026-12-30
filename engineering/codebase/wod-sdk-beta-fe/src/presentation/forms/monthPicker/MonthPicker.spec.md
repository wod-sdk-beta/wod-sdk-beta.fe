# MonthPicker

Renders a trigger that opens a year page of months and shows the picked month.

Source: [MonthPicker.vue](MonthPicker.vue) · shared parts: [PeriodPicker](../PeriodPicker.spec.md), [PeriodGrid](../PeriodGrid.spec.md).

Public import: `import { MonthPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The trigger is [PickerTrigger](../PickerTrigger.spec.md); `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper.
- Read-only keeps the trigger focusable, never opens the panel and describes it as "Read only"; a required picker is described as "Required", since a button has no `aria-readonly` or `aria-required`.
- The field's helper and error and a caller's `aria-describedby` are all announced. Other attributes and `class` reach the trigger.
- A `name` always submits, empty with none picked; a disabled picker submits nothing. `form` reaches the hidden input, and a native form reset restores the default.
- A pick closes the popover. The page opens on the picked month's year, else the current year clamped into `min`/`max`.
- The trigger shows the localized long month and year unless `format` is supplied; the form gets ISO `YYYY-MM`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `modelValue` | `Temporal.PlainYearMonth \| null` | no | — | The picked month, controlled. |
| `defaultValue` | `Temporal.PlainYearMonth \| null` | no | `null` | The initial month when uncontrolled. |
| `min` / `max` | `Temporal.PlainYearMonth \| null` | no | `null` | The inclusive bounds. |
| `isMonthDisabled` | `(month: Temporal.PlainYearMonth) => boolean` | no | — | The custom per-month disable predicate. |
| `format` | `(month: Temporal.PlainYearMonth) => string` | no | — | The trigger formatter. |
| `placeholder` | `string` | no | `'Pick a month'` | The trigger text with no month; localized as `MonthPicker.placeholder`. |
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
| `update:modelValue` | `[month: Temporal.PlainYearMonth \| null]` | Fires when the reader picks a month or clears the pick. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Focused tests: [PeriodPickers.dom.test.ts](../../../../tests/unit/presentation/forms/PeriodPickers.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts).
