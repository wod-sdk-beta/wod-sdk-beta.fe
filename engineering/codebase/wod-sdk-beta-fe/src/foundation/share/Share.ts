import type { ShareSendResult } from './models/ShareSendResult';

import { isAbortError, toError } from '../errors';

import { canShare } from './CanShare';
import { ShareFailureCode } from './ShareFailureCode';
import { toNativeSharePayload, type ShareData } from './ShareData';
export type { ShareFailure } from './models/ShareFailure';
export type { ShareSendResult } from './models/ShareSendResult';

/** Defines the options of a share. */
export interface ShareOptions {
  /** Called with the error of a `denied` or `failed` result; its own throw is swallowed. */
  readonly onError?: (error: Error) => void;
}

/** Hands `onError` the failure and swallows a throw from it, so a typed result never becomes a rejection. */
function reportShareError(onError: ShareOptions['onError'], error: Error): void {
  if (onError === undefined) return;
  try {
    onError(error);
  } catch {
    // The reporter threw; the result still reaches the caller.
  }
}

/**
 * Opens the native share sheet; never rejects. Call it in a user gesture, without which it is `failed`.
 *
 * @param data What to share.
 * @param options Error reporting.
 */
export async function share(data: ShareData, options?: ShareOptions): Promise<ShareSendResult> {
  if (!canShare(data)) return { ok: false, failure: { code: ShareFailureCode.Unsupported } };

  try {
    await navigator.share(toNativeSharePayload(data));
    return { ok: true, value: undefined };
  } catch (error) {
    // The user's own choice: no `onError`, no fallback.
    if (isAbortError(error)) return { ok: false, failure: { code: ShareFailureCode.Cancelled } };

    const failure = toError(error);
    reportShareError(options?.onError, failure);
    return { ok: false, failure: { code: ShareFailureCode.Failed, error: failure } };
  }
}
