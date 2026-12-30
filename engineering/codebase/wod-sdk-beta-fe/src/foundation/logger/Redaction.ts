import type { LogContext } from './LogRecord';
import { matchesName, SensitiveNameFragments } from './SensitiveNames';

/** The key fragments redacted by default. */
export const DefaultRedactKeys: ReadonlyArray<string> = SensitiveNameFragments;

/** The text over a redacted value. */
export const DefaultRedactionMask = '[redacted]';

/** The text of a value that refers back to one of its own parents. */
export const CircularMarker = '[circular]';

/** The text of a property whose read threw. */
export const UnreadableMarker = '[unreadable]';

/** The text of a subtree past {@link DefaultMaxRedactDepth}, which is dropped. */
export const TruncatedMarker = '[truncated]';

/** The levels read before truncating. */
export const DefaultMaxRedactDepth = 8;

/** @internal Checks for a plain object, one of prototype `Object.prototype` or `null`. */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  try {
    const prototype: unknown = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

/** Reads one property; a throwing getter or trap reads as unreadable. */
function readProperty(source: Record<string, unknown>, key: string): unknown {
  try {
    return source[key];
  } catch {
    return UnreadableMarker;
  }
}

/** Lists the own enumerable keys, none when the trap throws. */
function readKeys(source: Record<string, unknown>): ReadonlyArray<string> {
  try {
    return Object.keys(source);
  } catch {
    return [];
  }
}

/** Copies a value with matched keys masked, entering only arrays and plain objects. */
function redactValue(
  value: unknown,
  keys: ReadonlyArray<string>,
  mask: string,
  depth: number,
  path: Set<object>,
): unknown {
  if (!Array.isArray(value) && !isPlainObject(value)) return value;

  const container: object = value;
  if (path.has(container)) return CircularMarker;
  if (depth >= DefaultMaxRedactDepth) return TruncatedMarker;

  path.add(container);
  try {
    if (Array.isArray(value)) {
      const items: Array<unknown> = [];
      // `for…of` keeps a hole apart from a stored `undefined` under `noUncheckedIndexedAccess`.
      for (const item of value) items.push(redactValue(item, keys, mask, depth + 1, path));
      return items;
    }

    const copy: Record<string, unknown> = {};
    for (const key of readKeys(value)) {
      Object.defineProperty(copy, key, {
        value: matchesName(key, keys) ? mask : redactValue(readProperty(value, key), keys, mask, depth + 1, path),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return copy;
  } finally {
    path.delete(container);
  }
}

/**
 * Copies a context with the values of matching keys masked at any depth; the source is not touched.
 *
 * @remarks The result is a fresh plain object safe to serialize; a hostile input degrades to markers.
 */
export function redactContext(
  context: LogContext,
  redactKeys: ReadonlyArray<string> = DefaultRedactKeys,
  mask: string = DefaultRedactionMask,
): LogContext {
  try {
    const redacted = redactValue(context, redactKeys, mask, 0, new Set<object>());
    // Non-plain input is not walked, so it cannot be proven safe and is dropped.
    return isPlainObject(redacted) ? redacted : {};
  } catch {
    return {};
  }
}
