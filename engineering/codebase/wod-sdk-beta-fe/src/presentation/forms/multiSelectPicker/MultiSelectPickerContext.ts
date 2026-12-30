import { inject, type InjectionKey, type ShallowRef } from 'vue';
import type { EqualityComparer } from '../../../foundation/collections';
import type { PickerOption } from '../PickerOption';
import type { InputSize } from '../InputStyles';
import type { FieldControl } from '../UseFieldControl';

/** Defines the root's props that its parts take as defaults, so either place sets them. */
export interface MultiSelectPickerPartDefaults {
  /** The text of the closed control with nothing picked. */
  readonly placeholder?: string | number;

  /** The size of the closed control. Default `md`. */
  readonly size?: InputSize;

  /** The number of tags shown before the rest collapse into `+N`. Default every one, wrapping. */
  readonly maxVisible?: number;

  /** Whether the panel has a search box over its rows. Default `false`. */
  readonly isSearchable?: boolean;

  /** The search box's placeholder and accessible name. Default `"Search…"`, localized. */
  readonly searchPlaceholder?: string;

  /** The text shown when the search matches nothing. Default `"No results"`, localized. */
  readonly noResultsLabel?: string | number;

  /** Whether the panel is as wide as the closed control and truncates long rows. Default `false`. */
  readonly hasTriggerWidth?: boolean;
}

/** Defines what a `MultiSelectPicker` shares with its parts. A live-getter object: read fields off it. */
export interface MultiSelectPickerContextValue {
  /** The root's ids, locks and ARIA. */
  readonly control: FieldControl;

  /** The root's props the parts fall back to. */
  readonly partDefaults: MultiSelectPickerPartDefaults;

  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;

  readonly values: ReadonlyArray<unknown>;
  readonly isEqual: EqualityComparer<unknown>;

  /** Replaces the picked set; does nothing while the picker is locked. */
  readonly setValues: (values: ReadonlyArray<unknown>) => void;

  /** The root's `options` and the mounted items, one per value. */
  readonly items: ReadonlyArray<PickerOption>;

  /** Registers or replaces the option of one mounted item; `owner` is the item instance. */
  readonly registerItem: (owner: symbol, option: PickerOption) => void;
  readonly unregisterItem: (owner: symbol) => void;

  /** Whether a closed panel mounts its items off-document, since `options` does not label the whole selection. */
  readonly needsOptionCollection: boolean;

  /** Returns the text of a picked value: an option's label, `getOptionLabel`, else the serialized value. */
  readonly labelOf: (value: unknown) => string | number;

  readonly query: string;
  readonly setQuery: (query: string) => void;

  /** The id of the panel's listbox. */
  readonly listboxId: string;

  /** The id of the highlighted row. */
  readonly activeDescendant: string | null;
  readonly setActiveDescendant: (id: string | null) => void;

  /** The button of the closed control. */
  readonly triggerEl: ShallowRef<HTMLElement | null>;
}

export const multiSelectContextKey: InjectionKey<MultiSelectPickerContextValue> = Symbol('wod.multiSelect');

/** Reads the surrounding `MultiSelectPicker`; throws outside one. */
export function useMultiSelectContext(): MultiSelectPickerContextValue {
  const context = inject(multiSelectContextKey, null);
  if (!context) throw new Error('MultiSelectPicker parts must be used inside <MultiSelectPicker>');
  return context;
}
