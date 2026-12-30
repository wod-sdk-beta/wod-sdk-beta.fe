import { isObjectLike, readMember } from './ErrorLike';
import { toError } from './ToError';

/** The default number of links a `cause` walk yields. */
export const DefaultMaxCauseDepth = 8;

/** Resolves a caller-supplied cap to a finite number of at least 1. */
function resolveCap(maxDepth: number): number {
  return Number.isFinite(maxDepth) ? Math.max(1, Math.trunc(maxDepth)) : DefaultMaxCauseDepth;
}

/** Returns the raw `cause` a value wraps, or `undefined`; never throws. */
export function getErrorCause(error: unknown): unknown {
  return readMember(error, 'cause');
}

/**
 * Walks the `cause` chain from the head down, normalizing each link; never empty and never throws.
 *
 * @param error The caught value.
 * @param maxDepth The most links returned.
 * @remarks Links are tracked by identity, so a circular chain stops at the repeat.
 */
export function flattenErrorChain(error: unknown, maxDepth: number = DefaultMaxCauseDepth): Array<Error> {
  try {
    const cap = resolveCap(maxDepth);
    const chain: Array<Error> = [];
    // Raw links: `toError` makes a new `Error` for a non-Error, so normalized identity never repeats.
    const seen = new Set<unknown>();
    let current: unknown = error;

    while (chain.length < cap) {
      if (isObjectLike(current)) {
        if (seen.has(current)) break;
        seen.add(current);
      }
      chain.push(toError(current));

      const cause = getErrorCause(current);
      if (cause === undefined || cause === null) break;
      current = cause;
    }

    return chain;
  } catch {
    return [toError(error)];
  }
}
