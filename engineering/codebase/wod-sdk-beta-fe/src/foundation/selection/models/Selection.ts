// Pure immutable selection with a range anchor; an op that changes nothing returns the same state.

/** Represents the identity of a selectable item — the value a surface keys its rows/options by. */
export type SelectionKey = string | number;

/** Defines how many items a surface allows to be selected at once. */
export const SelectionMode = {
  /** Refers to a non-selectable surface — every mutating op is inert. */
  None: 'none',
  /** Refers to at most one selected item — selecting replaces rather than accumulates. */
  Single: 'single',
  /** Refers to any number of selected items, including ranges. */
  Multiple: 'multiple',
} as const;

export type SelectionMode = (typeof SelectionMode)[keyof typeof SelectionMode];

/** Defines the tri-state a header checkbox renders for a key set. */
export const SelectionStatus = {
  /** Refers to none of the given keys being selected — an unchecked box. */
  None: 'none',
  /** Refers to a partial selection — an indeterminate box. */
  Some: 'some',
  /** Refers to every given key being selected — a checked box. */
  All: 'all',
} as const;

export type SelectionStatus = (typeof SelectionStatus)[keyof typeof SelectionStatus];

/** Represents an immutable selection snapshot. Build with {@link createSelection}; never construct by hand. */
export interface SelectionState<TKey extends SelectionKey> {
  /** The mode enforced by every op on this state. */
  readonly mode: SelectionMode;
  /** The selected keys, in the order they were added. */
  readonly keys: ReadonlySet<TKey>;
  /** The last plainly-interacted key — the fixed end of a subsequent range extension, or `null`. */
  readonly anchor: TKey | null;
}

/** Options accepted by the range ops. */
export interface SelectRangeOptions {
  /** Whether a range adds to the selection, the default, or replaces it. */
  readonly isAdditive?: boolean;
}

/** Reports whether two key sets hold the same members — the identity check behind the no-op short circuit. */
function areKeySetsEqual<TKey extends SelectionKey>(a: ReadonlySet<TKey>, b: ReadonlySet<TKey>): boolean {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const key of a) if (!b.has(key)) return false;
  return true;
}

/** Builds the next state, collapsing to the previous reference when nothing actually changed. */
function withSelection<TKey extends SelectionKey>(
  state: SelectionState<TKey>,
  keys: ReadonlySet<TKey>,
  anchor: TKey | null,
): SelectionState<TKey> {
  if (anchor === state.anchor && areKeySetsEqual(state.keys, keys)) return state;
  return { mode: state.mode, keys, anchor };
}

/**
 * Creates a selection state, trimming the seed to the mode; also re-modes an existing one.
 * @param mode - The mode, `multiple` by default.
 * @param keys - The selected keys, in priority order.
 * @param anchor - The range anchor, `null` by default.
 */
export function createSelection<TKey extends SelectionKey>(
  mode: SelectionMode = SelectionMode.Multiple,
  keys: Iterable<TKey> = [],
  anchor: TKey | null = null,
): SelectionState<TKey> {
  if (mode === SelectionMode.None) return { mode, keys: new Set<TKey>(), anchor: null };
  const seeded = new Set<TKey>(keys);
  if (mode === SelectionMode.Single && seeded.size > 1) {
    const first = [...seeded].at(0);
    return {
      mode,
      keys: first === undefined ? new Set<TKey>() : new Set<TKey>([first]),
      anchor,
    };
  }
  return { mode, keys: seeded, anchor };
}

/** Reports whether a key is currently selected. */
export function isSelected<TKey extends SelectionKey>(state: SelectionState<TKey>, key: TKey): boolean {
  return state.keys.has(key);
}

/** The number of selected keys. */
export function selectionCount<TKey extends SelectionKey>(state: SelectionState<TKey>): number {
  return state.keys.size;
}

/** The selected keys as an array, in insertion order — the shape a controlled `onSelectionChange` emits. */
export function selectedKeys<TKey extends SelectionKey>(state: SelectionState<TKey>): ReadonlyArray<TKey> {
  return [...state.keys];
}

/** Selects a key and anchors on it, replacing in `single` mode and doing nothing in `none`. */
export function select<TKey extends SelectionKey>(state: SelectionState<TKey>, key: TKey): SelectionState<TKey> {
  if (state.mode === SelectionMode.None) return state;
  if (state.mode === SelectionMode.Single) return withSelection(state, new Set([key]), key);
  const next = new Set(state.keys);
  next.add(key);
  return withSelection(state, next, key);
}

