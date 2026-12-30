# ColorInput

Renders a hex text field with a live swatch, committing on blur or Enter and reverting an unparseable draft.

Source: [ColorInput.vue](ColorInput.vue).

Public import: `import { ColorInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- A blur or Enter commits an edited text as `#rrggbb`, or `#rrggbbaa` with `hasAlpha`; three and four digits and a missing `#` are fine, and an empty field commits `null`. Tabbing through commits nothing, whatever the held text.
- Text that is no hex, and an edit the owner declines, give way to the held colour.
- The field lays out left to right in every page, as a hex reads.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop           | Type                 | Required | Default     | Meaning                                                                      |
| -------------- | -------------------- | -------- | ----------- | ---------------------------------------------------------------------------- |
| `size`         | `InputSize`          | no       | —           | The control size.                                                            |
| `border`       | `InputBorder`        | no       | —           | The border weight.                                                           |
| `ring`         | `InputRing`          | no       | —           | The focus-ring weight.                                                       |
| `modelValue`   | `string \| null`     | no       | —           | The committed hex, controlled. The `v-model` binding target.                 |
| `defaultValue` | `string \| null`     | no       | —           | The initial hex when uncontrolled.                                           |
| `swatchShape`  | `'square' \| 'circle'` | no    | `'square'`  | The swatch outline shape shown inside the field.                             |
| `hasAlpha`     | `boolean`            | no       | `false`     | Whether a committed hex keeps its alpha channel (`#RRGGBBAA`).               |
| `id`           | `string`             | no       | —           | The control's id. Auto-filled from the surrounding field when omitted.       |
| `isDisabled`   | `boolean`            | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.      |
| `isReadOnly`   | `boolean`            | no       | `undefined` | Keeps the value and refuses changes. Falls back to the surrounding field's.  |
| `isRequired`   | `boolean`            | no       | `undefined` | The required state. Falls back to the surrounding field's `isRequired`.      |
| `isInvalid`    | `boolean`            | no       | `undefined` | The invalid surface and `aria-invalid`. Falls back to the field's.           |

## Emits

| Event               | Signature                                       | Meaning                                                                        |
| ------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------ |
| `update:modelValue` | `'update:modelValue': [value: string \| null];` | Fires when the reader commits a new hex on blur or Enter — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Behaviour: [ColorControls.dom.test.ts](../../../../tests/unit/presentation/forms/ColorControls.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.

Native input attributes and event listeners (including `name`, `form`, `autocomplete`, `onBlur`, `onInput` and keyboard/composition/clipboard events) are represented in the public props type. They remain fallthrough attrs at runtime. Canonical model value, visual size, fixed native type and declared Temporal bounds retain component ownership. Autocomplete accepts its native extensible token string.
