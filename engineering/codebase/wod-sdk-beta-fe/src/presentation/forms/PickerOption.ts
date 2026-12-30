import type { IconAdapter } from '../../foundation/icons';

/** Defines one choice of a picker. */
export interface PickerOption<T = unknown> {
  /** The identity the model carries. */
  readonly value: T;

  /** The text of the row and of the closed control. */
  readonly label: string | number;

  /** The second line of the row. */
  readonly description?: string;

  /** The icon before the label of the row. */
  readonly icon?: IconAdapter;

  /** The text a search and type-to-select match. Default the label. */
  readonly searchText?: string;

  /** Whether the option is listed but cannot be picked. */
  readonly isDisabled?: boolean;
}

/** Defines one option of a tree: a branch while it has children, a pickable leaf otherwise. */
export interface PickerOptionNode<T = string> extends PickerOption<T> {
  /** The options one level down. */
  readonly children?: ReadonlyArray<PickerOptionNode<T>>;
}

/** Defines the value a single picker emits: `null` stands for none, which only a clearable picker can reach. */
export type PickedValue<T, TClearable extends boolean> = TClearable extends true ? T | null : T;

/** Defines what an enum member shows as an option: its label, or the option without its value. */
export type PickerOptionDisplay<T extends string> = string | Omit<PickerOption<T>, 'value'>;

/** Returns the options of an enum from its label or display record, in the record's order. */
export function optionsOf<T extends string>(
  displays: Readonly<Record<T, PickerOptionDisplay<T>>>,
): ReadonlyArray<PickerOption<T>> {
  return (Object.entries(displays) as Array<[T, PickerOptionDisplay<T>]>).map(([value, display]) =>
    typeof display === 'string' ? { value, label: display } : { ...display, value },
  );
}
