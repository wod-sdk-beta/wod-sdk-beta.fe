import { ScreenFailureCode } from './ScreenFailureCode';

/** Defines why an orientation lock failed. */
export const OrientationLockFailureCode = {
  ...ScreenFailureCode,
  /** Refers to a lock asked for outside fullscreen. */
  RequiresFullscreen: 'requiresFullscreen',
} as const;

export type OrientationLockFailureCode = (typeof OrientationLockFailureCode)[keyof typeof OrientationLockFailureCode];
