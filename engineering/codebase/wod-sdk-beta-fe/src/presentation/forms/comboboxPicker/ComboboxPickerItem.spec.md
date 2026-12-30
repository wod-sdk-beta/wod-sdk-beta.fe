# ComboboxPickerItem

Renders one row to pick, with a tick while it is the picked one.

Source: [ComboboxPickerItem.vue](ComboboxPickerItem.vue).

Public import: `import { ComboboxPickerItem } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `ComboboxPickerContent`. The row shows its `label` unless its slot does; the label fills the box on a pick.
- Attributes and `class` reach the row. Under a coarse pointer it is at least 44px high.

## Props

| Prop         | Type               | Required | Default   | Meaning                                          |
| ------------ | ------------------ | -------- | --------- | ------------------------------------------------ |
| `value`      | `string \| number` | yes      | —         | The value a pick sets.                           |
| `label`      | `string \| number` | no       | the value | The text of the row, and of the box once picked. |
| `isDisabled` | `boolean`          | no       | `false`   | Whether the row is listed but cannot be picked.  |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                          |
| --------- | --------------------- | ------------------------------------------------ |
| `default` | `default?(): unknown` | The content of the row, richer than its `label`. |

## Exposed handle

`{ el }`: the rendered row.

## Verification

- [ComboboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ComboboxPicker.dom.test.ts), [OptionPickerDefects.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPickerDefects.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
