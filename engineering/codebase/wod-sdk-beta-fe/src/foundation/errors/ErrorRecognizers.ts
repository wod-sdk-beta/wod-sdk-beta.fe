import { DomExceptionName } from '../dom/enums/DomExceptionName';
import { readMember } from './ErrorLike';

/** @internal Reads a value's `name` as a string; a throwing getter reads as absent. */
export function readErrorName(value: unknown): string | undefined {
  const name = readMember(value, 'name');
  return typeof name === 'string' ? name : undefined;
}

/**
 * Checks whether a caught value is a cancellation, the `AbortError` of `fetch` and `AbortController`.
 *
 * @remarks Matched on `name`, not `instanceof`, so another realm and a plain `{ name: 'AbortError' }` count.
 */
export function isAbortError(value: unknown): boolean {
  return readErrorName(value) === DomExceptionName.Abort;
}

/** Checks whether a caught value is a timeout, by the `TimeoutError` name alone and never by message text. */
export function isTimeoutError(value: unknown): boolean {
  return readErrorName(value) === DomExceptionName.Timeout;
}
