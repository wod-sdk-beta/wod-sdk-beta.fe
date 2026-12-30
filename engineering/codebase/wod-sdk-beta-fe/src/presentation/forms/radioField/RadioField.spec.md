# RadioField

Renders one answer of a [RadioGroup](../radioGroup/RadioGroup.spec.md) as a plain row: a radio, its label and an optional description; use [ChoiceCard](../choiceCard/ChoiceCard.spec.md) for a card.

Source: [RadioField.vue](RadioField.vue).

Public import: `import { RadioField } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The control is named by its label text alone and described by its description: with a description, the input carries `aria-labelledby` (the surrounding `Field`'s label, then the label text) and `aria-describedby` (the surrounding `Field`'s messages, the description, then the caller's). The wrapping `<label>` stays the click target, so a click on the description still toggles the control. A caller `aria-label` or `aria-labelledby` keeps the name; without a description nothing is added. Query the control by its label alone.
- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The row is a [ChoiceFieldLayout](../ChoiceFieldLayout.spec.md), wired by [useChoiceItem](../UseChoiceItem.spec.md).
- Inside a `RadioGroup` the item takes the group's selection, `name`, `form`, disabled, read-only, required and invalid state. Its own `isDisabled` and `isReadOnly` add to the group's and cannot undo them.
- Under a coarse pointer the `<label>` keeps its box and takes an invisible hit area of at least 44 x 44px (`CoarseHitArea`), so the row does not grow. A group whose rows sit closer than 44px sets `--coarse-hit-gap` to its gap, so neighbouring rows never share a tap.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element       | Touch change                                                  | Kind     |
| ------------- | ------------------------------------------------------------- | -------- |
| `<label>` row | none: no padding is added; an invisible hit area reaches 44px | hit area |

## Props

Inherited contracts: `extends RadioInputProps`. These members remain part of the component surface.

| Prop           | Type                      | Required | Default | Meaning                                                                                                |
| -------------- | ------------------------- | -------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `label`        | `string \| number`        | no       | —       | The right-side label. Fill the `label` slot instead for richer content.                                |
| `description`  | `string \| number`        | no       | —       | The smaller helper / description below. Fill the `description` slot for richer content.                |
| `wrapperClass` | `HTMLAttributes['class']` | no       | —       | Classes of the `<label>` row. A `class` reaches the radio.                                             |
| `value`        | `string`                  | no       | —       | The value the radio submits (`on` without one), and its key in a surrounding `RadioGroup`'s selection. |

## Emits

None declared.

## Slots

| Slot          | Signature                  | Meaning                                              |
| ------------- | -------------------------- | ---------------------------------------------------- |
| `label`       | `label?(): unknown;`       | The label, richer than the `label` prop.             |
| `description` | `description?(): unknown;` | The description, richer than the `description` prop. |

## Exposed handle

`{ el }`: the native `<input>`; `null` before mount.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Names and descriptions: [ChoiceNames.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceNames.dom.test.ts).
- Submitted values and locks: [ChoiceSubmission.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceSubmission.dom.test.ts), [ChoiceLocks.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
