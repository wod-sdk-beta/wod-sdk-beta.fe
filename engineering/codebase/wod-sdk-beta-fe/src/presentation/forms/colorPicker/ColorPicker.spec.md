# ColorPicker

Renders a trigger opening a panel with a saturation/value area, hue and alpha sliders, a hex field and presets.

Source: [ColorPicker.vue](ColorPicker.vue).

Public import: `import { ColorPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop             | Type                           | Required | Default     | Meaning                                                                     |
| ---------------- | ------------------------------ | -------- | ----------- | --------------------------------------------------------------------------- |
| `modelValue`     | `string \| null`               | no       | —           | The selected hex, controlled. The `v-model` binding target.                 |
| `defaultValue`   | `string \| null`               | no       | `'#3b82f6'` | The initial hex when uncontrolled.                                          |
| `hasAlpha`       | `boolean`                      | no       | `false`     | Whether the committed hex keeps its alpha channel, with the alpha slider.   |
| `presets`        | `ReadonlyArray<string>`        | no       | —           | The preset palette under the panel; omitted or empty hides the row.         |
| `triggerSize`    | `'xs' \| 'sm' \| 'md' \| 'lg'` | no       | `'md'`      | The size step of the built-in trigger's swatch.                             |
| `triggerVariant` | `ColorPickerTriggerVariant`    | no       | `'full'`    | `full` (swatch and hex), `swatch` (a bare swatch) or `value` (hex only).    |
| `isDisabled`     | `boolean`                      | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.     |
| `isReadOnly`     | `boolean`                      | no       | `undefined` | Keeps the colour and refuses changes. Falls back to the surrounding field's. |
| `name`           | `string`                       | no       | —           | The hidden input's name, which submits the hex.                             |
| `id`             | `string`                       | no       | —           | The trigger's id. Auto-filled from the surrounding field when omitted.      |

## Emits

| Event               | Signature                                       | Meaning                                                                                      |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: string \| null];` | Fires when the reader commits a color from the panel or the preset row — the `v-model` half. |

## Slots

| Slot      | Meaning                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------- |
| `trigger` | A custom trigger: one focusable element. It takes the popover wiring and the read-only marks, no more.    |

## Exposed handle

`{ el }`, the trigger element.

## Anatomy

The built-in trigger is a [PickerTrigger](../PickerTrigger.spec.md) around the picker's own button or swatch: it carries the field's id, label, messages and state. The panel holds a [ColorArea](../colorArea/ColorArea.spec.md), the hue and alpha [ColorSliderInput](../colorSliderInput/ColorSliderInput.spec.md)s, a [ColorInput](../colorInput/ColorInput.spec.md) and the preset [ColorSwatchPicker](../colorSwatchPicker/ColorSwatchPicker.spec.md), which take only the locks of the field.

## Accessible names

`ColorPicker.pickAColor` (a built-in trigger nothing else names), `colorPicker` (the panel), `hue`, `alpha`, `hexColor`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Behaviour: [ColorControls.dom.test.ts](../../../../tests/unit/presentation/forms/ColorControls.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Controlled hex alpha replaces the previous alpha. The panel keeps its hue and saturation while they encode to the held hex, and its hue through every grey, which has none of its own; turning the hue of a grey reports nothing. A colour the owner declines puts the panel back on the held one. Read-only inherits Field context and prevents picker changes while its named native value remains successful.

Applies to every built-in trigger and to a custom `trigger` slot (which receives `data-readonly` and the description).

Read-only: the trigger stays focusable (not `disabled`), shows the muted read-only look (see Field), never opens its panel and never changes the value; a `button` has no `aria-readonly`, so it is described as "Read only" and carries `data-readonly`. The hidden native mirror retains the value.
