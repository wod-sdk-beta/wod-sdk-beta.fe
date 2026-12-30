# TimePicker

Renders a trigger button that opens popover hour and minute columns and shows the picked time.

Source: [TimePicker.vue](TimePicker.vue).

Public import: `import { TimePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The trigger is [PickerTrigger](../PickerTrigger.spec.md); `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper.
- The panel is a dialog named as the trigger is, else by the placeholder.
- Read-only keeps the trigger focusable, never opens the panel and describes it as "Read only"; a required picker is described as "Required", since a button has no `aria-readonly` or `aria-required`.
- The field's helper and error and a caller's `aria-describedby` are all announced. Other attributes and `class` reach the trigger.
- A `name` always submits, empty with none picked; a disabled picker submits nothing. `form` reaches the hidden input, and a native form reset restores the default.
- The popover stays open after a pick, since the hour and the minute are two picks. A minute step is a whole number from 1 to 60; anything else counts as 5. The picked and the bounding minutes stay selectable off the step.
- The trigger shows the locale's hours and minutes unless `format` is supplied; the form gets `HH:MM`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `modelValue` | `Temporal.PlainTime \| null` | no | — | The picked time, controlled. |
| `defaultValue` | `Temporal.PlainTime \| null` | no | — | The initial time when uncontrolled. |
| `minuteStep` | `number` | no | `5` | The minute interval. |
| `min` / `max` | `Temporal.PlainTime \| null` | no | — | The inclusive bounds. |
| `placeholder` | `string` | no | `'Pick a time'` | The trigger text with no time; localized as `TimePicker.placeholder`. |
| `format` | `(time: Temporal.PlainTime) => string` | no | — | The trigger's time formatter. |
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
| `update:modelValue` | `[time: Temporal.PlainTime \| null]` | Fires when the reader picks an hour or a minute, or clears the pick. |

## Slots

None declared.

## Exposed handle

`{ el }` — the trigger element.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Focused tests: [DateGrids.dom.test.ts](../../../../tests/unit/presentation/forms/DateGrids.dom.test.ts), [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts).
