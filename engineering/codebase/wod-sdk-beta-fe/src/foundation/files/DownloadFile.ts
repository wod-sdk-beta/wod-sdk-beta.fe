import { LosslessJson } from '../json';
import { safeFileName } from './FileName';

/** @internal How long the object URL outlives the click (ms): Safari and a large file are read after it returns. */
const RevokeDelayMs = 40_000;

/** Checks for a DOM, absent in SSR and Node. */
function hasDocument(): boolean {
  return typeof document !== 'undefined';
}

/**
 * Downloads a blob under a safe version of `filename` and releases its object URL 40 s later.
 *
 * @returns Whether the download was dispatched; `false` without a `document`.
 */
export function downloadBlob(blob: Blob, filename: string): boolean {
  if (!hasDocument()) return false;

  const url = URL.createObjectURL(blob);
  let anchor: HTMLAnchorElement | undefined;
  try {
    anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = safeFileName(filename);
    // Firefox downloads only through a connected anchor.
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    return true;
  } finally {
    anchor?.remove();
    // Also runs when dispatch throws; nothing clears the timer, so the address is always released.
    setTimeout(() => URL.revokeObjectURL(url), RevokeDelayMs);
  }
}

/** Downloads a string as a file, as UTF-8 plain text by default. */
export function downloadText(text: string, filename: string, mimeType = 'text/plain;charset=utf-8'): boolean {
  if (!hasDocument()) return false;
  return downloadBlob(new Blob([text], { type: mimeType }), filename);
}

/** Downloads lossless JSON, indented by 2; an unsupported value throws. */
export function downloadJson(value: unknown, filename: string, space: number = 2): boolean {
  if (!hasDocument()) return false;
  const encoded = LosslessJson.stringify(value, { space });
  if (!encoded.ok) throw new TypeError(encoded.failure.message);
  return downloadText(encoded.value, filename, 'application/json;charset=utf-8');
}
