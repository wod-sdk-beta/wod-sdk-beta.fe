import { inject, type InjectionKey } from 'vue';

/** Describes one requested card move; the caller owns the data and applies it. */
export interface KanbanMove {
  /** The moved card. */
  readonly itemKey: string;

  /** The column the card leaves. */
  readonly fromColumn: string;

  /** The card's index in the column it leaves. */
  readonly fromIndex: number;

  /** The column the card joins, the same column for a reorder. */
  readonly toColumn: string;

  /** The card's index in the target column once the move is applied. */
  readonly toIndex: number;
}

/** @internal The card being dragged. */
export interface KanbanDrag {
  readonly itemKey: string;
  readonly columnKey: string;
  readonly index: number;
}

/** @internal Where a dragged card would land: before the card at `index`, or after the last card. */
export interface KanbanDropTarget {
  readonly columnKey: string;
  readonly index: number;
  readonly isEnd: boolean;
}

/** @internal Defines the direction of a keyboard move. */
export const KanbanDirection = {
  /** Refers to one place up in the column. */
  Up: 'up',
  /** Refers to one place down in the column. */
  Down: 'down',
  /** Refers to the column before, in reading order. */
  Previous: 'previous',
  /** Refers to the column after, in reading order. */
  Next: 'next',
} as const;

export type KanbanDirection = (typeof KanbanDirection)[keyof typeof KanbanDirection];

/** Defines the drag state a board shares with its columns and cards. */
export interface KanbanBoardContextValue {
  /** The card being dragged; a live getter. */
  readonly dragging: KanbanDrag | null;

  /** Where the dragged card would land; a live getter. */
  readonly dropTarget: KanbanDropTarget | null;

  /** The id of the board's keyboard hint, which every card references. */
  readonly hintId: string;

  readonly startDrag: (drag: KanbanDrag) => void;
  readonly setDropTarget: (target: KanbanDropTarget | null) => void;
  readonly drop: () => void;
  readonly endDrag: () => void;
  readonly moveByKeyboard: (drag: KanbanDrag, direction: KanbanDirection) => void;
}

export const KanbanBoardKey: InjectionKey<KanbanBoardContextValue> = Symbol('wod.kanbanBoard');

/** Reads the surrounding board and throws outside one. */
export function useKanbanBoardContext(): KanbanBoardContextValue {
  const context = inject(KanbanBoardKey, null);
  if (!context) throw new Error('KanbanColumn and KanbanCard must be used inside <KanbanBoard>');
  return context;
}

/** @internal The column key a `KanbanColumn` shares with its cards. */
export const KanbanColumnKey: InjectionKey<{ readonly columnKey: string }> = Symbol('wod.kanbanColumn');
