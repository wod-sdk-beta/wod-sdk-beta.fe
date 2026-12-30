import { computed, type ComputedRef } from 'vue';
import {
  createSelection,
  extendSelection,
  selectionStatus,
  toggle,
  toggleAll,
  SelectionMode,
  type SelectionKey,
  type SelectionState,
  type SelectionStatus,
} from '../../../foundation/selection';
import { useControlled } from '../../../foundation/state';

/** Defines what a table's row selection reads and reports. */
export interface DataTableSelectionOptions {
  /** Returns how many rows may be selected. */
  readonly mode: () => SelectionMode;
  /** Returns the selected keys while the caller controls them, else `undefined`. */
  readonly selection: () => ReadonlyArray<SelectionKey> | undefined;
  /** The keys selected at first while uncontrolled. */
  readonly defaultSelection: ReadonlyArray<SelectionKey>;
  /** Returns the keys of every selectable row, in display order. */
  readonly selectableKeys: () => ReadonlyArray<SelectionKey>;
  /** Receives every selected key after a change. */
  readonly onChange: (keys: Array<SelectionKey>) => void;
}

/** Defines the selection a table draws and the two ways a reader changes it. */
export interface DataTableSelection {
  /** The selected keys, for a membership test per row. */
  readonly selectedLookup: ComputedRef<ReadonlySet<SelectionKey>>;
  /** The select-all state over the selectable rows. */
  readonly headerStatus: ComputedRef<SelectionStatus>;
  /** Toggles one row; a Shift press in multiple mode selects the range from the last pick. */
  readonly toggleRow: (key: SelectionKey, isRange: boolean) => void;
  /** Selects every selectable row, or clears them when all are selected. */
  readonly toggleAllRows: () => void;
}

/** Whether two key lists hold the same members. */
function hasSameKeys(a: ReadonlyArray<SelectionKey>, b: ReadonlyArray<SelectionKey>): boolean {
  if (a.length !== b.length) return false;
  const lookup = new Set(b);
  return a.every((key) => lookup.has(key));
}

/** Manages a table's row selection, controlled or not. */
export function useDataTableSelection(options: DataTableSelectionOptions): DataTableSelection {
  const { value: selectedKeys, setValue } = useControlled<ReadonlyArray<SelectionKey>>({
    controlled: options.selection,
    default: options.defaultSelection,
    onChange: (next) => options.onChange([...next]),
  });

  /* The fixed end of a Shift range: interaction state, never part of the model. */
  let anchor: SelectionKey | null = null;

  function current(): SelectionState<SelectionKey> {
    return createSelection(options.mode(), selectedKeys.value, anchor);
  }

  /* Keeps the new anchor and reports only a real change. */
  function commit(next: SelectionState<SelectionKey>): void {
    anchor = next.anchor;
    const keys = [...next.keys];
    if (!hasSameKeys(keys, selectedKeys.value)) setValue(keys);
  }

  return {
    selectedLookup: computed(() => new Set(selectedKeys.value)),
    headerStatus: computed(() =>
      selectionStatus(createSelection(SelectionMode.Multiple, selectedKeys.value), options.selectableKeys()),
    ),
    toggleRow: (key, isRange) => {
      if (isRange && options.mode() === SelectionMode.Multiple)
        commit(extendSelection(current(), key, options.selectableKeys()));
      else commit(toggle(current(), key));
    },
    toggleAllRows: () => commit(toggleAll(current(), options.selectableKeys())),
  };
}
