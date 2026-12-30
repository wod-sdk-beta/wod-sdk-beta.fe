# RowsField

Renders a list of records as rows of cells to add and remove; on phones each record stacks in its own box.

Source: [RowsField.vue](RowsField.vue).

Public import: `import { RowsField } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The caller owns the rows: `add` and `remove` ask, and `useFieldArray` answers. A row keeps its cells through a move by its `key`.
- A removed row that holds the focus hands it to the remove control of the row in its place, else to the add control.
- From the `sm` breakpoint the headings stand over the columns; below it each record stacks in its own box with a label per cell.
- Disabled or read-only, by its own prop or the surrounding form control, no row is added or removed; the cells' own controls read the same locks.

## Props

| Prop          | Type                             | Required | Default                         | Meaning                                                                                                     |
| ------------- | -------------------------------- | -------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `label`       | `string`                         | yes      | —                               | The list's legend.                                                                                          |
| `columns`     | `ReadonlyArray<RowsFieldColumn>` | yes      | —                               | The columns, left to right.                                                                                 |
| `rows`        | `ReadonlyArray<RowsFieldRow>`    | yes      | —                               | The rows, such as `useFieldArray(form, path).rows`.                                                         |
| `addLabel`    | `string`                         | no       | `'Add row'`, localized          | The add control's text. Default `"Add row"`, localized.                                                     |
| `removeLabel` | `string`                         | no       | `'Remove row {row}'`, localized | The remove control's name; `{row}` marks the row's 1-based number. Default `"Remove row {row}"`, localized. |
| `errors`      | `ReadonlyArray<string>`          | no       | `() => []`                      | The errors of the list itself, such as too few rows, shown under them.                                      |
| `isDisabled`  | `boolean`                        | no       | —                               | Disables the add and remove controls. Falls back to the surrounding field's `isDisabled`.                   |
| `isReadOnly`  | `boolean`                        | no       | —                               | Keeps the rows as they are: none is added or removed. Falls back to the surrounding field's `isReadOnly`.   |

## Emits

| Event    | Payload           | Meaning                                                          |
| -------- | ----------------- | ---------------------------------------------------------------- |
| `add`    | `[]`              | Fires when the reader asks for a new row; append a blank record. |
| `remove` | `[index: number]` | Fires when the reader removes a row, with its index.             |

## Slots

| Slot   | Props                                                           | Meaning                                                                                   |
| ------ | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `cell` | `{ row: RowsFieldRow; column: RowsFieldColumn; label: string }` | One cell's input; `label` is its accessible name, the column heading plus the row number. |

## Exposed handle

None.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [RowsField.dom.test.ts](../../../../tests/unit/presentation/forms/RowsField.dom.test.ts), [Editors.browser.test.ts](../../../../tests/unit/presentation/forms/Editors.browser.test.ts) (focus).