/** Deselects a selected key and anchors on it, doing nothing otherwise. */
export function deselect<TKey extends SelectionKey>(state: SelectionState<TKey>, key: TKey): SelectionState<TKey> {
  if (state.mode === SelectionMode.None || !state.keys.has(key)) return state;
  const next = new Set(state.keys);
  next.delete(key);
  return withSelection(state, next, key);
}

/** Flips one key and anchors on it, as a plain click does. */
export function toggle<TKey extends SelectionKey>(state: SelectionState<TKey>, key: TKey): SelectionState<TKey> {
  if (state.mode === SelectionMode.None) return state;
  return state.keys.has(key) ? deselect(state, key) : select(state, key);
}

/** Adds every given key in `multiple` mode, keeping the anchor and selections outside them. */
export function selectAll<TKey extends SelectionKey>(
  state: SelectionState<TKey>,
  keys: Iterable<TKey>,
): SelectionState<TKey> {
  if (state.mode !== SelectionMode.Multiple) return state;
  const next = new Set(state.keys);
  for (const key of keys) next.add(key);
  return withSelection(state, next, state.anchor);
}

/** Empties the selection and drops the anchor — with nothing selected there is no range to extend from. */
export function clear<TKey extends SelectionKey>(state: SelectionState<TKey>): SelectionState<TKey> {
  if (state.keys.size === 0 && state.anchor === null) return state;
  return { mode: state.mode, keys: new Set<TKey>(), anchor: null };
}

/** Flips the membership of every given key in `multiple` mode, leaving other keys alone. */
export function invert<TKey extends SelectionKey>(
  state: SelectionState<TKey>,
  keys: Iterable<TKey>,
): SelectionState<TKey> {
  if (state.mode !== SelectionMode.Multiple) return state;
  const next = new Set(state.keys);
  for (const key of keys) {
    if (next.has(key)) next.delete(key);
    else next.add(key);
  }
  return withSelection(state, next, state.anchor);
}

/** Selects every given key unless all are selected, then deselects them, in `multiple` mode. */
export function toggleAll<TKey extends SelectionKey>(
  state: SelectionState<TKey>,
  keys: Iterable<TKey>,
): SelectionState<TKey> {
  if (state.mode !== SelectionMode.Multiple) return state;
  const scope = [...keys];
  if (scope.length === 0) return state;
  if (selectionStatus(state, scope) === SelectionStatus.All) {
    const next = new Set(state.keys);
    for (const key of scope) next.delete(key);
    return withSelection(state, next, state.anchor);
  }
  return selectAll(state, scope);
}

/** Returns `all`, `some` or `none` for the given keys, `none` for an empty list. */
export function selectionStatus<TKey extends SelectionKey>(
  state: SelectionState<TKey>,
  keys: Iterable<TKey>,
): SelectionStatus {
  let total = 0;
  let hit = 0;
  for (const key of keys) {
    total += 1;
    if (state.keys.has(key)) hit += 1;
  }
  if (total === 0 || hit === 0) return SelectionStatus.None;
  return hit === total ? SelectionStatus.All : SelectionStatus.Some;
}

/**
 * Selects the run from `anchor` to `target` in the visible order, keeping the anchor.
 * @remarks `single` selects `target`; a missing `target` does nothing and a missing `anchor` selects it alone.
 */
export function selectRange<TKey extends SelectionKey>(
  state: SelectionState<TKey>,
  anchor: TKey,
  target: TKey,
  orderedKeys: ReadonlyArray<TKey>,
  options: SelectRangeOptions = {},
): SelectionState<TKey> {
  if (state.mode === SelectionMode.None) return state;
  if (state.mode === SelectionMode.Single) return select(state, target);

  const targetIndex = orderedKeys.indexOf(target);
  if (targetIndex === -1) return state;

  const anchorIndex = orderedKeys.indexOf(anchor);
  if (anchorIndex === -1) return withSelection(state, new Set([target]), target);

  const start = Math.min(anchorIndex, targetIndex);
  const end = Math.max(anchorIndex, targetIndex);
  const run = orderedKeys.slice(start, end + 1);

  const isAdditive = options.isAdditive ?? true;
  const next = isAdditive ? new Set(state.keys) : new Set<TKey>();
  for (const key of run) next.add(key);
  return withSelection(state, next, anchor);
}

/** Extends from the state's anchor to `target`, which becomes the anchor when there is none. */
export function extendSelection<TKey extends SelectionKey>(
  state: SelectionState<TKey>,
  target: TKey,
  orderedKeys: ReadonlyArray<TKey>,
  options: SelectRangeOptions = {},
): SelectionState<TKey> {
  return selectRange(state, state.anchor ?? target, target, orderedKeys, options);
}
