# GradientPicker

Renders a live gradient preview over editors for its kind, angle and colour stops.

Source: [GradientPicker.vue](GradientPicker.vue).

Public import: `import { GradientPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- A box for the angle or a position waits while it is empty or half typed, and shows its number again once the reader leaves it.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop           | Type                  | Required | Default     | Meaning                                                                                                 |
| -------------- | --------------------- | -------- | ----------- | ------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `GradientPickerValue` | no       | `undefined` | The gradient, controlled. The `v-model` binding target.                                                 |
| `defaultValue` | `GradientPickerValue` | no       | `undefined` | The initial gradient when uncontrolled. Default a two-stop linear one at 90°.                           |
| `isDisabled`   | `boolean`             | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.                                 |
| `isReadOnly`   | `boolean`             | no       | `undefined` | Keeps the gradient and refuses changes; the fields stay focusable. Falls back to the surrounding field. |
| `name`         | `string`              | no       | —           | The hidden input name; the hidden input emits the CSS string.                                           |
| `id`           | `string`              | no       | —           | The control's id. Auto-filled from the surrounding field when omitted.                                  |

## Emits

| Event               | Signature                                            | Meaning                                                                       |
| ------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: GradientPickerValue];` | Fires when the reader edits the kind, angle or any stop — the `v-model` half. |

## Slots

None declared.

## Types

`GradientPickerValue` is `{ kind, angle, stops }`, `GradientPickerStop` is `{ color, position }`. `GradientKind` holds `Linear`, `Radial` and `Conic`. `gradientToCss(gradient)` writes the CSS value the hidden input submits.

## Anatomy

The root `group` (the field's id, name and messages) holds a segmented [ToggleGroup](../toggleGroup/ToggleGroup.spec.md) for the kind, an angle field (not for a radial gradient), a preview bar, one row per stop (colour, hex text, position, remove), the add button and the CSS value.

The colour field reads six hex digits only: it shows a short or translucent hex as its opaque long form and black for any other CSS colour, which the text field keeps. Hex text and the CSS value read left to right in every page.

A press on the pressed kind keeps it. A gradient keeps at least two stops. A number field's value is kept in range: 0–360 for the angle, 0–100 for a position.

## Accessible names

`GradientPicker.gradientKind`, `linear`, `radial`, `conic`, `angle`, `stopColor`, `stopColorHex`, `stopPosition`, `removeStop`, `addStop`.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Behaviour: [GradientPicker.dom.test.ts](../../../../tests/unit/presentation/forms/GradientPicker.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.

Read-only: text and number fields take the native `readonly`, the colour fields and kind buttons stay focusable but ignore activation, and the add and remove actions stay unavailable; the group is described as "Read only" and takes the muted surface.
