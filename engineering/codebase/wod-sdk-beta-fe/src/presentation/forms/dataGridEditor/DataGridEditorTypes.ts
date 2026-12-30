import type { Align, SizeValue } from '../../../foundation/styles';

/** Defines the kind of value a column holds, which picks its cell editor. */
export const DataGridEditorCellType = {
  /** Refers to free text. */
  Text: 'text',
  /** Refers to a number. */
  Number: 'number',
  /** Refers to one of the column's `options`. */
  Select: 'select',
  /** Refers to true or false. */
  Boolean: 'boolean',
} as const;

export type DataGridEditorCellType = (typeof DataGridEditorCellType)[keyof typeof DataGridEditorCellType];

/** @internal Defines where the cursor goes once an edit commits. */
export const DataGridEditorMove = {
  /** Refers to the next cell of the row. */
  Next: 'next',
  /** Refers to the cell below. */
  Down: 'down',
} as const;

export type DataGridEditorMove = (typeof DataGridEditorMove)[keyof typeof DataGridEditorMove];

/** Defines one choice of a `select` column. */
export interface DataGridEditorOption {
  readonly value: string | number;
  readonly label: string | number;
}

/** Defines one column of the grid. */
export interface DataGridEditorColumn<T> {
  /** The column's identity, which `row-change` reports. */
  readonly key: string;

  /** The heading, and the accessible name of the column's cell editor; the `header` slot takes richer content. */
  readonly header: string | number;

  /** Returns the cell's value. */
  readonly accessor: (row: T) => unknown;

  /** Returns the text shown in place of the value; the `cell` slot takes richer content. */
  readonly cell?: (row: T) => unknown;

  /** The kind of value. Default `text`. */
  readonly type?: DataGridEditorCellType;

  /** The choices of a `select` column. */
  readonly options?: ReadonlyArray<DataGridEditorOption>;

  /** Whether the column's cells open for editing. Default `true`. */
  readonly isEditable?: boolean;

  /** The column's width. */
  readonly width?: SizeValue;

  /** The side the column's text sits on. Default `start`. */
  readonly align?: Align;
}
