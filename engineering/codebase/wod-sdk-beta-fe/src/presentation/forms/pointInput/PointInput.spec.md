# PointInput

Renders a surface with a handle that picks a point on two axes, dragged or stepped with the keyboard.

Source: [PointInput.vue](PointInput.vue).

Public import: `import { PointInput } from '@wod-sdk-beta/fe/presentation/forms';`.

A consumer that does not import the SDK stylesheet imports
`@wod-sdk-beta/fe/presentation/forms/point-input/styles.css` beside its own Tailwind and semantic tokens.

## Contract

- The value is `{ x, y }`, each a fraction of the surface from its top-left corner. `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper; a point outside `0..1` is shown on the edge and never emitted for.
- Disabled, read-only and invalid states and the id fall back to the surrounding `Field`. A disabled input leaves the tab order; a read-only one stays focusable, keeps its point and takes the read-only look.
- The accessible name is the caller's `aria-label`, else the field's label, else the localized `PointInput.label`.
- Native form reset requests the default through the value owner. With a `name` two hidden inputs submit `x`, then `y`.
- Attributes, `class` and `style` reach the surface; `form` names the form it resets with.

## Props

| Prop              | Type              | Required | Default              | Meaning                                                                          |
| ----------------- | ----------------- | -------- | -------------------- | -------------------------------------------------------------------------------- |
| `modelValue`      | `PointInputValue` | no       | —                    | The point, controlled. The `v-model` binding target.                             |
| `defaultValue`    | `PointInputValue` | no       | `{ x: 0.5, y: 0.5 }` | The initial point when uncontrolled.                                             |
| `step`            | `number`          | no       | `0.01`               | The distance an arrow key moves; a step that is no positive number falls back.   |
| `backgroundImage` | `string`          | no       | —                    | The URL of the image drawn behind the point.                                     |
| `id`              | `string`          | no       | —                    | The control's id; auto-filled from the surrounding field.                        |
| `isDisabled`      | `boolean`         | no       | `undefined`          | The disabled state; falls back to the field.                                     |
| `isReadOnly`      | `boolean`         | no       | `undefined`          | Keeps the point and refuses changes; falls back to the field.                    |
| `name`            | `string`          | no       | —                    | The hidden inputs' shared name.                                                  |

## Emits

| Event               | Signature                                        | Meaning                                        |
| ------------------- | ------------------------------------------------ | ---------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: PointInputValue];` | Fires when the point changes.                  |
| `interaction-start` | `'interaction-start': [];`                       | Fires when a drag or a held key starts.        |
| `interaction-end`   | `'interaction-end': [];`                         | Fires once when that gesture ends, never else. |

## Slots

None declared.

## Exposed handle

`{ el }` — the surface element.

## Interaction

- A primary press picks the point under it, focuses the surface and drags until release, wherever the pointer goes; a second finger is ignored meanwhile.
- Left and right arrows move `x`, up and down arrows and Page Up / Page Down move `y`. Shift and the Page keys move ten steps. Home takes the top-left corner, End the bottom-right one.
- The surface is a `slider` whose `aria-valuenow` is the horizontal percentage and whose `aria-valuetext` carries both.
- A drag ends on its release or when the browser takes the pointer; a held key on its release or on blur.
- Both axes keep their screen direction right to left.

## Verification

- [PointInput.dom.test.ts](../../../../tests/unit/presentation/forms/PointInput.dom.test.ts).
