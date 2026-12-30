import { inject, type InjectionKey, type ShallowRef } from 'vue';
import type { Placement } from '../../../foundation/primitives';
import type { InputSize } from '../InputStyles';
import type { PickerOption } from '../PickerOption';
import type { FieldControl } from '../UseFieldControl';

/** Defines one mounted row of the panel. */
export interface ComboboxPickerItemEntry {
  /** The id of the row's element. */
  readonly id: string;
  readonly value: string | number;
  readonly label: string | number;
  readonly isDisabled: boolean;
}

/** Defines the root's props that its parts take as defaults, so either place sets them. */
export interface ComboboxPickerPartDefaults {
  /** The text of the empty box. */
  readonly placeholder?: string;

  /** The size of the box. Default `md`. */
  readonly size?: InputSize;

  /** The text shown when no option holds the typed text. Default `"No results"`, localized. */
  readonly noResultsLabel?: string | number;

  /** The side of the box the panel opens on. Default `bottom`. */
  readonly placement?: Placement;
}

/** Defines what a `ComboboxPicker` shares with its parts. A live-getter object: read fields off it. */
export interface ComboboxPickerContextValue {
  /** The root's ids, locks and ARIA. */
  readonly control: FieldControl;

  /** The root's props the parts fall back to. */
  readonly partDefaults: ComboboxPickerPartDefaults;

  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;

  /** The picked value; `null` with none. */
  readonly value: string | number | null;

  /** The text of the box. */
  readonly inputValue: string;
  readonly setInputValue: (text: string) => void;

  /** Whether the text is the picked option's own, so typing starts a new search. */
  readonly isAtRest: boolean;

  /** The root's `options` that hold the typed text. */
  readonly matches: ReadonlyArray<PickerOption<string | number>>;

  /** Picks a row, fills the box with its label and closes the panel. */
  readonly select: (entry: ComboboxPickerItemEntry) => void;

  /** Empties the box and the value. */
  readonly clear: () => void;

  /** The mounted rows, in mount order. */
  readonly items: ReadonlyArray<ComboboxPickerItemEntry>;
  readonly registerItem: (entry: ComboboxPickerItemEntry) => void;
  readonly unregisterItem: (id: string) => void;

  /** Returns the element of a mounted row. */
  readonly rowOf: (entry: ComboboxPickerItemEntry) => HTMLElement | null;

  /** Returns the rows the highlight walks: the enabled ones, in the order they are drawn. */
  readonly enabledItems: () => ReadonlyArray<ComboboxPickerItemEntry>;

  /** The id of the highlighted row. */
  readonly activeId: string | null;
  readonly setActiveId: (id: string | null) => void;

  /** The box, which the panel anchors to. */
  readonly inputEl: ShallowRef<HTMLInputElement | null>;

  /** The panel; focus moving into it does not close it. */
  readonly contentEl: ShallowRef<HTMLElement | null>;

  /** The id of the panel. */
  readonly listboxId: string;
}

export const comboboxContextKey: InjectionKey<ComboboxPickerContextValue> = Symbol('wod.combobox');

/** Reads the surrounding `ComboboxPicker`; throws outside one. */
export function useComboboxContext(): ComboboxPickerContextValue {
  const context = inject(comboboxContextKey, null);
  if (!context) throw new Error('ComboboxPicker parts must be used inside <ComboboxPicker>');
  return context;
}
