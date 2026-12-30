import { toNativeSharePayload, type ShareData } from './ShareData';

/** Checks whether `navigator.share` exists; false under SSR. */
function hasNativeShare(): boolean {
  try {
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  } catch {
    // A throwing getter reads as absent.
    return false;
  }
}

/**
 * Checks whether `share` can hand `data` to a native share sheet; false under SSR.
 *
 * @remarks Files are asked through `navigator.canShare`; a browser without it counts as unable.
 */
export function canShare(data?: ShareData): boolean {
  if (!hasNativeShare()) return false;
  if (data?.files === undefined) return true;

  try {
    if (typeof navigator.canShare !== 'function') return false;
    return navigator.canShare(toNativeSharePayload(data)) === true;
  } catch {
    // A partial implementation may throw; unverifiable reads as unsupported.
    return false;
  }
}
