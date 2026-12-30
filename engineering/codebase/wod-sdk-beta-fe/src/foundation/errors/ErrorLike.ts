/** Defines anything carrying a string `message`; structural, because `instanceof` fails across realms and JSON. */
export interface ErrorLike {
  /** The human-readable description, the one member that makes a value error-like. */
  readonly message: string;

  /** The error kind, such as `'TypeError'`; absent on hand-made shapes. */
  readonly name?: string;

  /** The stack trace, when the source recorded one. */
  readonly stack?: string;

  /** The machine-readable code, such as Node's `'ETIMEDOUT'` or an app code. */
  readonly code?: string | number;

  /** The wrapped failure, the standard `cause`. */
  readonly cause?: unknown;
}

/** @internal Checks whether a value can carry properties: an object or a function. */
export function isObjectLike(value: unknown): value is object {
  return value !== null && (typeof value === 'object' || typeof value === 'function');
}

/** @internal Reads `key` off `source`; a primitive or a throwing getter or trap yields `undefined`. */
export function readMember(source: unknown, key: string): unknown {
  if (!isObjectLike(source)) return undefined;
  try {
    return (source as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

/** @internal Checks `instanceof Error`; a `Proxy` trap can make it throw. */
export function isError(value: unknown): value is Error {
  try {
    return value instanceof Error;
  } catch {
    return false;
  }
}

/** Checks whether a value is an object or function with a string `message`. */
export function isErrorLike(value: unknown): value is ErrorLike {
  return isObjectLike(value) && typeof readMember(value, 'message') === 'string';
}
