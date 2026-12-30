# ListboxPickerItem

Renders one row to pick, with a check, checkbox, radio or dot as its mark.

Source: [ListboxPickerItem.vue](ListboxPickerItem.vue).

Public import: `import { ListboxPickerItem } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `ListboxPicker`.
- Attributes and `class` reach the row; a prevented click picks nothing. The highlight follows the pointer.
- The row is 32px high under a fine pointer and at least 44px under a coarse one; every picker's rows share that recipe.

## Props

| Prop         | Type                     | Required | Default                | Meaning                                                       |
| ------------ | ------------------------ | -------- | ---------------------- | ------------------------------------------------------------- |
| `value`      | `unknown`                | yes      | —                      | The value a pick sets, compared with the listbox's `isEqual`. |
| `searchText` | `string`                 | no       | the text the row shows | The text type-to-select matches.                              |
| `isDisabled` | `boolean`                | no       | `false`                | Whether the row is listed but cannot be picked.               |
| `indicator`  | `ListboxPickerIndicator` | no       | the listbox's          | The mark of the picked row.                                   |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                                            |
| --------- | -------------------- | ------------------------------------------------------------------ |
| `default` | `default(): unknown` | The content of the row, between a leading mark and a trailing one. |

## Exposed handle

`{ el }`: the rendered row.

## Verification

- [ListboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ListboxPicker.dom.test.ts), [RegistryOrder.dom.test.ts](../../../../tests/unit/presentation/forms/RegistryOrder.dom.test.ts), [FormTouchTargets.browser.test.ts](../../../../tests/unit/presentation/forms/FormTouchTargets.browser.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
