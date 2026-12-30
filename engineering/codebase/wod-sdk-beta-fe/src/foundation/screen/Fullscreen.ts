import { DomExceptionName } from '../dom/enums/DomExceptionName';
import { toError } from '../errors';
import { readMember } from '../errors/ErrorLike';

import { getDocument, isFunction } from './ScreenEnvironment';
import { ScreenFailureCode } from './enums/ScreenFailureCode';
import type { ScreenFailure, ScreenRequestResult } from './ScreenOutcome';

/** Matches how browsers word an activation failure — checked before the error's type, which browsers vary on. */
const GestureRejectionPattern = /user (?:gesture|activation)|transient activation|user-activation/i;

/** A fullscreen request or exit. Safari's prefixed form returns `undefined` rather than a promise. */
type FullscreenCall = (this: unknown) => Promise<void> | void;

/** Classifies explicit platform evidence; ambiguous TypeError failures retain their diagnostics. */
function classifyFullscreenRejection(cause: unknown): ScreenFailure {
  const error = toError(cause);

  if (GestureRejectionPattern.test(error.message)) return { code: ScreenFailureCode.RequiresGesture, error };
  if (error.name === DomExceptionName.NotAllowed || error.name === DomExceptionName.Security)
    return { code: ScreenFailureCode.Denied, error };

  return { code: ScreenFailureCode.Failed, error };
}

/** Picks the standard member off `source`, falling back to its WebKit-prefixed twin. */
function pickPrefixed(source: unknown, standard: string, prefixed: string): FullscreenCall | undefined {
  const method = readMember(source, standard) ?? readMember(source, prefixed);
  return isFunction(method) ? (method as FullscreenCall) : undefined;
}

/** Returns the fullscreen element, standard or WebKit-prefixed; `null` when none, and under SSR. */
export function getFullscreenElement(): Element | null {
  const doc = getDocument();
  if (doc === undefined) return null;

  const standard = readMember(doc, 'fullscreenElement');
  if (standard !== null && standard !== undefined) return standard as Element;

  const prefixed = readMember(doc, 'webkitFullscreenElement');
  if (prefixed !== null && prefixed !== undefined) return prefixed as Element;

  return null;
}

/** Checks whether anything is fullscreen right now; `useFullscreen` is the reactive form. */
export function isFullscreen(): boolean {
  return getFullscreenElement() !== null;
}

/**
 * Checks whether the Fullscreen API is present; `false` under SSR.
 *
 * @remarks Presence, not permission: an iframe without `allow="fullscreen"` answers `true` and its request fails.
 */
export function isFullscreenSupported(): boolean {
  const doc = getDocument();
  if (doc === undefined) return false;

  const root = readMember(doc, 'documentElement');
  return isFunction(readMember(root, 'requestFullscreen')) || isFunction(readMember(root, 'webkitRequestFullscreen'));
}

/**
 * Presents `element` (default: the document root) fullscreen; never rejects. Call it inside a user gesture.
 *
 * @param element The element to present.
 */
export async function enterFullscreen(element?: Element): Promise<ScreenRequestResult> {
  const doc = getDocument();
  if (doc === undefined) return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  const target = element ?? (readMember(doc, 'documentElement') as Element | null | undefined);
  if (target === null || target === undefined) return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  const request = pickPrefixed(target, 'requestFullscreen', 'webkitRequestFullscreen');
  if (request === undefined) return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  try {
    // Safari's prefixed form returns `undefined`, which `await` passes through.
    await request.call(target);
    return { ok: true, value: undefined };
  } catch (error) {
    return { ok: false, failure: classifyFullscreenRejection(error) };
  }
}

/** Leaves fullscreen; succeeds when nothing is fullscreen, and never rejects. */
export async function exitFullscreen(): Promise<ScreenRequestResult> {
  const doc = getDocument();
  if (doc === undefined) return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  const exit = pickPrefixed(doc, 'exitFullscreen', 'webkitExitFullscreen');
  if (exit === undefined) return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  if (getFullscreenElement() === null) return { ok: true, value: undefined };

  try {
    await exit.call(doc);
    return { ok: true, value: undefined };
  } catch (error) {
    return { ok: false, failure: classifyFullscreenRejection(error) };
  }
}

/**
 * Exits fullscreen when something is presented, else enters with `element`; entering needs a user gesture.
 *
 * @param element The element to present when entering.
 */
export function toggleFullscreen(element?: Element): Promise<ScreenRequestResult> {
  return isFullscreen() ? exitFullscreen() : enterFullscreen(element);
}

/**
 * Subscribes `listener` to fullscreen transitions and returns the unsubscribe; a no-op under SSR.
 *
 * @remarks A browser firing both the standard and the WebKit event calls `listener` twice, so never count calls.
 */
export function onFullscreenChange(listener: () => void): () => void {
  const doc = getDocument();
  if (doc === undefined || !isFunction(readMember(doc, 'addEventListener'))) {
    return () => {
      // No DOM to unsubscribe from. A no-op keeps the caller's teardown path uniform.
    };
  }

  const handler = (): void => {
    listener();
  };

  doc.addEventListener('fullscreenchange', handler);
  doc.addEventListener('webkitfullscreenchange', handler);

  return () => {
    doc.removeEventListener('fullscreenchange', handler);
    doc.removeEventListener('webkitfullscreenchange', handler);
  };
}
