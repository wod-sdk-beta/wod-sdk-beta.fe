import { ClipboardFailureCode } from './ClipboardFailureCode';
import {
  reportClipboardOutcome,
  toClipboardFailure,
  type ClipboardReadItem,
  type ClipboardReadItemsResult,
  type ClipboardReadOptions,
  type ClipboardReadTextResult,
} from './ClipboardResult';
import { ClipboardMethodName, clipboardMethod } from './ClipboardSupport';

/** Flattens one `ClipboardItem`, skipping a type that fails to resolve rather than failing the read. */
async function flattenItem(item: ClipboardItem): Promise<Array<ClipboardReadItem>> {
  const flattened: Array<ClipboardReadItem> = [];

  let types: ReadonlyArray<string>;
  try {
    const declared: unknown = item.types;
    if (!Array.isArray(declared)) return flattened;
    types = declared as ReadonlyArray<string>;
  } catch {
    return flattened;
  }

  for (const type of types) {
    if (typeof type !== 'string') continue;
    try {
      const blob = await item.getType(type);
      if (typeof blob === 'object' && blob !== null) flattened.push({ type, blob });
    } catch {
      // This representation is unreadable; the others still are.
    }
  }

  return flattened;
}

/**
 * Reads the clipboard's plain text; never rejects. Needs a user gesture, and Chromium prompts for permission.
 *
 * @param options Error reporting.
 * @remarks For what the user just pasted, read `event.clipboardData` on `paste`: no permission needed.
 */
export async function readText(options?: ClipboardReadOptions): Promise<ClipboardReadTextResult> {
  try {
    const read = clipboardMethod(ClipboardMethodName.ReadText);
    if (read === undefined) return { ok: false, failure: { code: ClipboardFailureCode.Unsupported } };

    const text = await read();
    return typeof text === 'string'
      ? { ok: true, value: text }
      : reportClipboardOutcome(
          {
            ok: false,
            failure: {
              code: ClipboardFailureCode.Failed,
              error: new TypeError('navigator.clipboard.readText resolved with a non-string.'),
            },
          } as const,
          options?.onError,
        );
  } catch (error) {
    return reportClipboardOutcome({ ok: false, failure: toClipboardFailure(error) }, options?.onError);
  }
}

/**
 * Reads every representation on the clipboard, such as a copied image; never rejects.
 *
 * @param options Error reporting.
 */
export async function readItems(options?: ClipboardReadOptions): Promise<ClipboardReadItemsResult> {
  try {
    const read = clipboardMethod(ClipboardMethodName.Read);
    if (read === undefined) return { ok: false, failure: { code: ClipboardFailureCode.Unsupported } };

    const raw: unknown = await read();
    if (!Array.isArray(raw)) {
      return reportClipboardOutcome(
        {
          ok: false,
          failure: {
            code: ClipboardFailureCode.Failed,
            error: new TypeError('navigator.clipboard.read resolved with a non-array.'),
          },
        } as const,
        options?.onError,
      );
    }

    const items: Array<ClipboardReadItem> = [];
    for (const entry of raw as ReadonlyArray<ClipboardItem>) {
      if (typeof entry !== 'object' || entry === null) continue;
      items.push(...(await flattenItem(entry)));
    }

    return { ok: true, value: items };
  } catch (error) {
    return reportClipboardOutcome({ ok: false, failure: toClipboardFailure(error) }, options?.onError);
  }
}
