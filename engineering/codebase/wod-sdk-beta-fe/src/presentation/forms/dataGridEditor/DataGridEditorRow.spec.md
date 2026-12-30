# DataGridEditorRow

Renders one row of a `DataGridEditor`; a cursor that moves over other rows does not render it again.

Source: [DataGridEditorRow.vue](DataGridEditorRow.vue).

Internal: not exported.

## Contract

- Rendered by `DataGridEditor`, which owns the cursor and the draft and hands each row only its own share of them.
- The cells take no `tabindex`, so a press on one focuses the grid, whose `aria-activedescendant` names the cell by `gridCellId`.
- The grid's `cell` slot comes as a prop, drawn by [SlotOutlet](../../../foundation/primitives/slot/SlotOutlet.spec.md): slot children would render every row again at every move. Where the slot renders nothing, the cell shows the column's `cell` text, else its value.

## Props

| Prop         | Type                                     | Required | Default | Meaning                                                          |
| ------------ | ---------------------------------------- | -------- | ------- | ---------------------------------------------------------------- |
| `row`        | `T`                                      | yes      | —       | The row, owned by the grid's caller.                             |
| `rowIndex`   | `number`                                 | yes      | —       | The row's place among the rows, from zero.                       |
| `columns`    | `ReadonlyArray<DataGridEditorColumn<T>>` | yes      | —       | The columns, in display order.                                   |
| `gridId`     | `string`                                 | yes      | —       | The start of every cell id of the grid.                          |
| `activeCol`  | `number \| null`                         | yes      | —       | The column of the cursor while it is on this row, else `null`.   |
| `draft`      | `string \| null`                         | yes      | —       | The text under edit in the active cell, or `null` while none is. |
| `isCompact`  | `boolean`                                | yes      | —       | Whether the cells take the tight padding.                        |
| `isReadOnly` | `boolean`                                | yes      | —       | Whether every cell says it is read-only.                         |
| `cellSlot`   | `PassedSlot`                             | no       | —       | The grid's `cell` slot.                                          |

## Emits

| Event          | Payload                                      | Meaning                                                                     |
| -------------- | -------------------------------------------- | --------------------------------------------------------------------------- |
| `press`        | `[colIndex: number]`                         | Fires when the reader presses a cell, with its column.                      |
| `update:draft` | `[text: string]`                             | Fires when the reader types in the cell under edit.                         |
| `commit`       | `[move?: DataGridEditorMove, text?: string]` | Fires when the edit is done, with where the cursor goes and the fresh text. |
| `cancel`       | `[]`                                         | Fires when the reader drops the edit.                                       |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [DataGridEditor.dom.test.ts](../../../../tests/unit/presentation/forms/DataGridEditor.dom.test.ts).
