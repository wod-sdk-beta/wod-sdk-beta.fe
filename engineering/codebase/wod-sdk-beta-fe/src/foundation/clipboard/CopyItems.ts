import { ClipboardFailureCode } from './ClipboardFailureCode';
import {
  reportClipboardOutcome,
  toClipboardFailure,
  type ClipboardCopyOptions,
  type ClipboardWriteResult,
} from './ClipboardResult';
import { ClipboardMethodName, clipboardItemConstructor, clipboardMethod } from './ClipboardSupport';
import { withLegacyFallback } from './LegacyCopy';

/**
 * Defines the representations of one clipboard entry, keyed by MIME type; a string is wrapped in a `Blob`.
 *
 * @remarks `text/plain`, `text/html` and `image/png` are portable; other types may be refused as `failed`.
 */
export type ClipboardWriteItems = Readonly<Record<string, Blob | string>>;

/** The type of a blob that carries none; most engines refuse it. */
const FallbackMimeType = 'application/octet-stream';

/** The one representation the legacy path can write. */
const PlainTextMimeType = 'text/plain';

/** Pulls the plain-text arm out, for the legacy fallback only. `undefined` unless it is a literal string. */
function plainTextArm(items: ClipboardWriteItems): string | undefined {
  try {
    const value = items[PlainTextMimeType];
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Normalizes every representation to a `Blob` typed with its own key. Throws only if `Blob` itself does. */
function toBlobRecord(items: ClipboardWriteItems): Record<string, Blob> {
  const record: Record<string, Blob> = {};
  for (const [type, value] of Object.entries(items)) {
    record[type] = typeof value === 'string' ? new Blob([value], { type }) : value;
  }
  return record;
}

/** Runs the Clipboard API multi-format write, mapping every outcome onto the result union. Never throws. */
async function writeItemsThroughApi(items: ClipboardWriteItems): Promise<ClipboardWriteResult> {
  const write = clipboardMethod(ClipboardMethodName.Write);
  const ClipboardItemConstructor = clipboardItemConstructor();
  if (write === undefined || ClipboardItemConstructor === undefined)
    return { ok: false, failure: { code: ClipboardFailureCode.Unsupported } };

  try {
    await write([new ClipboardItemConstructor(toBlobRecord(items))]);
    return { ok: true, value: undefined };
  } catch (error) {
    return { ok: false, failure: toClipboardFailure(error) };
  }
}

/**
 * Writes several representations of one payload as one clipboard entry; never rejects. Call it in a user gesture.
 *
 * @param items The representations by MIME type; an empty object is `failed`.
 * @param options Error reporting and the legacy fallback, which writes only a literal `text/plain` string.
 */
export async function copyItems(
  items: ClipboardWriteItems,
  options?: ClipboardCopyOptions,
): Promise<ClipboardWriteResult> {
  try {
    if (typeof items !== 'object' || items === null) {
      return reportClipboardOutcome(
        {
          ok: false,
          failure: {
            code: ClipboardFailureCode.Failed,
            error: new TypeError('copyItems expects an object keyed by MIME type.'),
          },
        } as const,
        options?.onError,
      );
    }

    if (Object.keys(items).length === 0) {
      return reportClipboardOutcome(
        {
          ok: false,
          failure: {
            code: ClipboardFailureCode.Failed,
            error: new Error('copyItems was given no representations to write.'),
          },
        } as const,
        options?.onError,
      );
    }

    const result = withLegacyFallback(await writeItemsThroughApi(items), plainTextArm(items), options);
    return reportClipboardOutcome(result, options?.onError);
  } catch (error) {
    return reportClipboardOutcome({ ok: false, failure: toClipboardFailure(error) }, options?.onError);
  }
}

/**
 * Writes one binary payload, such as a generated image, to the clipboard; never rejects.
 *
 * @param blob The payload.
 * @param mimeType The type to write it under; defaults to the blob's own.
 * @param options Error reporting; `canUseLegacyCopy` has no effect, as the legacy path writes text only.
 */
export async function copyBlob(
  blob: Blob,
  mimeType?: string,
  options?: ClipboardCopyOptions,
): Promise<ClipboardWriteResult> {
  try {
    if (typeof blob !== 'object' || blob === null) {
      return reportClipboardOutcome(
        {
          ok: false,
          failure: { code: ClipboardFailureCode.Failed, error: new TypeError('copyBlob expects a Blob.') },
        } as const,
        options?.onError,
      );
    }

    const ownType: unknown = (blob as { type?: unknown }).type;
    const type = mimeType ?? (typeof ownType === 'string' && ownType.length > 0 ? ownType : FallbackMimeType);

    return await copyItems({ [type]: blob }, options);
  } catch (error) {
    return reportClipboardOutcome({ ok: false, failure: toClipboardFailure(error) }, options?.onError);
  }
}
