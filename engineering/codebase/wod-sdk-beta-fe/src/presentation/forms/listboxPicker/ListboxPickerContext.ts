import { inject, type InjectionKey } from 'vue';
import type { EqualityComparer } from '../../../foundation/collections';

/** Defines the mark that shows a picked row. */
export const ListboxPickerIndicator = {
  /** Refers to a check after a picked row. */
  Check: 'check',
  /** Refers to a checkbox before every row. */
  Checkbox: 'checkbox',
  /** Refers to a radio dot before every row. */
  Radio: 'radio',
  /** Refers to a filled dot before a picked row. */
  Dot: 'dot',
  /** Refers to no mark. */
  None: 'none',
} as const;

export type ListboxPickerIndicator = (typeof ListboxPickerIndicator)[keyof typeof ListboxPickerIndicator];

/** Defines one mounted row of a listbox. */
export interface ItemEntry {
  /** The id of the row's element. */
  readonly id: string;
  readonly value: unknown;
  readonly isDisabled: boolean;

  /** The text type-to-select matches, in place of the one the row shows. */
  readonly searchText?: string;
}

/** Defines what a `ListboxPicker` shares with its rows. A live-getter object: read fields off it, never destructure. */
export interface ListboxPickerContextValue {
  readonly isMultiple: boolean;
  readonly values: ReadonlyArray<unknown>;
  readonly isEqual: EqualityComparer<unknown>;
  readonly activeId: string | null;
  readonly indicator: ListboxPickerIndicator;

  /** Whether no row can be picked: the list is disabled or read-only. */
  readonly isDisabled: boolean;
  readonly onItemSelect: (value: unknown) => void;
  readonly registerItem: (entry: ItemEntry) => void;
  readonly unregisterItem: (id: string) => void;
  readonly setActiveId: (id: string | null) => void;
}

export const listboxContextKey: InjectionKey<ListboxPickerContextValue> = Symbol('wod.listbox');

/** Reads the surrounding `ListboxPicker`; throws outside one. */
export function useListboxContext(): ListboxPickerContextValue {
  const context = inject(listboxContextKey, null);
  if (!context) throw new Error('ListboxPickerItem must be used inside <ListboxPicker>');
  return context;
}
