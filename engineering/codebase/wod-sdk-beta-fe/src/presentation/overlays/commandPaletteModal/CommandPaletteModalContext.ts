import { inject, type InjectionKey, type Ref, type ShallowRef } from 'vue';
import type { OpenStateHandle } from '../../../foundation/state';

/** Defines one registered item of the palette. */
export interface CommandItemEntry {
  /** The id of the item's element. */
  readonly id: string;
  readonly value: string;

  /** The text the filter reads. */
  readonly searchText: string;
  readonly isDisabled: boolean;

  /** Reports the pick, then closes the palette unless the item keeps it open. */
  readonly select: () => void;
}

/** Defines what a `CommandPaletteModal` shares with its parts. */
export interface CommandPaletteModalContextValue extends OpenStateHandle {
  /** The search text. Writable: an assignment routes through `setInputValue`. */
  readonly inputValue: Ref<string>;
  readonly setInputValue: (input: string) => void;

  /** The id of the highlighted item, the field's `aria-activedescendant`. */
  readonly activeId: Readonly<ShallowRef<string | null>>;
  readonly setActiveId: (id: string | null) => void;

  /** The items mounted in the palette, in the order they registered. */
  readonly items: Readonly<ShallowRef<ReadonlyArray<CommandItemEntry>>>;
  readonly registerItem: (entry: CommandItemEntry) => void;
  readonly unregisterItem: (id: string) => void;

  /** Checks whether the current search keeps an item; an empty search keeps every one. */
  readonly isMatch: (searchText: string) => boolean;
  readonly inputId: string;
  readonly listboxId: string;
}

export const commandPaletteContextKey: InjectionKey<CommandPaletteModalContextValue> = Symbol('wod.commandPalette');

/** Returns the context of the enclosing `CommandPaletteModal`. */
export function useCommandPaletteContext(): CommandPaletteModalContextValue {
  const context = inject(commandPaletteContextKey, null);
  if (!context) throw new Error('CommandPaletteModal.* must be used inside <CommandPaletteModal>');
  return context;
}

/** Checks for the search text anywhere in an item's text, whatever the case. */
export function defaultFilter(searchText: string, search: string): boolean {
  return searchText.toLowerCase().includes(search.toLowerCase());
}
