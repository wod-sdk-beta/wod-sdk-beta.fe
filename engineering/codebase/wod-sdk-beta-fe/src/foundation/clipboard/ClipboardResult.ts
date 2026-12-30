import type { ClipboardFailure } from './models/ClipboardFailure';
import type { Result } from '../results';

import { DomExceptionName } from '../dom/enums/DomExceptionName';
import { toError } from '../errors';
import { readErrorName } from '../errors/ErrorRecognizers';
import { ClipboardFailureCode } from './ClipboardFailureCode';

export type { ClipboardFailure } from './models/ClipboardFailure';
export type { ClipboardWriteResult } from './models/ClipboardWriteResult';

/** Defines one MIME-typed payload read off the system clipboard. */
export interface ClipboardReadItem {
  /** The MIME type the platform reported, such as `text/plain` or `image/png`. */
  readonly type: string;

  /** The payload; read a textual type with `blob.text()`. */
  readonly blob: Blob;
}
export type { ClipboardReadTextResult } from './models/ClipboardReadTextResult';
export type { ClipboardReadItemsResult } from './models/ClipboardReadItemsResult';

/** Defines the options of a clipboard read. */
export interface ClipboardReadOptions {
  /** Called once with the error of a `denied` or `failed` result; its own throw is swallowed. */
  readonly onError?: (error: Error) => void;
}

/** Defines the options of a clipboard write. */
export interface ClipboardCopyOptions extends ClipboardReadOptions {
  /** Retries a write the Clipboard API cannot complete through `document.execCommand`; defaults to false. */
  readonly canUseLegacyCopy?: boolean;

  /**
   * The element that triggered the copy; defaults to the focused one.
   *
   * @remarks The legacy path mounts inside its open dialog, and Safari does not focus a clicked button.
   */
  readonly anchor?: Element | null;
}

/** The shape every clipboard result shares, so one reporter serves every entry point. */
type ClipboardOutcome = Result<unknown, ClipboardFailure>;

/** Checks whether a caught value is the platform refusing rather than breaking. */
function isPermissionRefusal(value: unknown): boolean {
  const name = readErrorName(value);
  return name === DomExceptionName.NotAllowed || name === DomExceptionName.Security;
}

/** Turns a caught value into the `denied` or `failed` failure; never throws. */
export function toClipboardFailure(error: unknown): ClipboardFailure {
  const failure = toError(error);
  return isPermissionRefusal(error)
    ? { code: ClipboardFailureCode.Denied, error: failure }
    : { code: ClipboardFailureCode.Failed, error: failure };
}

/**
 * Hands `onError` the error a result carries and returns the result; a throw from the callback is swallowed.
 *
 * @param result The final outcome, after any fallback.
 * @param onError The caller's reporter.
 */
export function reportClipboardOutcome<TResult extends ClipboardOutcome>(
  result: TResult,
  onError: ((error: Error) => void) | undefined,
): TResult {
  if (onError === undefined) return result;
  if (result.ok || !('error' in result.failure)) return result;

  try {
    onError(result.failure.error);
  } catch {
    // The reporter threw; the result still reaches the caller.
  }
  return result;
}
