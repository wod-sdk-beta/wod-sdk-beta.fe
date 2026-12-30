# DataGridEditor

Renders a grid whose cells the arrow keys walk; a click, Enter or F2 edits one in place, Escape drops the edit.

Source: [DataGridEditor.vue](DataGridEditor.vue).

Public import: `import { DataGridEditor } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The caller owns `rows`: an edit emits the changed cell and never changes a row.
- The grid is one tab stop. Arrows (following the reading direction), Home and End move between cells; Enter and F2 open an editor; Enter and Tab commit and move on; Escape drops the draft. Tab on the last column, and Shift+Tab, leave the grid.
- The cell of the cursor stays in view, and a closed editor hands the keyboard back to the grid. A control inside a cell keeps its own keys.
- A move of the cursor renders the two rows it touches, not the rest.
- A draft belongs to its row and column by key: it survives a reorder, and is dropped when the cell goes, changes from outside or becomes locked. No column's `accessor` is read for a cell that is not shown.
- An editor closed on the text it opened with emits nothing. A cleared number is empty, not zero. Text that is no number stays open and marked on Enter and Tab, and is dropped when the reader leaves the cell.
- A `select` edit emits the picked option's own `value`, a number as a number.
- A `select` cell shows the label of its value, and a `boolean` one says true or false to a screen reader.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included.
- The grid takes the focus, so it alone carries the field's id, name, description and invalid state, and the caller's `aria-label` or `aria-labelledby`. The other attributes go to the root, which is no group.

## Props

| Prop         | Type                                          | Required | Default                         | Meaning                                                                                         |
| ------------ | --------------------------------------------- | -------- | ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `columns`    | `ReadonlyArray<DataGridEditorColumn<T>>`      | yes      | `() => []`                      | The columns, in display order.                                                                  |
| `rows`       | `ReadonlyArray<T>`                            | yes      | `() => []`                      | The rows, owned by the caller.                                                                  |
| `getKey`     | `(row: T, index: number) => string \| number` | yes      | `(row: unknown) => String(row)` | Returns the stable key of a row, which keeps an open edit on its row while the rows move.       |
| `isCompact`  | `boolean`                                     | no       | —                               | Whether the cells take the tight padding. Default `false`.                                      |
| `isDisabled` | `boolean`                                     | no       | —                               | Blocks every interaction. Falls back to the surrounding field's `isDisabled`.                   |
| `isReadOnly` | `boolean`                                     | no       | —                               | Keeps the keyboard cursor but blocks edits. Falls back to the surrounding field's `isReadOnly`. |
| `id`         | `string`                                      | no       | —                               | The grid's id. Default the surrounding field's.                                                 |

## Emits

| Event        | Payload                                    | Meaning                                                                       |
| ------------ | ------------------------------------------ | ----------------------------------------------------------------------------- |
| `row-change` | `[row: T, colKey: string, value: unknown]` | Fires when an edit commits, with the row, the column's key and the new value. |

## Slots

| Slot     | Props                                                                             | Meaning                                                                                       |
| -------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `header` | `{ column: DataGridEditorColumn<T> }`                                             | Replaces a heading. Falls back to the column's `header`.                                      |
| `cell`   | `{ row: T; column: DataGridEditorColumn<T>; index: number; columnIndex: number }` | Replaces a cell that is not under edit. Falls back, also where it renders nothing, to the column's `cell`, then to its value. |

## Parts

A [DataGridEditorRow](DataGridEditorRow.spec.md) per row, with a [CellEditor](CellEditor.spec.md) in the cell under edit.

## Exposed handle

`{ el }`: the rendered root, which scrolls the table.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [DataGridEditor.dom.test.ts](../../../../tests/unit/presentation/forms/DataGridEditor.dom.test.ts), [NativeFormState.dom.test.ts](../../../../tests/unit/presentation/forms/NativeFormState.dom.test.ts) (drafts), [Editors.browser.test.ts](../../../../tests/unit/presentation/forms/Editors.browser.test.ts) (focus and scrolling).
