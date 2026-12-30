import { AriaAttribute } from '../dom/enums/AriaAttribute';
import { ClipboardFailureCode } from './ClipboardFailureCode';
import { toClipboardFailure, type ClipboardCopyOptions, type ClipboardWriteResult } from './ClipboardResult';
import { canLegacyCopy } from './ClipboardSupport';

/** Off-screen but laid out: `display: none` cannot be selected, so it would copy nothing. */
const HiddenTextareaCss =
  'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;margin:0;border:none;outline:none;box-shadow:none;background:transparent;opacity:0;pointer-events:none;';

/** Returns the trigger's open dialog, else the body: a modal's focus trap empties a selection outside it. */
function mountPoint(active: Element | null): HTMLElement {
  try {
    const dialog = active?.closest('dialog[open], [role="dialog"], [role="alertdialog"]');
    if (dialog instanceof HTMLElement) return dialog;
  } catch {
    // No `closest`, or a refused selector: the body is always valid.
  }
  return document.body;
}

/** Captures the user's selection ranges so the copy does not lose them. */
function saveSelection(): Array<Range> {
  try {
    const selection = document.getSelection();
    if (selection === null) return [];
    return Array.from({ length: selection.rangeCount }, (_, index) => selection.getRangeAt(index));
  } catch {
    return [];
  }
}

/** Puts the captured ranges back; the nodes they held may be gone. */
function restoreSelection(ranges: ReadonlyArray<Range>): void {
  try {
    const selection = document.getSelection();
    if (selection === null) return;
    selection.removeAllRanges();
    for (const range of ranges) selection.addRange(range);
  } catch {
    // The selection is cosmetic next to a completed copy.
  }
}

/** Restores focus to what held it before the textarea took it. */
function restoreFocus(previous: Element | null): void {
  try {
    if (previous === null) return;
    const focus = (previous as { focus?: unknown }).focus;
    if (typeof focus !== 'function') return;
    (previous as HTMLElement).focus({ preventScroll: true });
  } catch {
    // The previously focused element is gone or refuses focus. Not worth failing a completed copy over.
  }
}

/** Detaches the temporary textarea. */
function detach(element: HTMLTextAreaElement): void {
  try {
    if (typeof element.remove === 'function') {
      element.remove();
      return;
    }
    element.parentNode?.removeChild(element);
  } catch {
    // Nothing further to try. The failure to detach must not mask the copy's own result.
  }
}

/**
 * Copies `text` synchronously through `document.execCommand('copy')`; never throws. Needs a user gesture.
 *
 * @param text The text to copy.
 * @param anchor The element that triggered the copy; defaults to the focused one.
 * @deprecated Prefer `copyText`, which falls back here only on `canUseLegacyCopy: true`.
 */
export function legacyCopyText(text: string, anchor?: Element | null): ClipboardWriteResult {
  if (!canLegacyCopy()) return { ok: false, failure: { code: ClipboardFailureCode.Unsupported } };

  let element: HTMLTextAreaElement | undefined;
  let previouslyFocused: Element | null = null;
  let previousSelection: Array<Range> = [];

  try {
    const body: unknown = document.body;
    if (typeof body !== 'object' || body === null)
      return { ok: false, failure: { code: ClipboardFailureCode.Unsupported } };

    previouslyFocused = document.activeElement;
    previousSelection = saveSelection();

    element = document.createElement('textarea');
    element.value = text;
    element.setAttribute(AriaAttribute.Hidden, 'true');
    element.setAttribute('tabindex', '-1');
    element.setAttribute('readonly', 'readonly');
    element.style.cssText = HiddenTextareaCss;

    mountPoint(anchor ?? previouslyFocused).appendChild(element);

    element.focus({ preventScroll: true });
    element.select();
    element.setSelectionRange(0, text.length);

    const copied = document.execCommand('copy');
    return copied
      ? { ok: true, value: undefined }
      : {
          ok: false,
          failure: {
            code: ClipboardFailureCode.Failed,
            error: new Error('document.execCommand("copy") reported failure.'),
          },
        };
  } catch (error) {
    return { ok: false, failure: toClipboardFailure(error) };
  } finally {
    if (element !== undefined) detach(element);
    restoreSelection(previousSelection);
    restoreFocus(previouslyFocused);
  }
}

/**
 * Retries a write the Clipboard API did not complete through the legacy path, when the caller opted in.
 *
 * @param modern The result of the Clipboard API path, kept when both fail and that API was present.
 * @param text The plain-text payload, or `undefined` when the write has none.
 * @param options The caller's options.
 */
export function withLegacyFallback(
  modern: ClipboardWriteResult,
  text: string | undefined,
  options: ClipboardCopyOptions | undefined,
): ClipboardWriteResult {
  if (modern.ok) return modern;
  if (options?.canUseLegacyCopy !== true) return modern;
  if (text === undefined) return modern;

  const legacy = legacyCopyText(text, options.anchor);
  if (legacy.ok) return legacy;
  return modern.failure.code === ClipboardFailureCode.Unsupported ? legacy : modern;
}
