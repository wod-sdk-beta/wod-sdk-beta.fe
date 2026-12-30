# CellEditor

Renders the control that edits the active cell of a `DataGridEditor`, focused as it opens.

Source: [CellEditor.vue](CellEditor.vue).

Internal: not exported.

## Contract

- Rendered by a `DataGridEditorRow` in the active cell, and takes the keyboard as it mounts.
- It reports the draft and the keys that end it; the grid decides what becomes of them.
- A number the browser cannot read, such as a lone minus, never commits: Enter and Tab keep the editor open and mark it `aria-invalid` until it reads as a number or is empty, and leaving the cell drops the edit.
- Keys of an input method in progress are ignored, Safari's confirming key included (`KeyExtensions.isComposing`).

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                            | Touch change                                                                                                    | Kind      |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------- |
| editor field and native `<select>` | 14px → 16px text (`pointer-coarse:text-base`), so iOS never zooms the page into it on focus; the 28px box stays | text size |

## Props

| Prop         | Type                                  | Required | Default                       | Meaning                                                     |
| ------------ | ------------------------------------- | -------- | ----------------------------- | ----------------------------------------------------------- |
| `modelValue` | `string`                              | yes      | —                             | The text under edit.                                        |
| `label`      | `string`                              | yes      | —                             | The accessible name: the column's heading.                  |
| `type`       | `DataGridEditorCellType`              | no       | `DataGridEditorCellType.Text` | The kind of value, which picks the control. Default `text`. |
| `options`    | `ReadonlyArray<DataGridEditorOption>` | no       | —                             | The choices of a `select` cell.                             |

## Emits

| Event               | Payload                                      | Meaning                                                                     |
| ------------------- | -------------------------------------------- | --------------------------------------------------------------------------- |
| `update:modelValue` | `[value: string]`                            | Fires when the reader types or picks a value, with the text.                |
| `commit`            | `[move?: DataGridEditorMove, text?: string]` | Fires when the edit is done, with where the cursor goes and the fresh text. |
| `cancel`            | `[]`                                         | Fires when the reader drops the edit.                                       |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [DataGridEditor.dom.test.ts](../../../../tests/unit/presentation/forms/DataGridEditor.dom.test.ts), [UnreadableInput.browser.test.ts](../../../../tests/unit/presentation/forms/UnreadableInput.browser.test.ts) (unreadable numbers).
