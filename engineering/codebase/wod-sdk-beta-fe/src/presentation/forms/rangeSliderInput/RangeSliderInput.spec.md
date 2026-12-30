# RangeSliderInput

Renders a track with two thumbs that edit one numeric range, dragged or stepped with the keyboard.

Source: [RangeSliderInput.vue](RangeSliderInput.vue).

Public import: `import { RangeSliderInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The range uses the shared controlled-state helper: `modelValue` / `update:modelValue`, seeded by `defaultValue` (default `[min, max]`).
- `update:modelValue` fires on every change during a drag; `commit` fires once when a drag that changed the range ends and after each key step, with the requested range even before a controlled caller applies it.
- A supplied range is shown ordered, clamped to the bounds and snapped to `step`; the component never emits for that normalization.
- The thumbs never cross: the start stays at or below `end - minDistance`. Keep `minDistance` a multiple of `step`.
- Disabled and read-only fall back to the surrounding form control. With `name`, two hidden inputs submit the start then the end; disabled omits them and read-only keeps them. `form` names the form they belong to.
- A read-only slider keeps its thumbs focusable: a default cursor, a muted fill and thumb border, and a 1px neutral focus ring.
- Native form reset requests the seed through the value owner.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop           | Type                        | Required | Default             | Meaning                                                                   |
| -------------- | --------------------------- | -------- | ------------------- | ------------------------------------------------------------------------- |
| `modelValue`   | `RangeSliderValue`          | no       | `undefined`         | The range, controlled. The `v-model` binding target.                      |
| `defaultValue` | `RangeSliderValue`          | no       | `[min, max]`        | The initial range when uncontrolled.                                      |
| `min`          | `number`                    | no       | `0`                 | The lower bound.                                                          |
| `max`          | `number`                    | no       | `100`               | The upper bound.                                                          |
| `step`         | `number`                    | no       | `1`                 | The arrow-key and snapping step; a non-positive step falls back to 1.     |
| `largeStep`    | `number`                    | no       | a tenth of the span | The Page Up / Page Down and Shift+arrow step.                             |
| `minDistance`  | `number`                    | no       | `0`                 | The smallest gap kept between the thumbs.                                 |
| `size`         | `ControlSize`               | no       | `'md'`              | The track and thumb scale.                                                |
| `formatValue`  | `(value: number) => string` | no       | —                   | The thumbs' `aria-valuetext`.                                             |
| `startLabel`   | `string`                    | no       | `"Minimum"`         | The start thumb's name; localized `RangeSliderInput.startLabel`.          |
| `endLabel`     | `string`                    | no       | `"Maximum"`         | The end thumb's name; localized `RangeSliderInput.endLabel`.              |
| `name`         | `string`                    | no       | —                   | The hidden inputs' shared name.                                           |
| `id`           | `string`                    | no       | —                   | The group's id; auto-filled from `FormControl` context.                   |
| `isDisabled`   | `boolean`                   | no       | `undefined`         | The disabled state; falls back to the form control.                       |
| `isReadOnly`   | `boolean`                   | no       | `undefined`         | Prevents changes while keeping the value; falls back to the form control. |

## Emits

| Event               | Signature                                         | Meaning                                                                |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: RangeSliderValue];` | Fires on every change while a thumb moves — the `v-model` half.        |
| `commit`            | `commit: [value: RangeSliderValue];`              | Fires once a drag or a key changed the range, with the settled range.  |

## Slots

None declared.

## Exposed handle

`{ el }` — the group element.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
- Focused tests: [RangeSliderInput.dom.test.ts](../../../../tests/unit/presentation/forms/RangeSliderInput.dom.test.ts) — thumb bounds, keyboard steps, dragging, RTL, controlled requests, snapping, inactive states, form data and localization, thumbs at one value, presses that change nothing, declined drags, two pointers and lost capture.

## Interaction guarantees

- The root is a `role="group"` named by the field label; each thumb is a `role="slider"` whose `aria-valuemin` and `aria-valuemax` follow the other thumb.
- Arrow keys step by `step` (the inline-end arrow and ArrowUp increase), Shift+arrows and Page Up / Page Down by `largeStep`, Home / End to the reachable edge.
- A press on the track moves the nearer thumb there, focuses it and drags it until release, wherever the pointer goes; a second finger is ignored meanwhile; of two thumbs at one value the one on the side of the press moves, and at an end of the track the one that can.
- Right to left, the track fills from the right and the inline-end arrow is ArrowLeft.
