# ListboxPickerGroup

Renders a heading over some of the rows, which names them as a group.

Source: [ListboxPickerGroup.vue](ListboxPickerGroup.vue).

Public import: `import { ListboxPickerGroup } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Place it around some of the rows. It serves the rows of a `SelectPicker`, a `MultiSelectPicker` and a `ComboboxPicker` too. The heading names the group for assistive technology; with no `label` the group has no name.
- Attributes and `class` reach the group.

## Props

| Prop    | Type               | Required | Default | Meaning                                                           |
| ------- | ------------------ | -------- | ------- | ----------------------------------------------------------------- |
| `label` | `string \| number` | no       | —       | The heading over the rows. The `label` slot carries a richer one. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                    |
| --------- | -------------------- | ------------------------------------------ |
| `default` | `default(): unknown` | The rows of the group.                     |
| `label`   | `label?(): unknown`  | The heading, richer than the `label` prop. |

## Exposed handle

No explicit exposed handle.

## Verification

- [ListboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ListboxPicker.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
