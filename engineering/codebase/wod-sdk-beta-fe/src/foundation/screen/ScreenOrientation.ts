import type { OrientationLockResult } from './models/OrientationLockResult';
import type { OrientationLockFailure } from './models/OrientationLockFailure';

import { DomExceptionName } from '../dom/enums/DomExceptionName';
import { toError } from '../errors';
import { readMember } from '../errors/ErrorLike';

import { getScreen, isFunction } from './ScreenEnvironment';
import { OrientationLockFailureCode } from './enums/OrientationLockFailureCode';
import { ScreenFailureCode } from './enums/ScreenFailureCode';
import type { ScreenRequestResult } from './ScreenOutcome';

/** Defines an orientation the platform reports, spelled as `screen.orientation.type` spells it. */
export const ScreenOrientationType = {
  /** Refers to upright, natural portrait. */
  PortraitPrimary: 'portrait-primary',
  /** Refers to upside-down portrait. */
  PortraitSecondary: 'portrait-secondary',
  /** Refers to a quarter turn from natural portrait. */
  LandscapePrimary: 'landscape-primary',
  /** Refers to the other quarter turn. */
  LandscapeSecondary: 'landscape-secondary',
} as const;

export type ScreenOrientationType = (typeof ScreenOrientationType)[keyof typeof ScreenOrientationType];

/** Defines a lock target the platform accepts: four orientations and four relative ones. */
export const ScreenOrientationLock = {
  /** Refers to any orientation. */
  Any: 'any',
  /** Refers to the device's natural orientation. */
  Natural: 'natural',
  /** Refers to either portrait orientation. */
  Portrait: 'portrait',
  /** Refers to either landscape orientation. */
  Landscape: 'landscape',
  /** Refers to upright portrait only. */
  PortraitPrimary: 'portrait-primary',
  /** Refers to upside-down portrait only. */
  PortraitSecondary: 'portrait-secondary',
  /** Refers to one landscape direction only. */
  LandscapePrimary: 'landscape-primary',
  /** Refers to the other landscape direction only. */
  LandscapeSecondary: 'landscape-secondary',
} as const;

export type ScreenOrientationLock = (typeof ScreenOrientationLock)[keyof typeof ScreenOrientationLock];
export type { OrientationLockFailure } from './models/OrientationLockFailure';
export type { OrientationLockResult } from './models/OrientationLockResult';

/** `ScreenOrientation.lock`, as the platform exposes it. */
type OrientationLockCall = (this: unknown, orientation: string) => Promise<void>;

/** `ScreenOrientation.unlock`, as the platform exposes it — synchronous and void, unlike `lock`. */
type OrientationUnlockCall = (this: unknown) => void;

/** Matches how browsers word the fullscreen precondition, which they report with varying error names. */
const FullscreenRequirementPattern = /fullscreen/i;

/** The reported orientations, for validating whatever the platform actually puts in `screen.orientation.type`. */
const KnownOrientationTypes: ReadonlyArray<string> = Object.values(ScreenOrientationType);

/** The `screen.orientation` object, or `undefined` where the API is absent (older iOS, SSR). */
function getScreenOrientation(): unknown {
  return readMember(getScreen(), 'orientation');
}

/** Whether `value` is one of the four orientations the platform is specified to report. */
function isOrientationType(value: unknown): value is ScreenOrientationType {
  return typeof value === 'string' && KnownOrientationTypes.includes(value);
}

/** Sorts a rejected `lock()` into a failure code. */
function classifyOrientationRejection(cause: unknown): OrientationLockFailure {
  const error = toError(cause);

  // The message first: browsers disagree on the error name here, but all say "fullscreen".
  if (FullscreenRequirementPattern.test(error.message))
    return { code: OrientationLockFailureCode.RequiresFullscreen, error };
  if (error.name === DomExceptionName.Security) return { code: OrientationLockFailureCode.RequiresFullscreen, error };
  // Desktop Chromium: the device cannot lock at all.
  if (error.name === DomExceptionName.NotSupported) return { code: ScreenFailureCode.Unsupported };
  if (error.name === DomExceptionName.NotAllowed) return { code: ScreenFailureCode.Denied, error };

  return { code: ScreenFailureCode.Failed, error };
}

/** Returns the current orientation; `null` under SSR, without the API (iOS before 16.4) or when unknown. */
export function getOrientation(): ScreenOrientationType | null {
  const type = readMember(getScreenOrientation(), 'type');
  return isOrientationType(type) ? type : null;
}

/**
 * Returns the angle in degrees from the device's natural orientation, or `null`.
 *
 * @remarks `0` is portrait on a phone and landscape on many tablets, so read the shape from `getOrientation`.
 */
export function getOrientationAngle(): number | null {
  const angle = readMember(getScreenOrientation(), 'angle');
  return typeof angle === 'number' && Number.isFinite(angle) ? angle : null;
}

/**
 * Checks whether `screen.orientation.lock` exists; `false` under SSR, on desktop Safari and on iOS.
 *
 * @remarks The method existing says nothing about success: phones still refuse a lock outside fullscreen.
 */
export function isOrientationLockSupported(): boolean {
  return isFunction(readMember(getScreenOrientation(), 'lock'));
}

/**
 * Asks the device to hold `orientation`; never rejects. Enter fullscreen first, which mobile browsers require.
 *
 * @param orientation The lock target.
 */
export async function lockOrientation(orientation: ScreenOrientationLock): Promise<OrientationLockResult> {
  const screenOrientation = getScreenOrientation();

  const lock = readMember(screenOrientation, 'lock') as OrientationLockCall | undefined;
  if (!isFunction(lock) || lock === undefined) return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  try {
    await lock.call(screenOrientation, orientation);
    return { ok: true, value: undefined };
  } catch (error) {
    return { ok: false, failure: classifyOrientationRejection(error) };
  }
}

/** Releases any lock; reports `unsupported` without the API, `failed` on a throw, and never throws. */
export function unlockOrientation(): ScreenRequestResult {
  const screenOrientation = getScreenOrientation();

  const unlock = readMember(screenOrientation, 'unlock') as OrientationUnlockCall | undefined;
  if (!isFunction(unlock) || unlock === undefined)
    return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  try {
    unlock.call(screenOrientation);
    return { ok: true, value: undefined };
  } catch (error) {
    return { ok: false, failure: { code: ScreenFailureCode.Failed, error: toError(error) } };
  }
}

/** Subscribes `listener` to orientation changes and returns the unsubscribe; a no-op without the API. */
export function onOrientationChange(listener: () => void): () => void {
  const screenOrientation = getScreenOrientation();

  const target = screenOrientation as EventTarget | undefined;
  if (target === undefined || !isFunction(readMember(target, 'addEventListener'))) {
    return () => {
      // No orientation API to unsubscribe from. A no-op keeps the caller's teardown path uniform.
    };
  }

  const handler = (): void => {
    listener();
  };

  target.addEventListener('change', handler);

  return () => {
    target.removeEventListener('change', handler);
  };
}
