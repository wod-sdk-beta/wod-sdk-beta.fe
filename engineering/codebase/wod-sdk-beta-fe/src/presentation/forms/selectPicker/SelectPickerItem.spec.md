# SelectPickerItem

Renders one row to pick, hidden while it misses the panel's search.

Source: [SelectPickerItem.vue](SelectPickerItem.vue).

Public import: `import { SelectPickerItem } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `SelectPickerContent`. For a plain list, pass `options` to the root instead of looping over items.
- The row hides while its text misses the search. Inside a closed panel's detached mount it registers its option and renders nothing.
- Attributes and `class` reach the row. Under a coarse pointer it is at least 44px high.

## Props

| Prop         | Type               | Required | Default   | Meaning                                                     |
| ------------ | ------------------ | -------- | --------- | ----------------------------------------------------------- |
| `value`      | `unknown`          | yes      | —         | The value a pick sets.                                      |
| `label`      | `string \| number` | yes      | —         | The text of the row, and of the closed control once picked. |
| `searchText` | `string`           | no       | the label | The text a search and type-to-select match.                 |
| `isDisabled` | `boolean`          | no       | `false`   | Whether the row is listed but cannot be picked.             |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                          |
| --------- | --------------------- | ------------------------------------------------ |
| `default` | `default?(): unknown` | The content of the row, richer than its `label`. |

## Exposed handle

No explicit exposed handle.

## Verification

- [SelectRegistry.dom.test.ts](../../../../tests/unit/presentation/forms/SelectRegistry.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
