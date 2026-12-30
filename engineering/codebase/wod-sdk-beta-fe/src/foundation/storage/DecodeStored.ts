// The one decode step of the persistence surfaces, for values written outside this code.

/** Accepts a stored JSON value as `T`, or answers `undefined` for a shape it does not recognise. */
export type PersistentDecoder<T> = (stored: unknown) => T | undefined;

/** Returns the decoded value, or `undefined` when `decode` rejects or throws; without it the value is trusted. */
export function decodeStored<T>(stored: unknown, decode?: PersistentDecoder<T>): T | undefined {
  if (decode === undefined) return stored as T;

  try {
    return decode(stored);
  } catch {
    return undefined;
  }
}
