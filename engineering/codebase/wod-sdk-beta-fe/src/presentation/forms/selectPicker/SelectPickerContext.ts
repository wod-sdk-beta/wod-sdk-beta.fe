import { inject, type InjectionKey, type ShallowRef } from 'vue';
import type { EqualityComparer } from '../../../foundation/collections';
import type { SizeValue } from '../../../foundation/styles';
import type { PickerOption } from '../PickerOption';
import type { FieldControl } from '../UseFieldControl';
import type { InputSize } from '../InputStyles';

/** Defines the root's props that its parts take as defaults, so either place sets them. */
export interface SelectPickerPartDefaults {
  /** The text of the closed control with nothing picked. */
  readonly placeholder?: string | number;

  /** The size of the closed control. Default `md`. */
  readonly size?: InputSize;

  /** The width of the closed control: a number is px, a string any CSS length. Wins over `isFullWidth`. */
  readonly width?: SizeValue;

  /** Whether the closed control fills its container; `false` sizes it to its value. Default `true`. */
  readonly isFullWidth?: boolean;

  /** Whether the panel has a search box over its rows. Default `false`. */
  readonly isSearchable?: boolean;

  /** The search box's placeholder and accessible name. Default `"Search…"`, localized. */
  readonly searchPlaceholder?: string;

  /** The text shown when the search matches nothing. Default `"No results"`, localized. */
  readonly noResultsLabel?: string | number;

  /** Whether the panel is as wide as the closed control and truncates long rows. Default `false`. */
  readonly hasTriggerWidth?: boolean;
}

/** Defines what a `SelectPicker` shares with its parts. A live-getter object: read fields off it, never destructure. */
export interface SelectPickerContextValue {
  /** The root's ids, locks and ARIA. */
  readonly control: FieldControl;

  /** The root's props the parts fall back to. */
  readonly partDefaults: SelectPickerPartDefaults;

  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;

  readonly value: unknown;

  /** Whether there is a value to submit and to clear; the option of `null` is none. */
  readonly hasSelection: boolean;
  readonly isEqual: EqualityComparer<unknown>;

  /** Whether the value can change: not locked and not loading. */
  readonly isEditable: boolean;

  /** Picks a value and closes the panel. */
  readonly select: (value: unknown) => void;

  /** Sets the value back to none. */
  readonly clear: () => void;

  /** The root's `options` and the mounted items, one per value. */
  readonly items: ReadonlyArray<PickerOption>;

  /** Registers or replaces the option of one mounted item; `owner` is the item instance. */
  readonly registerItem: (owner: symbol, option: PickerOption) => void;
  readonly unregisterItem: (owner: symbol) => void;

  /** Whether a closed panel mounts its items off-document, since `options` does not label the selection. */
  readonly needsOptionCollection: boolean;

  /** The text of the value: its option's label, `getOptionLabel`, else, once loaded, the serialized value. */
  readonly selectedLabel: string | number | null;

  readonly query: string;
  readonly setQuery: (query: string) => void;

  readonly isLoading: boolean;
  readonly loadingLabel: string;
  readonly isClearable: boolean;
  readonly clearLabel: string;

  /** The id of the panel's listbox. */
  readonly listboxId: string;

  /** The id of the highlighted row. */
  readonly activeDescendant: string | null;
  readonly setActiveDescendant: (id: string | null) => void;

  /** The button of the closed control. */
  readonly triggerEl: ShallowRef<HTMLElement | null>;
}

export const selectContextKey: InjectionKey<SelectPickerContextValue> = Symbol('wod.select');

/** Reads the surrounding `SelectPicker`; throws outside one. */
export function useSelectContext(): SelectPickerContextValue {
  const context = inject(selectContextKey, null);
  if (!context) throw new Error('Parts of a select picker must be used inside <SelectPicker>');
  return context;
}
