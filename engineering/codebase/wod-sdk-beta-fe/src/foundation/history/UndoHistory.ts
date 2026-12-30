// A history of reversible actions; the caller guarantees each `undo` reverses its `do`.

import { createHistoryCore, type HistoryOptions, type HistoryStore } from './HistoryCore';

/** One reversible unit of work — what a command-based history stores and travels over. */
export interface UndoableAction {
  /** Human label for menus and history panels (`'Delete row'`). Surfaces as `undoLabel` / `redoLabel`. */
  readonly label?: string;

  /** Applies the change; called by `redo` and `execute`, never by `push`. */
  readonly do: () => void;

  /** Reverses the change. Must undo exactly what `do` applies, or the app and its history drift apart. */
  readonly undo: () => void;

  /** Merges into the previous action when the key matches inside the coalescing window. */
  readonly coalesceKey?: string;
}

/** The travel work one entry carries, once the core has taken ownership of the label and coalescing key. */
interface SingleAction {
  readonly do: () => void;
  readonly undo: () => void;
}

type ActionPayload = SingleAction | { readonly previous: ActionPayload; readonly next: ActionPayload };

/** Replays grouped actions iteratively without consuming the JavaScript call stack. */
function applyActions(payload: ActionPayload, forward: boolean): void {
  const pending = [payload];
  while (pending.length > 0) {
    const current = pending.pop()!;
    if ('previous' in current) {
      if (forward) pending.push(current.next, current.previous);
      else pending.push(current.previous, current.next);
    } else if (forward) current.do();
    else current.undo();
  }
}

/** A history of reversible actions — {@link createUndoHistory}'s product. */
export interface UndoHistory extends HistoryStore {
  /** Records an action already applied, truncating the redo branch. */
  readonly push: (action: UndoableAction) => void;

  /** Runs `do`, then records it; a throwing `do` records nothing. */
  readonly execute: (action: UndoableAction) => void;
}

/** Creates a command-based history. */
export function createUndoHistory(options?: HistoryOptions): UndoHistory {
  const core = createHistoryCore<ActionPayload>({
    applyForward: (payload) => applyActions(payload, true),
    applyBackward: (payload) => applyActions(payload, false),
    mergePayloads: (previous, next) => ({ previous, next }),
    options,
  });

  /** Records an action without running it. */
  function push(action: UndoableAction): void {
    core.push({
      label: action.label,
      coalesceKey: action.coalesceKey,
      payload: { do: action.do, undo: action.undo },
    });
  }

  // Delegated member by member, since a spread would freeze the live getters.
  return {
    push,

    execute(action: UndoableAction): void {
      action.do();
      push(action);
    },

    transact: core.transact,
    undo: core.undo,
    redo: core.redo,
    clear: core.clear,
    subscribe: core.subscribe,
    version: core.version,

    get canUndo(): boolean {
      return core.canUndo;
    },

    get canRedo(): boolean {
      return core.canRedo;
    },

    get size(): number {
      return core.size;
    },

    get undoLabel(): string | undefined {
      return core.undoLabel;
    },

    get redoLabel(): string | undefined {
      return core.redoLabel;
    },
  };
}
