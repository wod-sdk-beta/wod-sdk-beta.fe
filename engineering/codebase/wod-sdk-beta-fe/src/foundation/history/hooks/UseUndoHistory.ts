// Vue bindings over both histories: ownership and reactivity through the store's version.

import { computed, toValue, type MaybeRefOrGetter, type ShallowRef, type WritableComputedRef } from 'vue';

import { useStoreVersion } from '../../state/hooks/UseStoreVersion';

import type { HistoryOptions, HistoryStore } from '../HistoryCore';
import { createSnapshotHistory, type SnapshotHistory, type SnapshotRecordOptions } from '../SnapshotHistory';
import { createUndoHistory, type UndoHistory } from '../UndoHistory';

/** Tracks a history's version; read it inside a `computed` to make that computed follow the history. */
export function useHistoryVersion(store: HistoryStore): Readonly<ShallowRef<number>> {
  return useStoreVersion(store);
}

/** Builds the options a scope-owned history is created with, routing the two closure-shaped fields live. */
function scopeOptions(options: MaybeRefOrGetter<HistoryOptions | undefined>): HistoryOptions {
  const initial = toValue(options);
  return {
    maxEntries: initial?.maxEntries,
    coalesceMs: initial?.coalesceMs,
    onError: (error, phase) => toValue(options)?.onError?.(error, phase),
    now: () => (toValue(options)?.now ?? Date.now)(),
  };
}

/** What {@link useUndoHistory} returns — the history plus the cursor that makes it reactive. */
export interface UndoHistoryControls {
  /** The history itself. Stable — pass it down, or to {@link useUndoShortcuts}, unchanged. */
  readonly history: UndoHistory;

  /** The mutation counter; the history's getters are not reactive, so read them beside it. */
  readonly version: Readonly<ShallowRef<number>>;

  /** Whether an undo is available. The pre-derived form of the `version` idiom above. */
  readonly canUndo: Readonly<ShallowRef<boolean>>;

  /** Whether a redo is available. */
  readonly canRedo: Readonly<ShallowRef<boolean>>;
}

/**
 * Creates a command history owned by the scope, with its version and toolbar flags.
 * @param options - `maxEntries` and `coalesceMs` are read once; `onError` and `now` stay live.
 */
export function useUndoHistory(options?: MaybeRefOrGetter<HistoryOptions | undefined>): UndoHistoryControls {
  const history = createUndoHistory(scopeOptions(options));
  const version = useHistoryVersion(history);

  return {
    history,
    version,
    canUndo: computed(() => {
      void version.value;
      return history.canUndo;
    }),
    canRedo: computed(() => {
      void version.value;
      return history.canRedo;
    }),
  };
}

/** Publishes the next state — a value or an updater, plus how this particular change should be recorded. */
export type UndoableStateSetter<TState> = (
  next: TState | ((previous: TState) => TState),
  options?: SnapshotRecordOptions,
) => void;

/** What {@link useUndoableState} returns — the value, its setter, and the history behind them. */
export interface UndoableState<TState> {
  /** The current state, writable for `v-model`; use `setState` to pass a label or coalesce key. */
  readonly state: WritableComputedRef<TState>;

  /** Records the next state — a value or an updater — with optional per-call record options. */
  readonly setState: UndoableStateSetter<TState>;

  /** The full {@link SnapshotHistory}: `undo` / `redo` / `canUndo` / `transact`, and the target for shortcuts. */
  readonly history: SnapshotHistory<TState>;

  /** The mutation cursor, for deriving anything the two flags below do not cover. */
  readonly version: Readonly<ShallowRef<number>>;

  /** Whether an undo is available. */
  readonly canUndo: Readonly<ShallowRef<boolean>>;

  /** Whether a redo is available. */
  readonly canRedo: Readonly<ShallowRef<boolean>>;
}

/** A writable state with a snapshot history behind it; store a function state through an updater. */
export function useUndoableState<TState>(
  initial: TState,
  options?: MaybeRefOrGetter<HistoryOptions | undefined>,
): UndoableState<TState> {
  const history = createSnapshotHistory(initial, scopeOptions(options));
  const version = useHistoryVersion(history);

  const setState: UndoableStateSetter<TState> = (next, recordOptions) => {
    // Resolved against the history's live `present`, not a captured value, so two setters in one tick compose.
    const value = typeof next === 'function' ? (next as (previous: TState) => TState)(history.present) : next;
    history.record(value, recordOptions);
  };

  const state = computed<TState>({
    get: () => {
      void version.value;
      return history.present;
    },
    set: (next) => setState(next),
  });

  return {
    state,
    setState,
    history,
    version,
    canUndo: computed(() => {
      void version.value;
      return history.canUndo;
    }),
    canRedo: computed(() => {
      void version.value;
      return history.canRedo;
    }),
  };
}
