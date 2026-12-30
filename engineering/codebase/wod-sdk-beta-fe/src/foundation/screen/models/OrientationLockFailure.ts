import type { OrientationLockFailureCode } from '../enums/OrientationLockFailureCode';
import type { ScreenFailure } from '../ScreenOutcome';

/** Defines a failed orientation lock: a screen failure, or the fullscreen precondition. */
export type OrientationLockFailure =
  ScreenFailure | { readonly code: typeof OrientationLockFailureCode.RequiresFullscreen; readonly error: Error };
