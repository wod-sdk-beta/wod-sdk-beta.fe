# ColorWheelInput

Renders a hue ring whose handle is dragged around it or stepped as a slider.

Source: [ColorWheelInput.vue](ColorWheelInput.vue).

Public import: `import { ColorWheelInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The hue uses the shared controlled-state helper: `modelValue` / `update:modelValue`, seeded by `defaultValue` (default 0). A requested hue is always in `0..360`; a supplied one is shown round the circle and never emitted for. `aria-valuetext` reads it in degrees.
- A primary press takes the angle under it, focuses the wheel and drags until release, wherever the pointer goes. A pointer pressed elsewhere changes nothing.
- ArrowUp and ArrowRight raise the hue, ArrowDown and ArrowLeft lower it, Shift+arrows and Page Up / Page Down move ten steps, past either end it goes round; Home is 0, End is 359.
- Disabled, read-only and invalid states and the id fall back to the surrounding `Field`. A disabled wheel takes no pointer and leaves the tab order; a read-only one stays focusable and draws a muted, flat handle.
- The accessible name is the caller's `aria-label`, else the field's label, else the localized `ColorWheelInput.label`.
- The ring's mask sits on its own layer, so the focus ring around the wheel stays visible.
- Native form reset requests the seed through the value owner. With a `name` the hue submits.

## Props

| Prop           | Type      | Required | Default     | Meaning                                                 |
| -------------- | --------- | -------- | ----------- | ------------------------------------------------------- |
| `modelValue`   | `number`  | no       | —           | The hue, controlled. The `v-model` binding target.      |
| `defaultValue` | `number`  | no       | `0`         | The initial hue when uncontrolled.                      |
| `size`         | `number`  | no       | `200`       | The outer diameter in pixels.                           |
| `thickness`    | `number`  | no       | `30`        | The ring's thickness in pixels.                         |
| `step`         | `number`  | no       | `1`         | The arrow-key step in degrees.                          |
| `id`           | `string`  | no       | —           | The wheel's id; auto-filled from the surrounding field. |
| `isDisabled`   | `boolean` | no       | `undefined` | The disabled state; falls back to the field.            |
| `isReadOnly`   | `boolean` | no       | `undefined` | Keeps the hue and refuses changes.                      |
| `name`         | `string`  | no       | —           | The hidden input's name, which submits the hue.         |

## Emits

| Event               | Signature                             | Meaning                              |
| ------------------- | ------------------------------------- | ------------------------------------ |
| `update:modelValue` | `'update:modelValue': [hue: number];` | Fires when the handle lands on a hue. |

## Slots

None declared.

## Exposed handle

`{ el }` — the wheel element.

## Verification

- [ColorControls.dom.test.ts](../../../../tests/unit/presentation/forms/ColorControls.dom.test.ts).
