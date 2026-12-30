# ColorArea

Renders a saturation and brightness square, dragged or stepped as one slider per axis.

Source: [ColorArea.vue](ColorArea.vue).

Public import: `import { ColorArea } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Saturation and brightness are two controlled models, each `0..1`: `saturation` / `update:saturation` and `value` / `update:value`, seeded by their `default*` props (default 1). Only the axis that changed is emitted.
- A primary press picks both values under it, focuses the saturation slider and drags until release, wherever the pointer goes. A pointer pressed elsewhere changes nothing; a square with no size emits nothing.
- Each axis is a hidden `slider` with its own name: arrows move by `step`, Shift+arrows and Page Up / Page Down by ten steps, Home and End go to 0 and 1. Saturation grows to the right in every direction, as the square's gradient does.
- Disabled, read-only and invalid states and the id fall back to the surrounding `Field`. A disabled square takes no pointer and its sliders leave the tab order; a read-only one stays focusable and draws a muted, flat handle.
- The square is a `group` named by the caller's `aria-label`, else the field's label, else the localized `ColorArea.label`.
- Native form reset requests both seeds through the same events. With a `name` two hidden inputs submit the saturation, then the brightness.

## Props

| Prop                | Type      | Required | Default     | Meaning                                                 |
| ------------------- | --------- | -------- | ----------- | ------------------------------------------------------- |
| `hue`               | `number`  | no       | `0`         | The hue the square is tinted with, 0–360.               |
| `saturation`        | `number`  | no       | —           | The saturation, controlled. The `v-model:saturation`.   |
| `defaultSaturation` | `number`  | no       | `1`         | The initial saturation when uncontrolled.               |
| `value`             | `number`  | no       | —           | The brightness, controlled. The `v-model:value`.        |
| `defaultValue`      | `number`  | no       | `1`         | The initial brightness when uncontrolled.               |
| `step`              | `number`  | no       | `0.01`      | The arrow-key step.                                     |
| `id`                | `string`  | no       | —           | The square's id; auto-filled from the surrounding field. |
| `isDisabled`        | `boolean` | no       | `undefined` | The disabled state; falls back to the field.            |
| `isReadOnly`        | `boolean` | no       | `undefined` | Keeps both values and refuses changes.                  |
| `name`              | `string`  | no       | —           | The hidden inputs' shared name.                         |

## Emits

| Event               | Signature                               | Meaning                     |
| ------------------- | --------------------------------------- | --------------------------- |
| `update:saturation` | `'update:saturation': [value: number];` | Fires with a new saturation. |
| `update:value`      | `'update:value': [value: number];`      | Fires with a new brightness. |

## Slots

None declared.

## Exposed handle

`{ el }` — the square element.

## Verification

- [ColorControls.dom.test.ts](../../../../tests/unit/presentation/forms/ColorControls.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts).
