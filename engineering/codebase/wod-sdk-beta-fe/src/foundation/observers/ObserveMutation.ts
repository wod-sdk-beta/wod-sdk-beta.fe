// Vue-free mutation observing that never passes an init the DOM would throw on.

/** The `MutationObserverInit` flags, with a readonly `attributeFilter`. */
export interface MutationOptions {
  /** Watch additions and removals of direct children. Defaults to `true` only when nothing else is requested. */
  readonly childList?: boolean;

  /** Watch attribute changes on the target. Implied by `attributeFilter` / `attributeOldValue`. */
  readonly attributes?: boolean;

  /** Watch text content changes. Implied by `characterDataOldValue`. */
  readonly characterData?: boolean;

  /** Extend every other flag to the whole subtree rather than the target alone. Off on its own — never enough. */
  readonly subtree?: boolean;

  /** Watches only these attributes, which avoids a report for every class change. */
  readonly attributeFilter?: ReadonlyArray<string>;

  /** Include the previous value on each attribute record. */
  readonly attributeOldValue?: boolean;

  /** Include the previous value on each character-data record. */
  readonly characterDataOldValue?: boolean;
}

/** A disposer that is safe to call more than once. */
export type Disposer = () => void;

/** Shared no-op for the unsupported path, so the caller's cleanup is unconditional. */
const NoopDisposer: Disposer = () => {};

/** Whether a usable `MutationObserver` exists — false on the server. */
export function supportsMutationObserver(): boolean {
  return typeof MutationObserver !== 'undefined';
}

/**
 * Builds a valid init, adding the implied flags and `childList` for an empty one.
 * @param options - The options.
 * @returns An init `observe` accepts.
 */
function toMutationInit(options?: MutationOptions): MutationObserverInit {
  const attributes =
    options?.attributes ?? (options?.attributeFilter !== undefined || options?.attributeOldValue === true);
  const characterData = options?.characterData ?? options?.characterDataOldValue === true;
  const childList = options?.childList ?? false;

  // Nothing asked for ⇒ the caller meant "tell me when the children change", not "throw".
  if (!attributes && !characterData && !childList) {
    return { childList: true, subtree: options?.subtree ?? false };
  }

  const init: MutationObserverInit = {
    childList,
    attributes,
    characterData,
    subtree: options?.subtree ?? false,
  };
  if (options?.attributeFilter !== undefined) init.attributeFilter = [...options.attributeFilter];
  if (options?.attributeOldValue !== undefined) init.attributeOldValue = options.attributeOldValue;
  if (options?.characterDataOldValue !== undefined) {
    init.characterDataOldValue = options.characterDataOldValue;
  }
  return init;
}

/**
 * Observes DOM mutations on a node and returns a disposer.
 *
 * @param node The target to watch. Any `Node` — an element, but a text node or fragment works too.
 * @param callback Receives the batch of records plus the observer, so a caller can stop from inside.
 * @param options Which mutation kinds to report; defaults to `{ childList: true }`.
 * @returns An idempotent disposer. A no-op when `MutationObserver` is unavailable.
 */
export function observeMutation(
  node: Node,
  callback: (records: ReadonlyArray<MutationRecord>, observer: MutationObserver) => void,
  options?: MutationOptions,
): Disposer {
  if (!supportsMutationObserver()) return NoopDisposer;

  let disposed = false;
  const observer = new MutationObserver((records, self) => {
    if (!disposed) callback(records, self);
  });

  observer.observe(node, toMutationInit(options));

  return () => {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
  };
}
