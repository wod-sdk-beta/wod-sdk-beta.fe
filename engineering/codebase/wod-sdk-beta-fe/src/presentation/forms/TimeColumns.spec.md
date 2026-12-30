# TimeColumns

Renders the paired hour and minute listboxes, scrolling the active rows into view.

Source: [TimeColumns.vue](TimeColumns.vue) · look: [TimeColumns.variants.ts](TimeColumns.variants.ts).

## Contract

Internal implementation: composed by `TimeInput`, `TimePicker` and `DateTimeInput`.

- A pick emits the whole time: a new hour keeps the minute, pulled inside `min` and `max`. A time outside them, or the one already selected, emits nothing.
- Each column is one tab stop with an active row in `aria-activedescendant`. ArrowUp, ArrowDown, Home, End, PageUp and PageDown (5 rows) move it over the enabled rows; Enter and Space pick it.
- A disabled column leaves the tab order; a read-only one stays focusable. Neither emits.
- The picked and the bounding minutes are offered even off the step.
- `class` merges into the frame and every other attribute reaches it.
- The column names are `TimeColumns.hours` and `TimeColumns.minutes`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `modelValue` | `Temporal.PlainTime \| null` | yes | — | The selected time; `null` selects nothing. |
| `minuteStep` | `number` | no | `5` | The minutes between rows, a whole number from 1 to 60; anything else counts as 5. |
| `min` / `max` | `Temporal.PlainTime \| null` | no | — | The inclusive bounds. |
| `isDisabled` | `boolean` | no | `false` | Blocks changes and leaves the tab order. |
| `isReadOnly` | `boolean` | no | `false` | Blocks changes and stays focusable. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `[value: Temporal.PlainTime]` | Fires when the reader picks another hour or minute. |

## Slots

None declared.

## Exposed handle

`{ el }` — the root element.

## Verification

- Exercised through [PickerSafety.dom.test.ts](../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts), [DateTimeControls.dom.test.ts](../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts) and [DateControlWiring.dom.test.ts](../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts).
