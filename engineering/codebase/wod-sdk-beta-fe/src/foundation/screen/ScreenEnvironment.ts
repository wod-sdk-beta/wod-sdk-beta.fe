/** Checks whether `value` is callable; call sites cast to their own signature before invoking. */
export function isFunction(value: unknown): boolean {
  return typeof value === 'function';
}

/** Returns the global `document`, or `undefined` under SSR and in a worker. */
export function getDocument(): Document | undefined {
  try {
    return typeof document === 'undefined' ? undefined : document;
  } catch {
    // A host that throws on the global itself has no DOM.
    return undefined;
  }
}

/** Returns the global `navigator`, or `undefined`; Node has one with none of the members used here. */
export function getNavigator(): Navigator | undefined {
  try {
    return typeof navigator === 'undefined' ? undefined : navigator;
  } catch {
    return undefined;
  }
}

/** Returns the global `screen`, or `undefined`. */
export function getScreen(): Screen | undefined {
  try {
    return typeof screen === 'undefined' ? undefined : screen;
  } catch {
    return undefined;
  }
}
