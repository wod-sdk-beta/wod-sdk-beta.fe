// A history of states: each entry keeps before and after, so keep the state immutable.

import { createHistoryCore, type HistoryOptions, type HistoryStore } from './HistoryCore';

/** The state pair one entry carries — travelling is assigning one of these two ends to `present`. */
interface SnapshotPayload<TState> {
  readonly before: TState;
  readonly after: TState;
}

/** Per-call tuning for {@link SnapshotHistory.record}. */
export interface SnapshotRecordOptions {
  /** Human label for menus and history panels (`'Rename'`). Surfaces as `undoLabel` / `redoLabel`. */
  readonly label?: string;

  /** Merges into the previous entry when the key matches inside the coalescing window. */
  readonly coalesceKey?: string;
}

/** A history of states — {@link createSnapshotHistory}'s product. */
export interface SnapshotHistory<TState> extends HistoryStore {
  /** The current state. A live getter: re-read it after every notification. */
  readonly present: TState;

  /** Makes `state` the present and records the step; recording the current state does nothing. */
  readonly record: (state: TState, options?: SnapshotRecordOptions) => void;
}

/** Creates a snapshot history seeded with `initial`. */
export function createSnapshotHistory<TState>(initial: TState, options?: HistoryOptions): SnapshotHistory<TState> {
  let present = initial;

  const core = createHistoryCore<SnapshotPayload<TState>>({
    applyForward: (payload) => {
      present = payload.after;
    },
    applyBackward: (payload) => {
      present = payload.before;
    },
    mergePayloads: (previous, next) => ({ before: previous.before, after: next.after }),
    options,
  });

  // Delegated member by member, since a spread would freeze the live getters.
  return {
    record(state: TState, recordOptions?: SnapshotRecordOptions): void {
      if (Object.is(state, present)) return;
      const before = present;
      present = state;
      core.push({
        label: recordOptions?.label,
        coalesceKey: recordOptions?.coalesceKey,
        payload: { before, after: state },
      });
    },

    transact: core.transact,
    undo: core.undo,
    redo: core.redo,
    clear: core.clear,
    subscribe: core.subscribe,
    version: core.version,

    get present(): TState {
      return present;
    },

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
