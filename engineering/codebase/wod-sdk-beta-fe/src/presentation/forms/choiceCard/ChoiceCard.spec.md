# ChoiceCard

Renders one answer of a [RadioGroup](../radioGroup/RadioGroup.spec.md) as a whole clickable card with a title, a description and an icon; use [RadioField](../radioField/RadioField.spec.md) for a plain row.

Source: [ChoiceCard.vue](ChoiceCard.vue).

Public import: `import { ChoiceCard } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The control is named by its label text alone and described by its description: with a description, the input carries `aria-labelledby` (the surrounding `Field`'s label, then the label text) and `aria-describedby` (the surrounding `Field`'s messages, the description, then the caller's). The wrapping `<label>` stays the click target, so a click on the description still toggles the control. A caller `aria-label` or `aria-labelledby` keeps the name; without a description nothing is added. Query the control by its label alone.
- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- It is wired by [useChoiceItem](../UseChoiceItem.spec.md): inside a `RadioGroup` the card takes the group's selection, `name` and locks.
- The radio stands at the card's inline end, so the card mirrors right to left. A read-only card shows the default cursor.

## Props

Inherited contracts: `extends Omit<RadioInputProps, 'size'>`. These members remain part of the component surface.

| Prop          | Type               | Required | Default | Meaning                                                                                                |
| ------------- | ------------------ | -------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `label`       | `string \| number` | no       | —       | The card title. Fill the `label` slot instead for richer content.                                      |
| `description` | `string \| number` | no       | —       | The description under the title. Fill the `description` slot for richer content.                       |
| `icon`        | `IconAdapter`      | no       | —       | The icon beside the title, drawn at 16, 18 or 20px by size. The `icon` slot replaces it.               |
| `size`        | `ControlSize`      | no       | `'md'`  | The card's padding and type size: `sm`, `md` or `lg`.                                                  |
| `value`       | `string`           | no       | —       | The value the radio submits (`on` without one), and its key in a surrounding `RadioGroup`'s selection. |

## Emits

None declared.

## Slots

| Slot          | Signature                  | Meaning                                              |
| ------------- | -------------------------- | ---------------------------------------------------- |
| `label`       | `label?(): unknown;`       | The label, richer than the `label` prop.             |
| `description` | `description?(): unknown;` | The description, richer than the `description` prop. |
| `icon`        | `icon?(): unknown;`        | The icon, in place of the `icon` prop's.             |

## Exposed handle

`{ el }`: the native `<input>`; `null` before mount.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Names and descriptions: [ChoiceNames.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceNames.dom.test.ts).
- Submitted values and locks: [ChoiceSubmission.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceSubmission.dom.test.ts), [ChoiceLocks.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
