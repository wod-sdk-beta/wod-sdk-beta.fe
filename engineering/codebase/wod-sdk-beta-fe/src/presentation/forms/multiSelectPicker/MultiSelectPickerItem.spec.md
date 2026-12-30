# MultiSelectPickerItem

Renders one row to pick or drop, hidden while it misses the panel's search.

Source: [MultiSelectPickerItem.vue](MultiSelectPickerItem.vue).

Public import: `import { MultiSelectPickerItem } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `MultiSelectPickerContent`. For a plain list, pass `options` to the root instead of looping over items.
- The row shows its `label` unless its slot does. It hides while its text misses the search, and inside a closed panel's detached mount it registers its option and renders nothing.
- Attributes and `class` reach the row. Under a coarse pointer it is at least 44px high.

## Props

| Prop         | Type               | Required | Default   | Meaning                                          |
| ------------ | ------------------ | -------- | --------- | ------------------------------------------------ |
| `value`      | `unknown`          | yes      | —         | The value a pick adds or removes.                |
| `label`      | `string \| number` | no       | the value | The text of the row, and of its tag once picked. |
| `searchText` | `string`           | no       | the label | The text a search and type-to-select match.      |
| `isDisabled` | `boolean`          | no       | `false`   | Whether the row is listed but cannot be picked.  |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                          |
| --------- | --------------------- | ------------------------------------------------ |
| `default` | `default?(): unknown` | The content of the row, richer than its `label`. |

## Exposed handle

No explicit exposed handle.

## Verification

- [MultiSelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/MultiSelectPickerOptions.dom.test.ts), [OptionPickerDefects.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPickerDefects.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
