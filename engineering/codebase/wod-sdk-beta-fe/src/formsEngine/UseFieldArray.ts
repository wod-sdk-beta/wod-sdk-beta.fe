import { computed, type Ref } from 'vue';

import type { AppArrayApi, AppFieldApi, AppFormState } from './AppForm';
import { getPath } from './Paths';

/** Typed, engine-free row rendering over the form's canonical array identity. */

/** The slice of the `AppForm` contract the helper consumes — every engine's `AppForm` satisfies it. */
export interface FieldArrayForm {
  /** The field at a path — a row cell is the field at `${path}[${index}].${name}`. */
  readonly field: (path: string) => AppFieldApi<unknown>;
  /** Array ops at a path — the helper's ops delegate here (never reimplemented). */
  readonly array: (path: string) => AppArrayApi;
  /** Selector-subscribed form state — used for typed field values. */
  readonly useFormState: <TSlice>(
    selector: (state: AppFormState<unknown>) => TSlice,
    isEqual?: (a: TSlice, b: TSlice) => boolean,
  ) => Readonly<Ref<TSlice>>;
}

/** One rendered row — a stable `key` for `v-for` (survives reorder) plus its live array index. */
export interface FieldArrayRow {
  readonly key: string;
  readonly index: number;
}

/** The typed row-field accessor: the field at `${path}[${index}].${name}`, its value typed as `TItem[name]`. */
export type FieldArrayFieldAccessor<TItem extends object> = <TName extends keyof TItem & string>(
  index: number,
  name: TName,
) => AppFieldApi<TItem[TName]>;

/** A runtime-checked view of one discriminated-union branch. */
export interface FieldArrayVariant<TItem extends object> {
  /** Tests the current row value with the supplied type guard. */
  readonly matches: (index: number) => boolean;
  /** The row-field accessor narrowed to the guarded branch. */
  readonly field: FieldArrayFieldAccessor<TItem>;
}

/** What `useFieldArray` returns — reactive rows + stable keys, a typed row-field accessor, and element-typed ops. */
export interface FieldArray<TItem extends object> {
  /** The current rows — `{ key, index }`; render with `:key="row.key"` so a cell keeps identity through reorder. */
  readonly rows: ReadonlyArray<FieldArrayRow>;
  /** The current row count. */
  readonly length: number;
  /** The typed row-field accessor — `<Field :field="array.field(row.index, 'destination')" v-slot="{ field }">`. */
  readonly field: FieldArrayFieldAccessor<TItem>;
  /** Appends a row (typed to the element — a mistyped push is a compile error). Delegates to `form.array`. */
  readonly push: (value: TItem) => void;
  /** Inserts a row at `index`. Delegates to `form.array`. */
  readonly insert: (index: number, value: TItem) => void;
  /** Removes the row at `index`. Delegates to `form.array`. */
  readonly remove: (index: number) => void;
  /** Swaps two rows. Delegates to `form.array`. */
  readonly swap: (indexA: number, indexB: number) => void;
  /** Moves a row. Delegates to `form.array`. */
  readonly move: (fromIndex: number, toIndex: number) => void;
  /** Creates a runtime-checked field view for one discriminated-union branch. */
  readonly variant: <TVariant extends TItem>(guard: (item: TItem) => item is TVariant) => FieldArrayVariant<TVariant>;
}

/**
 * Row-render helper for the array at `path`. `TItem` is the row element type; row fields bind
 * one level deep (`keyof TItem`), typed, cast-free. Reuses `form.array(path)` for the ops
 * (row + error/touched reindexing stays in the adapter) and subscribes to its canonical row keys,
 * so containers re-render on structural changes but not on per-row field edits —
 * each `array.field(index, name)` is its own value subscription. Works identically on `house` + `tanstack`.
 *
 * `rows` / `length` are live getters, so `v-for="row in array.rows"` reads the current rows on
 * every render; destructuring the returned object takes a snapshot of both.
 */
export function useFieldArray<TItem extends object>(form: FieldArrayForm, path: string): FieldArray<TItem> {
  const ops = form.array(path);

  const rows = computed<ReadonlyArray<FieldArrayRow>>(() => ops.keys.map((key, index) => ({ key, index })));

  // The one `unknown → element` cast — sound by construction (`${path}[${index}].${name}` is `TItem[name]`).
  const field = ((index: number, name: string) =>
    form.field(`${path}[${index}].${name}`)) as unknown as FieldArrayFieldAccessor<TItem>;

  const variant = <TVariant extends TItem>(guard: (item: TItem) => item is TVariant): FieldArrayVariant<TVariant> => {
    const items = form.useFormState((state) => {
      const value = getPath(state.values, path);
      return Array.isArray(value) ? value : [];
    });
    return {
      matches: (index) => {
        const item = items.value[index];
        return typeof item === 'object' && item !== null && guard(item as TItem);
      },
      field: field as unknown as FieldArrayFieldAccessor<TVariant>,
    };
  };

  return {
    get rows() {
      return rows.value;
    },
    get length() {
      return rows.value.length;
    },
    field,
    push: ops.push,
    insert: ops.insert,
    remove: ops.remove,
    swap: ops.swap,
    move: ops.move,
    variant,
  };
}
