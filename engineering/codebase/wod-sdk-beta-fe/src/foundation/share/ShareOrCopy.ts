import type { ShareSendOrCopyResult } from './models/ShareSendOrCopyResult';

import { copyText } from '../clipboard/CopyText';

import { share, type ShareOptions } from './Share';
import { shareFallbackText, type ShareData } from './ShareData';
import { ShareFailureCode } from './ShareFailureCode';
import { ShareOutcome } from './ShareOutcome';
export type { ShareSendOrCopyResult } from './models/ShareSendOrCopyResult';

/** Defines the options of a share with a copy fallback. */
export interface ShareOrCopyOptions extends ShareOptions {
  /** Copies the payload when sharing is unsupported; defaults to true. */
  readonly fallbackToCopy?: boolean;
}

/** Copies `text`, mapping the clipboard outcome onto the share result. */
async function copyToClipboard(text: string, options?: ShareOptions): Promise<ShareSendOrCopyResult> {
  const copied = await copyText(text, { canUseLegacyCopy: true, onError: options?.onError });
  return copied.ok ? { ok: true, value: ShareOutcome.Copied } : copied;
}

/**
 * Shares natively, copying the payload's text instead where sharing is unsupported; never rejects.
 *
 * @param data What to share; a files-only payload has nothing to copy and stays `unsupported`.
 * @param options Error reporting and the fallback switch.
 */
export async function shareOrCopy(data: ShareData, options?: ShareOrCopyOptions): Promise<ShareSendOrCopyResult> {
  const result = await share(data, options);
  if (result.ok) return { ok: true, value: ShareOutcome.Shared };
  if (result.failure.code !== ShareFailureCode.Unsupported) return result;
  if (options?.fallbackToCopy === false) return result;

  const text = shareFallbackText(data);
  if (text === undefined) return result;

  return copyToClipboard(text, options);
}
