import { ref, shallowRef, watch, type Ref } from 'vue';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { DataGridEditorCellType, type DataGridEditorColumn } from './DataGridEditorTypes';

/** Defines the place of a cell in the grid. */
export interface CellPosition {
  readonly row: number;
  readonly col: number;
}

/** Defines the grid an edit runs in; every member but `onCommit` is read live. */
export interface CellEditOptions<T> {
  readonly rows: () => ReadonlyArray<T>;
  readonly columns: () => ReadonlyArray<DataGridEditorColumn<T>>;
  readonly getKey: (row: T, index: number) => string | number;

  /** The cell under the cursor, which follows an edited row to its new place. */
  readonly active: Ref<CellPosition>;

  /** Whether the grid takes no edits; one in progress is dropped. */
  readonly isInactive: () => boolean;

  /** Takes the finished edit of one cell. */
  readonly onCommit: (row: T, columnKey: string, value: unknown) => void;
}

/** Defines the edit of one cell at a time. */
export interface CellEdit {
  readonly isEditing: Readonly<Ref<boolean>>;

  /** The text under edit. */
  readonly draft: Ref<string>;

  /** Opens the active cell, when its column can be edited. */
  readonly begin: () => void;

  /** Closes the edit and reports its value if it is a new one; returns whether an edit was open. */
  readonly commit: (text?: string) => boolean;

  /** Closes the edit without reporting it. */
  readonly cancel: () => void;
}

/** The cell an edit was opened on, by identity: its row may move while the reader types. */
interface EditOwner {
  readonly rowKey: string | number;
  readonly columnKey: string;
  readonly value: unknown;

  /** The value as text, which an untouched edit still holds. */
  readonly text: string;
}

/** Reads an editor's text as a value of the column's kind; text that is no number or listed choice stays text. */
function parseCell<T>(text: string, { type, options }: DataGridEditorColumn<T>): unknown {
  if (type === DataGridEditorCellType.Boolean) return text === String(true);
  if (type === DataGridEditorCellType.Select) {
    const choice = options?.find((option) => String(option.value) === text);
    return choice ? choice.value : text;
  }
  if (type !== DataGridEditorCellType.Number) return text;
  if (text.trim() === '') return '';
  return Number.isFinite(Number(text)) ? Number(text) : text;
}

/** Runs the edit of one cell, which stays on its cell while rows and columns move, and ends when its value changes. */
export function useCellEdit<T>({ rows, columns, getKey, active, isInactive, onCommit }: CellEditOptions<T>): CellEdit {
  const isEditing = ref(false);
  const draft = ref('');
  const owner = shallowRef<EditOwner | null>(null);

  function cancel(): void {
    isEditing.value = false;
    owner.value = null;
  }

  /** Finds the edited cell again: its place and what it holds now, or `null` once it is gone. */
  function findOwner(): (CellPosition & { readonly value: unknown }) | null {
    if (!owner.value) return null;
    const { rowKey: key, columnKey } = owner.value;
    const row = rows().findIndex((entry, index) => getKey(entry, index) === key);
    const col = columns().findIndex((column) => column.key === columnKey);
    const column = columns()[col];
    if (row < 0 || !column || column.isEditable === false) return null;
    return { row, col, value: column.accessor(rows()[row]!) };
  }

  /** Moves the cursor with the edited cell, or ends the edit when the cell or its value is no longer the same. */
  function follow(): boolean {
    const cell = findOwner();
    if (!cell || !Object.is(cell.value, owner.value?.value) || isInactive()) {
      cancel();
      return false;
    }
    active.value = { row: cell.row, col: cell.col };
    return true;
  }

  function begin(): void {
    if (isInactive()) return;
    const row = rows()[active.value.row];
    const column = columns()[active.value.col];
    if (row === undefined || !column || column.isEditable === false) return;

    const value = column.accessor(row);
    const text = value === null || value === undefined ? '' : String(value);
    owner.value = { rowKey: getKey(row, active.value.row), columnKey: column.key, value, text };
    draft.value = text;
    isEditing.value = true;
  }

  function commit(text = draft.value): boolean {
    if (!isEditing.value || !follow()) return false;
    const row = rows()[active.value.row]!;
    const column = columns()[active.value.col]!;
    const isNew = text !== owner.value?.text;
    cancel();
    if (isNew) onCommit(row, column.key, parseCell(text, column));
    return true;
  }

  /* Reads the size of the grid, and one cell while it is edited: never the fields of every row. */
  watch(
    () => [rows().length, columns().length, isInactive(), isEditing.value ? findOwner() : null],
    () => {
      if (isEditing.value && follow()) return;
      active.value = {
        row: NumberExtensions.clamp(active.value.row, 0, Math.max(0, rows().length - 1)),
        col: NumberExtensions.clamp(active.value.col, 0, Math.max(0, columns().length - 1)),
      };
    },
    { flush: 'sync' },
  );

  return { isEditing, draft, begin, commit, cancel };
}
