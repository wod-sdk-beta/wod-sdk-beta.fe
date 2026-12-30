export { ScreenStatus, type ScreenRequestResult, type ScreenFailure } from './ScreenOutcome';

export {
  enterFullscreen,
  exitFullscreen,
  toggleFullscreen,
  isFullscreen,
  isFullscreenSupported,
  getFullscreenElement,
  onFullscreenChange,
} from './Fullscreen';
export { useFullscreen, type FullscreenControls } from './hooks/UseFullscreen';

export {
  requestWakeLock,
  holdWakeLock,
  WakeLockKind,
  WakeLockStatus,
  IdleWakeLockState,
  type WakeLockHandle,
  type WakeLockHold,
  type WakeLockHoldOptions,
  type WakeLockState,
} from './WakeLock';
export { useWakeLock } from './hooks/UseWakeLock';

export {
  lockOrientation,
  unlockOrientation,
  getOrientation,
  getOrientationAngle,
  isOrientationLockSupported,
  onOrientationChange,
  ScreenOrientationType,
  ScreenOrientationLock,
  type OrientationLockFailure,
  type OrientationLockResult,
} from './ScreenOrientation';
export { useOrientation, type OrientationControls } from './hooks/UseOrientation';

export { OrientationLockFailureCode } from './enums/OrientationLockFailureCode';

export { ScreenFailureCode } from './enums/ScreenFailureCode';
