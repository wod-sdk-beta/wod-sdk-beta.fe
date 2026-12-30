# ColorSliderInput

Renders a track for one hue, saturation, value or alpha channel, dragged or stepped as a slider.

Source: [ColorSliderInput.vue](ColorSliderInput.vue).

Public import: `import { ColorSliderInput, ColorChannel } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value uses the shared controlled-state helper: `modelValue` / `update:modelValue`, seeded by `defaultValue`. A hue runs `0..360`, the other channels `0..1`; a supplied value is shown inside that range and is never emitted for.
- A primary press picks the value under it, focuses the track and drags until release, wherever the pointer goes. A pointer pressed elsewhere changes nothing.
- The track runs left to right in every direction, as its gradient does: ArrowRight and ArrowUp raise the value, ArrowLeft and ArrowDown lower it.
- Arrow keys step by `step`, Shift+arrows and Page Up / Page Down by ten steps; a hue wraps around, a fraction stops at its end. Home and End go to the two ends of the track.
- Disabled, read-only and invalid states and the id fall back to the surrounding `Field`. A disabled slider leaves the tab order; a read-only one stays focusable and draws a muted, flat handle.
- The accessible name is the caller's `aria-label`, else the field's label, else the localized channel name (`ColorSliderInput.hue`, `.saturation`, `.value`, `.alpha`).
- `aria-valuetext` reads a hue in degrees and the other channels in percent.
- Attributes and `class` reach the wrapper; `id` and the name go to the track, which is the `slider`.
- Native form reset requests the seed through the value owner. With a `name` the channel value submits.

## Props

| Prop           | Type           | Required | Default              | Meaning                                                      |
| -------------- | -------------- | -------- | -------------------- | ------------------------------------------------------------ |
| `channel`      | `ColorChannel` | no       | `'hue'`              | The channel the track drives.                                |
| `modelValue`   | `number`       | no       | —                    | The channel value, controlled. The `v-model` binding target. |
| `defaultValue` | `number`       | no       | `0`                  | The initial value when uncontrolled.                         |
| `color`        | `Hsv`          | no       | pure red             | The colour the non-hue gradients are built from.             |
| `step`         | `number`       | no       | `1` hue, else `0.01` | The arrow-key step.                                          |
| `id`           | `string`       | no       | —                    | The track's id; auto-filled from the surrounding field.      |
| `isDisabled`   | `boolean`      | no       | `undefined`          | The disabled state; falls back to the field.                 |
| `isReadOnly`   | `boolean`      | no       | `undefined`          | Keeps the value and refuses changes.                         |
| `name`         | `string`       | no       | —                    | The hidden input's name, which submits the channel value.    |

`Hsv` comes from `@wod-sdk-beta/fe/domain/color`.

## Emits

| Event               | Signature                               | Meaning                                           |
| ------------------- | --------------------------------------- | ------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: number];` | Fires when the handle lands on a new channel value. |

## Slots

None declared.

## Exposed handle

`{ el }` — the wrapper element.

## Verification

- [ColorControls.dom.test.ts](../../../../tests/unit/presentation/forms/ColorControls.dom.test.ts).
