import { ClipboardFailureCode } from './ClipboardFailureCode';
import {
  reportClipboardOutcome,
  toClipboardFailure,
  type ClipboardCopyOptions,
  type ClipboardWriteResult,
} from './ClipboardResult';
import { ClipboardMethodName, canCopy, clipboardMethod } from './ClipboardSupport';
import { withLegacyFallback } from './LegacyCopy';

/** The outcome when the engine has no Clipboard API to try. */
const UnsupportedWrite: ClipboardWriteResult = { ok: false, failure: { code: ClipboardFailureCode.Unsupported } };

/** Runs the Clipboard API write, mapping every outcome onto the result union. Never throws. */
async function writeTextThroughApi(text: string): Promise<ClipboardWriteResult> {
  const writeText = clipboardMethod(ClipboardMethodName.WriteText);
  if (writeText === undefined) return UnsupportedWrite;

  try {
    await writeText(text);
    return { ok: true, value: undefined };
  } catch (error) {
    return { ok: false, failure: toClipboardFailure(error) };
  }
}

/**
 * Writes `text` to the clipboard; never rejects. Call it in a user gesture, without which it is `denied`.
 *
 * @param text The text to copy; an empty string clears the clipboard.
 * @param options Error reporting and the legacy-fallback opt-in.
 */
export async function copyText(text: string, options?: ClipboardCopyOptions): Promise<ClipboardWriteResult> {
  try {
    if (typeof text !== 'string') {
      return reportClipboardOutcome(
        {
          ok: false,
          failure: { code: ClipboardFailureCode.Failed, error: new TypeError('copyText expects a string.') },
        } as const,
        options?.onError,
      );
    }

    // Without the API the legacy copy must run in the click itself, so nothing is awaited first.
    const modern = canCopy() ? await writeTextThroughApi(text) : UnsupportedWrite;
    const result = withLegacyFallback(modern, text, options);
    return reportClipboardOutcome(result, options?.onError);
  } catch (error) {
    // Unreachable while the helpers above never throw.
    return reportClipboardOutcome({ ok: false, failure: toClipboardFailure(error) }, options?.onError);
  }
}
