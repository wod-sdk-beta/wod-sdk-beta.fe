import { inject, type InjectionKey } from 'vue';

/** Defines the directions an item moves in, one place at a time. */
export const StepDirection = {
  /** Refers to a move toward the start of the list. */
  Previous: 'previous',
  /** Refers to a move toward the end of the list. */
  Next: 'next',
} as const;

export type StepDirection = (typeof StepDirection)[keyof typeof StepDirection];

/** Defines what a sortable list shares with its items. A live-getter object: never destructure it. */
export interface SortableGroupContextValue {
  /** How many items the list has. */
  readonly count: number;

  /** Whether no item moves: the list or its field is disabled or read-only. */
  readonly isLocked: boolean;

  /** The index of the dragged item. */
  readonly dragIndex: number | null;

  /** The index of the item the drag is over. */
  readonly overIndex: number | null;

  /** Starts the drag of an item. */
  readonly begin: (index: number) => void;

  /** Moves the drag over an item. */
  readonly hover: (index: number) => void;

  /** Ends the drag, moving the item when `isDropped`. */
  readonly end: (isDropped?: boolean) => void;

  /** Asks the owner to move an item; a place outside the list does nothing. */
  readonly move: (from: number, to: number) => void;
}

export const SortableGroupKey: InjectionKey<SortableGroupContextValue> = Symbol('wod.sortable');

/** Defines what a sortable item shares with its handle and move buttons. A live-getter object. */
export interface SortableGroupItemContextValue {
  readonly index: number;

  /** Makes the item draggable while its handle is pressed. */
  readonly arm: () => void;
  readonly disarm: () => void;
}

export const SortableGroupItemKey: InjectionKey<SortableGroupItemContextValue> = Symbol('wod.sortableItem');

/** Returns the surrounding list; throws outside a `SortableGroup`. */
export function useSortableRoot(): SortableGroupContextValue {
  const context = inject(SortableGroupKey, null);
  if (!context) throw new Error('SortableGroupItem must be used inside <SortableGroup>');
  return context;
}

/** Returns the surrounding item; throws outside a `SortableGroupItem`. */
export function useSortableItem(): SortableGroupItemContextValue {
  const context = inject(SortableGroupItemKey, null);
  if (!context) throw new Error('SortableGroupHandle must be used inside <SortableGroupItem>');
  return context;
}
