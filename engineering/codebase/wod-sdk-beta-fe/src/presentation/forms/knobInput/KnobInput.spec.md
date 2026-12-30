# KnobInput

Renders a rotary dial whose arc, pointer and readout track one value, turned by drag, wheel or keys.

Source: [KnobInput.vue](KnobInput.vue).

Public import: `import { KnobInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value uses the shared controlled-state helper: `modelValue` / `update:modelValue`, seeded by `defaultValue` (default `min`).
- Every value the dial requests sits on the `step` grid inside `min..max`. A supplied value is shown kept inside the bounds and is never emitted for.
- A drag turns by its vertical distance, 200 px for the whole span; the press itself changes nothing and focuses the knob. A second finger is ignored.
- Arrow keys move by `step`, Shift+arrows and Page Up / Page Down by `largeStep`, Home and End go to the bounds. A vertical wheel turn moves one `step`; a sideways one is left to the page.
- Disabled, read-only and invalid states and the id fall back to the surrounding `Field`. A disabled knob leaves the tab order; a read-only one stays focusable and reads muted.
- With `name`, a hidden input submits the number; disabled omits it and read-only keeps it. `form` names the form it belongs to.
- Native form reset requests the seed through the value owner.
- The accessible name is the caller's `aria-label`, else the field's label, else the localized `KnobInput.label`.

## Props

| Prop           | Type                                  | Required | Default             | Meaning                                                             |
| -------------- | ------------------------------------- | -------- | ------------------- | ------------------------------------------------------------------- |
| `modelValue`   | `number`                              | no       | —                   | The value, controlled. The `v-model` binding target.                |
| `defaultValue` | `number`                              | no       | `min`               | The initial value when uncontrolled.                                |
| `min`          | `number`                              | no       | `0`                 | The lower bound.                                                    |
| `max`          | `number`                              | no       | `1`                 | The upper bound.                                                    |
| `step`         | `number`                              | no       | `0.01`              | The arrow, wheel and snapping step; a non-positive step falls back. |
| `largeStep`    | `number`                              | no       | a tenth of the span | The Page Up / Page Down and Shift+arrow step, never below `step`.   |
| `size`         | `number`                              | no       | `64`                | The knob's diameter in pixels.                                      |
| `arcDegrees`   | `number`                              | no       | `270`               | The sweep of the value arc in degrees.                              |
| `tone`         | `ColorTone`                           | no       | `'primary'`         | The tone of the arc and the pointer.                                |
| `format`       | `(value: number) => string \| number` | no       | two decimals        | The text of a value: the readout and `aria-valuetext`.              |
| `showValue`    | `boolean`                             | no       | `true`              | Whether the readout renders in the centre.                          |
| `isDisabled`   | `boolean`                             | no       | `undefined`         | The disabled state; falls back to the field.                        |
| `isReadOnly`   | `boolean`                             | no       | `undefined`         | Keeps the value and refuses changes; falls back to the field.       |
| `name`         | `string`                              | no       | —                   | The hidden input's name.                                            |
| `id`           | `string`                              | no       | —                   | The control's id; auto-filled from the surrounding field.           |

## Emits

| Event               | Signature                               | Meaning                                              |
| ------------------- | --------------------------------------- | ---------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: number];` | Fires when the reader turns the dial, the new value. |

## Slots

None declared.

## Exposed handle

`{ el }` — the dial element.

## Verification

- [KnobInput.dom.test.ts](../../../../tests/unit/presentation/forms/KnobInput.dom.test.ts).
